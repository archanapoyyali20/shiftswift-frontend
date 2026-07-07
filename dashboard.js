// dashboard.js

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialise layout and verify authentication
    const user = requireAuth();
    if (!user) return;
    
    initializeLayout('dashboard');
    
    const adminActionsPlaceholder = document.getElementById('admin-actions-placeholder');
    const alertContainer = document.getElementById('alert-container');

    // 2. Inject extra quick actions for Admin/Manager roles
    if (user.role === 'ADMIN' || user.role === 'MANAGER') {
        let adminButtons = `
            <a href="shifts.html" class="action-btn">
                
                <span>Manage Shifts</span>
            </a>
        `;
        
        if (user.role === 'ADMIN') {
            adminButtons += `
                <a href="users.html" class="action-btn">
                  
                    <span>Manage Users</span>
                </a>
            `;
        }
        
        if (adminActionsPlaceholder) {
            adminActionsPlaceholder.outerHTML = adminButtons;
        }
    }

    // 3. Load database stats
    loadStats(user);
});

async function loadStats(user) {
    // Load Departments count (All authenticated users can list departments)
    try {
        const departments = await API.departments.getAll();
        document.getElementById('stat-departments').textContent = departments.length;
    } catch (err) {
        console.error('Failed to load departments stat', err);
        document.getElementById('stat-departments').textContent = 'N/A';
    }

    // Load Shifts count (Only ADMIN & MANAGER roles can view shifts)
    if (user.role === 'ADMIN' || user.role === 'MANAGER') {
        try {
            const shifts = await API.shifts.getAll();
            document.getElementById('stat-shifts').textContent = shifts.length;
        } catch (err) {
            console.error('Failed to load shifts stat', err);
            document.getElementById('stat-shifts').textContent = 'N/A';
        }
        
        try {
            const assignments = await API.assignments.getAll();
            document.getElementById('stat-assignments').textContent = assignments.length;
        } catch (err) {
            console.error('Failed to load assignments stat', err);
            document.getElementById('stat-assignments').textContent = 'N/A';
        }
    } else {
        // Employee has no access to Shifts and Assignments views by default
        document.getElementById('stat-shifts').textContent = 'Restricted';
        document.getElementById('stat-assignments').textContent = 'Restricted';
    }

    // Load Leaves count
    try {
        const leaves = await API.leaves.getAll();
        document.getElementById('stat-leaves').textContent = leaves.length;
    } catch (err) {
        console.error('Failed to load leaves stat', err);
        document.getElementById('stat-leaves').textContent = 'N/A';
    }
}
