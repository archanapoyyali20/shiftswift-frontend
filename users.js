// users.js

let allUsers = [];

document.addEventListener('DOMContentLoaded', () => {
    // Verify admin role
    const user = requireAuth(['ADMIN']);
    if (!user) return;

    initializeLayout('users');

    // Load table list
    fetchUsers();

    // Modal listeners
    document.getElementById('add-user-btn').addEventListener('click', () => openUserModal());
    document.getElementById('modal-close-btn').addEventListener('click', closeUserModal);
    document.getElementById('modal-cancel-btn').addEventListener('click', closeUserModal);
    document.getElementById('user-form').addEventListener('submit', handleFormSubmit);
});

async function fetchUsers() {
    const tbody = document.getElementById('users-tbody');
    const alertContainer = document.getElementById('alert-container');

    try {
        allUsers = await API.users.getAll();
        renderTable();
    } catch (err) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; color: var(--danger);">Failed to load employee list.</td>
            </tr>
        `;
        alertContainer.innerHTML = `<div class="alert alert-danger">Error: ${err.message || err}</div>`;
    }
}

function renderTable() {
    const tbody = document.getElementById('users-tbody');
    if (allUsers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; color: var(--text-muted);">No employees registered yet.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = allUsers.map(u => `
        <tr>
            <td><strong>${u.id}</strong></td>
            <td>${escapeHtml(u.username)}</td>
            <td>${escapeHtml(u.fullname)}</td>
            <td><span class="role-badge role-${u.role.toLowerCase()}">${u.role}</span></td>
            <td>${escapeHtml(u.email || '-')}</td>
            <td>${escapeHtml(u.phone || '-')}</td>
            <td>${u.departmentId || '-'}</td>
            <td>
                <div class="table-actions">
                    <button class="btn btn-secondary" onclick="editUser(${u.id})">✏️ Edit</button>
                    <button class="btn btn-danger" onclick="deleteUser(${u.id})">🗑️ Delete</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function openUserModal(user = null) {
    const modal = document.getElementById('user-modal');
    const title = document.getElementById('modal-title');
    
    const idInput = document.getElementById('user-id');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const roleInput = document.getElementById('role');
    const fullnameInput = document.getElementById('fullname');
    const emailInput = document.getElementById('email');
    const phoneInput = document.getElementById('phone');
    const deptInput = document.getElementById('departmentId');

    const usernameGroup = document.getElementById('username-group');
    const passwordGroup = document.getElementById('password-group');
    const roleGroup = document.getElementById('role-group');

    if (user) {
        // Edit Mode: only fullname, email, phone, departmentId are modifiable
        title.textContent = 'Edit Employee Account';
        idInput.value = user.id;
        fullnameInput.value = user.fullname;
        emailInput.value = user.email || '';
        phoneInput.value = user.phone || '';
        deptInput.value = user.departmentId || '';
        
        // Hide password, username and role fields (not updated on backend PUT)
        usernameGroup.style.display = 'none';
        passwordGroup.style.display = 'none';
        roleGroup.style.display = 'none';
        
        // Make non-required for validation in edit mode
        usernameInput.removeAttribute('required');
        passwordInput.removeAttribute('required');
        roleInput.removeAttribute('required');
    } else {
        // Create Mode
        title.textContent = 'Create Employee Account';
        idInput.value = '';
        usernameInput.value = '';
        passwordInput.value = '';
        roleInput.value = 'EMPLOYEE';
        fullnameInput.value = '';
        emailInput.value = '';
        phoneInput.value = '';
        deptInput.value = '';

        // Show all fields
        usernameGroup.style.display = 'block';
        passwordGroup.style.display = 'block';
        roleGroup.style.display = 'block';

        // Restore required fields
        usernameInput.setAttribute('required', 'true');
        passwordInput.setAttribute('required', 'true');
        roleInput.setAttribute('required', 'true');
    }
    
    modal.classList.add('show');
}

function closeUserModal() {
    document.getElementById('user-modal').classList.remove('show');
}

async function handleFormSubmit(e) {
    e.preventDefault();

    const id = document.getElementById('user-id').value;
    const fullname = document.getElementById('fullname').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const departmentId = parseInt(document.getElementById('departmentId').value);
    const alertContainer = document.getElementById('alert-container');

    try {
        if (id) {
            // Update mode: matches user class schema expectations for UserController PUT
            const updateObj = {
                id: parseInt(id),
                fullname,
                email,
                phone,
                departmentId
            };
            await API.users.update(id, updateObj);
            alertContainer.innerHTML = `<div class="alert alert-success">Employee updated successfully!</div>`;
        } else {
            // Create mode: RegisterDTO layout
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            const role = document.getElementById('role').value;

            // Password pattern check
            const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%?&])[A-Za-z\d@$!%?&]{8,}$/;
            if (!passwordRegex.test(password)) {
                alertContainer.innerHTML = `
                    <div class="alert alert-danger">
                        Password must be at least 8 characters long and contain uppercase, lowercase, digit, and special character.
                    </div>
                `;
                return;
            }

            const createObj = {
                username,
                password,
                role,
                fullname,
                email,
                phone,
                departmentId
            };
            
            await API.users.create(createObj);
            alertContainer.innerHTML = `<div class="alert alert-success">Employee account created successfully!</div>`;
        }
        
        closeUserModal();
        fetchUsers();
        setTimeout(() => alertContainer.innerHTML = '', 3000);
    } catch (err) {
        let msg = err.message || err;
        if (err.status === 409) {
            msg = 'Username already exists.';
        } else if (err.status === 400 && typeof err.details === 'object') {
            msg = 'Validation Error: ' + Object.values(err.details).join(', ');
        }
        alertContainer.innerHTML = `<div class="alert alert-danger">Operation failed: ${msg}</div>`;
    }
}

function editUser(id) {
    const user = allUsers.find(u => u.id === id);
    if (user) {
        openUserModal(user);
    }
}

async function deleteUser(id) {
    if (!confirm('Are you sure you want to permanently delete this user account?')) return;
    const alertContainer = document.getElementById('alert-container');

    try {
        await API.users.delete(id);
        alertContainer.innerHTML = `<div class="alert alert-success">Employee account deleted successfully!</div>`;
        fetchUsers();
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
