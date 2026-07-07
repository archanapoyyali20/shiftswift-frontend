// attendance.js

let allLogs = [];
let editMode = false;

document.addEventListener('DOMContentLoaded', () => {
    const user = requireAuth();
    if (!user) return;

    initializeLayout('attendance');

    const form = document.getElementById('attendance-form');
    const cancelBtn = document.getElementById('att-cancel-btn');
    const empGroup = document.getElementById('emp-id-group');
    const empInput = document.getElementById('att-employee-id');

    // Default dates helper
    setInitialDates();

    // Load table list
    fetchLogs();

    cancelBtn.addEventListener('click', () => {
        resetForm();
    });

    form.addEventListener('submit', handleFormSubmit);
    
    // Auto calculate hours on checkout change
    document.getElementById('att-checkin').addEventListener('change', calculateHours);
    document.getElementById('att-checkout').addEventListener('change', calculateHours);
});

function setInitialDates() {
    const now = new Date();
    const tzOffset = now.getTimezoneOffset() * 60000; // offset in milliseconds
    const localISOTime = (new Date(Date.now() - tzOffset)).toISOString().slice(0, 16);
    
    document.getElementById('att-checkin').value = localISOTime;
    
    // Default 8 hours later
    const end = new Date(Date.now() + (8 * 60 * 60 * 1000) - tzOffset);
    document.getElementById('att-checkout').value = end.toISOString().slice(0, 16);
    
    document.getElementById('att-hours').value = 8.0;
}

function calculateHours() {
    const startVal = document.getElementById('att-checkin').value;
    const endVal = document.getElementById('att-checkout').value;
    if (startVal && endVal) {
        const start = new Date(startVal);
        const end = new Date(endVal);
        const diffMs = end - start;
        if (diffMs > 0) {
            const hours = (diffMs / (1000 * 60 * 60)).toFixed(1);
            document.getElementById('att-hours').value = hours;
        } else {
            document.getElementById('att-hours').value = 0.0;
        }
    }
}

async function fetchLogs() {
    const tbody = document.getElementById('attendance-tbody');
    const alertContainer = document.getElementById('alert-container');

    try {
        allLogs = await API.attendance.getAll();
        renderLogsTable();
    } catch (err) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--danger);">Failed to load attendance logs.</td>
            </tr>
        `;
        alertContainer.innerHTML = `<div class="alert alert-danger">Error: ${err.message || err}</div>`;
    }
}

function renderLogsTable() {
    const tbody = document.getElementById('attendance-tbody');
    if (allLogs.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--text-muted);">No attendance entries logged yet.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = allLogs.map(log => `
        <tr>
            <td><strong>${log.id}</strong></td>
            <td>User ID: ${log.employeeId}</td>
            <td>Shift ID: ${log.shiftId}</td>
            <td>${formatDate(log.checkIn)}</td>
            <td>${formatDate(log.ckeckOut)}</td>
            <td>${log.workHours} hrs</td>
            <td>
                <div class="table-actions">
                    <button class="btn btn-secondary" onclick="editLog(${log.id})">✏️ Edit</button>
                    <button class="btn btn-danger" onclick="deleteLog(${log.id})">🗑️ Delete</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function formatDate(isoString) {
    if (!isoString) return '-';
    try {
        const d = new Date(isoString);
        return d.toLocaleString();
    } catch (e) {
        return isoString;
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();

    const id = document.getElementById('attendance-id').value;
    const employeeId = parseInt(document.getElementById('att-employee-id').value);
    const shiftId = parseInt(document.getElementById('att-shift-id').value);
    const checkIn = document.getElementById('att-checkin').value;
    const ckeckOut = document.getElementById('att-checkout').value; // Typo matched to backend entity field
    const workHours = parseFloat(document.getElementById('att-hours').value);
    const alertContainer = document.getElementById('alert-container');

    const logObj = {
        employeeId,
        shiftId,
        checkIn,
        ckeckOut, // Backend maps 'ckeckOut' in Attendance.java
        workHours
    };

    try {
        if (id) {
            await API.attendance.update(id, logObj);
            alertContainer.innerHTML = `<div class="alert alert-success">Attendance log updated successfully!</div>`;
        } else {
            await API.attendance.create(logObj);
            alertContainer.innerHTML = `<div class="alert alert-success">Attendance registered successfully!</div>`;
        }
        resetForm();
        fetchLogs();
        setTimeout(() => alertContainer.innerHTML = '', 3000);
    } catch (err) {
        alertContainer.innerHTML = `<div class="alert alert-danger">Error: ${err.message || err}</div>`;
    }
}

function editLog(id) {
    const log = allLogs.find(l => l.id === id);
    if (!log) return;

    editMode = true;
    document.getElementById('attendance-id').value = log.id;
    document.getElementById('att-employee-id').value = log.employeeId;
    document.getElementById('att-shift-id').value = log.shiftId;
    
    // Format LocalDateTime to input datetime-local format (YYYY-MM-DDTHH:MM)
    if (log.checkIn) {
        document.getElementById('att-checkin').value = log.checkIn.slice(0, 16);
    }
    if (log.ckeckOut) {
        document.getElementById('att-checkout').value = log.ckeckOut.slice(0, 16);
    }
    document.getElementById('att-hours').value = log.workHours;

    document.getElementById('att-submit-btn').textContent = 'Update Entry';
    document.getElementById('att-cancel-btn').style.display = 'block';
}

async function deleteLog(id) {
    if (!confirm('Are you sure you want to delete this attendance log?')) return;
    const alertContainer = document.getElementById('alert-container');

    try {
        await API.attendance.delete(id);
        alertContainer.innerHTML = `<div class="alert alert-success">Attendance log deleted successfully!</div>`;
        fetchLogs();
        setTimeout(() => alertContainer.innerHTML = '', 3000);
    } catch (err) {
        alertContainer.innerHTML = `<div class="alert alert-danger">Failed to delete: ${err.message || err}</div>`;
    }
}

function resetForm() {
    editMode = false;
    document.getElementById('attendance-id').value = '';
    document.getElementById('att-employee-id').value = '';
    document.getElementById('att-shift-id').value = '';
    setInitialDates();
    
    document.getElementById('att-submit-btn').textContent = 'Save Entry';
    document.getElementById('att-cancel-btn').style.display = 'none';
}
