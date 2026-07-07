// leaves.js

let allLeaves = [];
let userRole = '';
let editMode = false;

document.addEventListener('DOMContentLoaded', () => {
    const user = requireAuth();
    if (!user) return;

    userRole = user.role;
    initializeLayout('leaves');

    // Date picker limits (prevent past dates)
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('leave-start-date').setAttribute('min', today);
    document.getElementById('leave-end-date').setAttribute('min', today);

    // Load list
    fetchLeaves();

    const form = document.getElementById('leave-form');
    const cancelBtn = document.getElementById('leave-cancel-btn');

    cancelBtn.addEventListener('click', resetForm);
    form.addEventListener('submit', handleFormSubmit);
});

async function fetchLeaves() {
    const tbody = document.getElementById('leaves-tbody');
    const alertContainer = document.getElementById('alert-container');

    try {
        allLeaves = await API.leaves.getAll();
        renderLeavesTable();
    } catch (err) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; color: var(--danger);">Failed to load absence records.</td>
            </tr>
        `;
        alertContainer.innerHTML = `<div class="alert alert-danger">Error: ${err.message || err}</div>`;
    }
}

function renderLeavesTable() {
    const tbody = document.getElementById('leaves-tbody');
    if (allLeaves.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; color: var(--text-muted);">No absence requests submitted.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = allLeaves.map(lv => {
        let actionButtons = `
            <div class="table-actions">
                <button class="btn btn-secondary" onclick="editLeave(${lv.id})">✏️ Edit</button>
                <button class="btn btn-danger" onclick="deleteLeave(${lv.id})">🗑️ Delete</button>
            </div>
        `;
        
        // Non-admin managers can also approve or reject, but let's toggle edit modal which exposes status dropdown
        return `
            <tr>
                <td><strong>${lv.id}</strong></td>
                <td>User ID: ${lv.employeeId}</td>
                <td>${escapeHtml(lv.reason)}</td>
                <td><span style="font-size:0.85rem">${lv.startDate} to ${lv.endDate}</span></td>
                <td><span class="role-badge role-${getStatusBadgeClass(lv.status)}">${lv.status}</span></td>
                <td>${actionButtons}</td>
            </tr>
        `;
    }).join('');
}

function getStatusBadgeClass(status) {
    if (status === 'APPROVED') return 'employee'; // green badge
    if (status === 'REJECTED') return 'admin'; // red badge
    return 'manager'; // pending (yellow)
}

async function handleFormSubmit(e) {
    e.preventDefault();

    const id = document.getElementById('leave-id').value;
    const employeeId = parseInt(document.getElementById('leave-emp-id').value);
    const reason = document.getElementById('leave-reason').value.trim();
    const startDate = document.getElementById('leave-start-date').value;
    const endDate = document.getElementById('leave-end-date').value;
    
    // Status defaults to PENDING for regular submissions, but ADMIN/MANAGER can select from dropdown
    let status = 'PENDING';
    if (userRole === 'ADMIN' || userRole === 'MANAGER') {
        status = document.getElementById('leave-status').value;
    }
    
    const alertContainer = document.getElementById('alert-container');

    // Date range validation
    if (new Date(startDate) > new Date(endDate)) {
        alertContainer.innerHTML = `<div class="alert alert-danger">Start date must be before or equal to End date.</div>`;
        return;
    }

    const leaveObj = {
        employeeId,
        reason,
        startDate,
        endDate,
        status
    };

    try {
        if (id) {
            await API.leaves.update(id, leaveObj);
            alertContainer.innerHTML = `<div class="alert alert-success">Leave request updated successfully!</div>`;
        } else {
            await API.leaves.create(leaveObj);
            alertContainer.innerHTML = `<div class="alert alert-success">Leave request submitted successfully!</div>`;
        }
        resetForm();
        fetchLeaves();
        setTimeout(() => alertContainer.innerHTML = '', 3000);
    } catch (err) {
        alertContainer.innerHTML = `<div class="alert alert-danger">Error: ${err.message || err}</div>`;
    }
}

function editLeave(id) {
    const lv = allLeaves.find(l => l.id === id);
    if (!lv) return;

    editMode = true;
    document.getElementById('leave-id').value = lv.id;
    document.getElementById('leave-emp-id').value = lv.employeeId;
    document.getElementById('leave-reason').value = lv.reason;
    document.getElementById('leave-start-date').value = lv.startDate;
    document.getElementById('leave-end-date').value = lv.endDate;
    
    document.getElementById('form-title').textContent = 'Modify Leave Request';
    document.getElementById('leave-submit-btn').textContent = 'Update Request';
    document.getElementById('leave-cancel-btn').style.display = 'block';

    // Expose status selector if admin/manager is editing
    if (userRole === 'ADMIN' || userRole === 'MANAGER') {
        const statusGroup = document.getElementById('status-group');
        statusGroup.style.display = 'block';
        document.getElementById('leave-status').value = lv.status;
    }
}

async function deleteLeave(id) {
    if (!confirm('Are you sure you want to delete/cancel this leave request?')) return;
    const alertContainer = document.getElementById('alert-container');

    try {
        await API.leaves.delete(id);
        alertContainer.innerHTML = `<div class="alert alert-success">Leave request cancelled successfully!</div>`;
        fetchLeaves();
        setTimeout(() => alertContainer.innerHTML = '', 3000);
    } catch (err) {
        alertContainer.innerHTML = `<div class="alert alert-danger">Failed to delete: ${err.message || err}</div>`;
    }
}

function resetForm() {
    editMode = false;
    document.getElementById('leave-id').value = '';
    document.getElementById('leave-emp-id').value = '';
    document.getElementById('leave-reason').value = '';
    document.getElementById('leave-start-date').value = '';
    document.getElementById('leave-end-date').value = '';
    
    document.getElementById('form-title').textContent = 'Request Time Off';
    document.getElementById('leave-submit-btn').textContent = 'Submit Request';
    document.getElementById('leave-cancel-btn').style.display = 'none';
    document.getElementById('status-group').style.display = 'none';
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
}
