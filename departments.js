// departments.js

let allDepartments = [];
let userRole = '';

document.addEventListener('DOMContentLoaded', () => {
    const user = requireAuth();
    if (!user) return;
    
    userRole = user.role;
    initializeLayout('departments');
    
    const addBtn = document.getElementById('add-dept-btn');
    const modal = document.getElementById('dept-modal');
    const closeBtn = document.getElementById('modal-close-btn');
    const cancelBtn = document.getElementById('modal-cancel-btn');
    const form = document.getElementById('dept-form');
    
    // Toggle admin options
    if (userRole === 'ADMIN') {
        addBtn.style.display = 'block';
    }
    
    // Load table list
    fetchDepartments();
    
    // Modal controls
    addBtn.addEventListener('click', () => {
        openModal();
    });
    
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    
    form.addEventListener('submit', handleFormSubmit);
});

async function fetchDepartments() {
    const tbody = document.getElementById('departments-tbody');
    const alertContainer = document.getElementById('alert-container');
    
    try {
        allDepartments = await API.departments.getAll();
        renderTable();
    } catch (err) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: var(--danger);">Failed to load departments from database.</td>
            </tr>
        `;
        alertContainer.innerHTML = `
            <div class="alert alert-danger">Error: ${err.message || err}</div>
        `;
    }
}

function renderTable() {
    const tbody = document.getElementById('departments-tbody');
    
    if (allDepartments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: var(--text-muted);">No departments registered yet.</td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = allDepartments.map(dept => {
        let actions = '<span style="color: var(--text-muted); font-size: 0.85rem;">View Only</span>';
        
        if (userRole === 'ADMIN') {
            actions = `
                <div class="table-actions">
                    <button class="btn btn-secondary" onclick="editDept(${dept.id})">✏️ Edit</button>
                    <button class="btn btn-danger" onclick="deleteDept(${dept.id})">🗑️ Delete</button>
                </div>
            `;
        }
        
        return `
            <tr>
                <td><strong>${dept.id}</strong></td>
                <td>${escapeHtml(dept.name)}</td>
                <td>${escapeHtml(dept.description || '-')}</td>
                <td>${actions}</td>
            </tr>
        `;
    }).join('');
}

function openModal(dept = null) {
    const modal = document.getElementById('dept-modal');
    const title = document.getElementById('modal-title');
    const idInput = document.getElementById('dept-id');
    const nameInput = document.getElementById('dept-name');
    const descInput = document.getElementById('dept-description');
    
    if (dept) {
        title.textContent = 'Edit Department';
        idInput.value = dept.id;
        nameInput.value = dept.name;
        descInput.value = dept.description || '';
    } else {
        title.textContent = 'Add Department';
        idInput.value = '';
        nameInput.value = '';
        descInput.value = '';
    }
    
    modal.classList.add('show');
}

function closeModal() {
    const modal = document.getElementById('dept-modal');
    modal.classList.remove('show');
}

async function handleFormSubmit(e) {
    e.preventDefault();
    
    const id = document.getElementById('dept-id').value;
    const name = document.getElementById('dept-name').value.trim();
    const description = document.getElementById('dept-description').value.trim();
    const alertContainer = document.getElementById('alert-container');
    
    const deptObj = { name, description };
    
    try {
        let res;
        if (id) {
            // Update
            res = await API.departments.update(id, deptObj);
            alertContainer.innerHTML = `
                <div class="alert alert-success">Department updated successfully!</div>
            `;
        } else {
            // Create
            res = await API.departments.create(deptObj);
            alertContainer.innerHTML = `
                <div class="alert alert-success">Department created successfully!</div>
            `;
        }
        
        closeModal();
        fetchDepartments();
        
        // Auto fadeout alert after 3s
        setTimeout(() => alertContainer.innerHTML = '', 3000);
        
    } catch (err) {
        alertContainer.innerHTML = `
            <div class="alert alert-danger">Operation failed: ${err.message || err}</div>
        `;
    }
}

async function editDept(id) {
    const dept = allDepartments.find(d => d.id === id);
    if (dept) {
        openModal(dept);
    }
}

async function deleteDept(id) {
    if (!confirm('Are you sure you want to delete this department?')) return;
    const alertContainer = document.getElementById('alert-container');
    
    try {
        await API.departments.delete(id);
        alertContainer.innerHTML = `
            <div class="alert alert-success">Department deleted successfully!</div>
        `;
        fetchDepartments();
        setTimeout(() => alertContainer.innerHTML = '', 3000);
    } catch (err) {
        alertContainer.innerHTML = `
            <div class="alert alert-danger">Failed to delete department: ${err.message || err}</div>
        `;
    }
}

// Simple HTML escaping helper to prevent XSS
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
}
