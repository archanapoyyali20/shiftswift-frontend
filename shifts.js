// shifts.js

let allShifts = [];
let allAssignments = [];

document.addEventListener('DOMContentLoaded', () => {
    // Restrict access to ADMIN/MANAGER
    const user = requireAuth(['ADMIN', 'MANAGER']);
    if (!user) return;

    initializeLayout('shifts');

    // Tab Switching Logic
    const tabShiftsBtn = document.getElementById('tab-shifts-btn');
    const tabAssignmentsBtn = document.getElementById('tab-assignments-btn');
    const tabShiftsContent = document.getElementById('tab-shifts-content');
    const tabAssignmentsContent = document.getElementById('tab-assignments-content');

    tabShiftsBtn.addEventListener('click', () => {
        tabShiftsBtn.classList.add('active');
        tabAssignmentsBtn.classList.remove('active');
        tabShiftsContent.classList.add('active');
        tabAssignmentsContent.classList.remove('active');
        fetchShifts();
    });

    tabAssignmentsBtn.addEventListener('click', () => {
        tabAssignmentsBtn.classList.add('active');
        tabShiftsBtn.classList.remove('active');
        tabAssignmentsContent.classList.add('active');
        tabShiftsContent.classList.remove('active');
        fetchAssignments();
    });

    // Shift modal listeners
    document.getElementById('add-shift-btn').addEventListener('click', () => openShiftModal());
    document.getElementById('shift-modal-close-btn').addEventListener('click', closeShiftModal);
    document.getElementById('shift-modal-cancel-btn').addEventListener('click', closeShiftModal);
    document.getElementById('shift-form').addEventListener('submit', handleShiftSubmit);

    // Assignment modal listeners
    document.getElementById('add-assignment-btn').addEventListener('click', () => openAssignmentModal());
    document.getElementById('assignment-modal-close-btn').addEventListener('click', closeAssignmentModal);
    document.getElementById('assignment-modal-cancel-btn').addEventListener('click', closeAssignmentModal);
    document.getElementById('assignment-form').addEventListener('submit', handleAssignmentSubmit);

    // Status Filter listener
    document.getElementById('assignment-status-filter').addEventListener('change', (e) => {
        fetchAssignments(e.target.value);
    });

    // Initial load
    fetchShifts();
});

// --- SHIFT LOGIC ---

async function fetchShifts() {
    const tbody = document.getElementById('shifts-tbody');
    const alertContainer = document.getElementById('alert-container');
    
    try {
        allShifts = await API.shifts.getAll();
        renderShiftsTable();
    } catch (err) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--danger);">Failed to load shifts from database.</td>
            </tr>
        `;
        alertContainer.innerHTML = `<div class="alert alert-danger">Error: ${err.message || err}</div>`;
    }
}

function renderShiftsTable() {
    const tbody = document.getElementById('shifts-tbody');
    if (allShifts.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--text-muted);">No shifts registered.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = allShifts.map(sh => `
        <tr>
            <td><strong>${sh.id}</strong></td>
            <td>${escapeHtml(sh.shiftName)}</td>
            <td>${sh.date}</td>
            <td>${sh.startTime}</td>
            <td>${sh.endTime}</td>
            <td>${sh.departmentId}</td>
            <td>
                <div class="table-actions">
                    <button class="btn btn-secondary" onclick="editShift(${sh.id})">✏️ Edit</button>
                    <button class="btn btn-danger" onclick="deleteShift(${sh.id})">🗑️ Delete</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function openShiftModal(shift = null) {
    const modal = document.getElementById('shift-modal');
    const title = document.getElementById('shift-modal-title');
    const idInput = document.getElementById('shift-id');
    const nameInput = document.getElementById('shift-name');
    const dateInput = document.getElementById('shift-date');
    const startInput = document.getElementById('shift-start-time');
    const endInput = document.getElementById('shift-end-time');
    const deptInput = document.getElementById('shift-dept-id');

    if (shift) {
        title.textContent = 'Edit Shift';
        idInput.value = shift.id;
        nameInput.value = shift.shiftName;
        dateInput.value = shift.date;
        startInput.value = shift.startTime;
        endInput.value = shift.endTime;
        deptInput.value = shift.departmentId;
    } else {
        title.textContent = 'Create Shift';
        idInput.value = '';
        nameInput.value = '';
        dateInput.value = '';
        startInput.value = '';
        endInput.value = '';
        deptInput.value = '';
    }
    modal.classList.add('show');
}

function closeShiftModal() {
    document.getElementById('shift-modal').classList.remove('show');
}

async function handleShiftSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('shift-id').value;
    const shiftName = document.getElementById('shift-name').value.trim();
    const date = document.getElementById('shift-date').value;
    const startTime = document.getElementById('shift-start-time').value;
    const endTime = document.getElementById('shift-end-time').value;
    const departmentId = parseInt(document.getElementById('shift-dept-id').value);
    const alertContainer = document.getElementById('alert-container');

    // Simple time correction: ensure HH:mm:ss format
    const formatTime = (t) => t.length === 5 ? `${t}:00` : t;

    const shiftObj = {
        shiftName,
        date,
        startTime: formatTime(startTime),
        endTime: formatTime(endTime),
        departmentId
    };

    try {
        if (id) {
            await API.shifts.update(id, shiftObj);
            alertContainer.innerHTML = `<div class="alert alert-success">Shift updated successfully!</div>`;
        } else {
            await API.shifts.create(shiftObj);
            alertContainer.innerHTML = `<div class="alert alert-success">Shift created successfully!</div>`;
        }
        closeShiftModal();
        fetchShifts();
        setTimeout(() => alertContainer.innerHTML = '', 3000);
    } catch (err) {
        alertContainer.innerHTML = `<div class="alert alert-danger">Error saving shift: ${err.message || err}</div>`;
    }
}

async function editShift(id) {
    const shift = allShifts.find(sh => sh.id === id);
    if (shift) openShiftModal(shift);
}

async function deleteShift(id) {
    if (!confirm('Are you sure you want to delete this shift?')) return;
    const alertContainer = document.getElementById('alert-container');
    try {
        await API.shifts.delete(id);
        alertContainer.innerHTML = `<div class="alert alert-success">Shift deleted successfully!</div>`;
        fetchShifts();
        setTimeout(() => alertContainer.innerHTML = '', 3000);
    } catch (err) {
        alertContainer.innerHTML = `<div class="alert alert-danger">Failed to delete: ${err.message || err}</div>`;
    }
}

// --- ASSIGNMENT LOGIC ---

async function fetchAssignments(statusFilter = '') {
    const tbody = document.getElementById('assignments-tbody');
    const alertContainer = document.getElementById('alert-container');
    
    try {
        if (statusFilter) {
            allAssignments = await API.assignments.getByStatus(statusFilter);
        } else {
            allAssignments = await API.assignments.getAll();
        }
        renderAssignmentsTable();
    } catch (err) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; color: var(--danger);">Failed to load assignments.</td>
            </tr>
        `;
        alertContainer.innerHTML = `<div class="alert alert-danger">Error: ${err.message || err}</div>`;
    }
}

function renderAssignmentsTable() {
    const tbody = document.getElementById('assignments-tbody');
    if (allAssignments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; color: var(--text-muted);">No assignments found.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = allAssignments.map(asg => `
        <tr>
            <td><strong>${asg.id}</strong></td>
            <td>User ID: ${asg.employeeId}</td>
            <td>Shift ID: ${asg.shiftId}</td>
            <td><span class="role-badge role-${getStatusBadgeClass(asg.status)}">${asg.status}</span></td>
            <td>
                <div class="table-actions">
                    <button class="btn btn-secondary" onclick="editAssignment(${asg.id})">✏️ Update Status</button>
                    <button class="btn btn-danger" onclick="deleteAssignment(${asg.id})">🗑️ Remove</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function getStatusBadgeClass(status) {
    if (status === 'COMPLETED') return 'employee';
    if (status === 'SWAPPED') return 'manager';
    return 'admin'; // ASSIGNED
}

function openAssignmentModal(asg = null) {
    const modal = document.getElementById('assignment-modal');
    const title = document.getElementById('assignment-modal-title');
    const idInput = document.getElementById('assignment-id');
    const empInput = document.getElementById('assign-employee-id');
    const shInput = document.getElementById('assign-shift-id');
    const statusSelect = document.getElementById('assign-status');
    const empGroup = document.getElementById('assign-employee-group');
    const shGroup = document.getElementById('assign-shift-group');

    if (asg) {
        title.textContent = 'Update Assignment Status';
        idInput.value = asg.id;
        empInput.value = asg.employeeId;
        shInput.value = asg.shiftId;
        statusSelect.value = asg.status;
        // Hide employee and shift inputs since backend PUT /assignments/{id} only updates Status
        empGroup.style.display = 'none';
        shGroup.style.display = 'none';
    } else {
        title.textContent = 'Assign Employee';
        idInput.value = '';
        empInput.value = '';
        shInput.value = '';
        statusSelect.value = 'ASSIGNED';
        empGroup.style.display = 'block';
        shGroup.style.display = 'block';
    }
    modal.classList.add('show');
}

function closeAssignmentModal() {
    document.getElementById('assignment-modal').classList.remove('show');
}

async function handleAssignmentSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('assignment-id').value;
    const employeeId = parseInt(document.getElementById('assign-employee-id').value);
    const shiftId = parseInt(document.getElementById('assign-shift-id').value);
    const status = document.getElementById('assign-status').value;
    const alertContainer = document.getElementById('alert-container');

    const asgObj = { employeeId, shiftId, status };

    try {
        if (id) {
            await API.assignments.update(id, asgObj);
            alertContainer.innerHTML = `<div class="alert alert-success">Assignment status updated!</div>`;
        } else {
            await API.assignments.create(asgObj);
            alertContainer.innerHTML = `<div class="alert alert-success">Employee assigned successfully!</div>`;
        }
        closeAssignmentModal();
        fetchAssignments(document.getElementById('assignment-status-filter').value);
        setTimeout(() => alertContainer.innerHTML = '', 3000);
    } catch (err) {
        alertContainer.innerHTML = `<div class="alert alert-danger">Error: ${err.message || err}</div>`;
    }
}

async function editAssignment(id) {
    const asg = allAssignments.find(a => a.id === id);
    if (asg) openAssignmentModal(asg);
}

async function deleteAssignment(id) {
    if (!confirm('Are you sure you want to delete this assignment?')) return;
    const alertContainer = document.getElementById('alert-container');
    try {
        await API.assignments.delete(id);
        alertContainer.innerHTML = `<div class="alert alert-success">Assignment removed successfully!</div>`;
        fetchAssignments(document.getElementById('assignment-status-filter').value);
        setTimeout(() => alertContainer.innerHTML = '', 3000);
    } catch (err) {
        alertContainer.innerHTML = `<div class="alert alert-danger">Failed to delete: ${err.message || err}</div>`;
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
}
