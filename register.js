// register.js

document.addEventListener('DOMContentLoaded', () => {
    if (isAuthenticated()) {
        window.location.href = 'dashboard.html';
        return;
    }

    const form = document.getElementById('register-form');
    const alertContainer = document.getElementById('alert-container');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        const fullname = document.getElementById('fullname').value.trim();
        const role = document.getElementById('role').value;
        const email = document.getElementById('email').value.trim();
        const phone = document.getElementById('phone').value.trim();
        const departmentId = parseInt(document.getElementById('departmentId').value);

        // Clear previous alerts
        alertContainer.innerHTML = '';

        // Client-side password validation to match backend requirements:
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%?&])[A-Za-z\d@$!%?&]{8,}$/;
        if (!passwordRegex.test(password)) {
            alertContainer.innerHTML = `
                <div class="alert alert-danger">
                    Password must be at least 8 characters long and contain at least:
                    <ul>
                        <li>One uppercase letter</li>
                        <li>One lowercase letter</li>
                        <li>One digit</li>
                        <li>One special character (@$!%?&)</li>
                    </ul>
                </div>
            `;
            return;
        }

        const dto = {
            username,
            password,
            role,
            fullname,
            email,
            phone,
            departmentId
        };

        try {
            await API.auth.register(dto);
            
            alertContainer.innerHTML = `
                <div class="alert alert-success">Registration successful! Redirecting to login page...</div>
            `;
            
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);

        } catch (err) {
            let errorMsg = 'Failed to register account.';
            if (err.status === 409) {
                errorMsg = 'Username already exists. Please choose a different one.';
            } else if (err.status === 400 && typeof err.details === 'object') {
                // validation errors mapped by field name
                errorMsg = 'Validation Error:<br><ul>' + 
                    Object.entries(err.details).map(([field, msg]) => `<li><strong>${field}</strong>: ${msg}</li>`).join('') + 
                    '</ul>';
            } else if (err.details) {
                errorMsg = typeof err.details === 'object' ? JSON.stringify(err.details) : err.details;
            }
            
            alertContainer.innerHTML = `
                <div class="alert alert-danger">${errorMsg}</div>
            `;
        }
    });
});
