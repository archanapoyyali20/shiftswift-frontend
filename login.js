// login.js

document.addEventListener('DOMContentLoaded', () => {
    // If user is already logged in, redirect to dashboard
    if (isAuthenticated()) {
        window.location.href = 'dashboard.html';
        return;
    }

    const form = document.getElementById('login-form');
    const alertContainer = document.getElementById('alert-container');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;

        // Clear previous alerts
        alertContainer.innerHTML = '';

        try {
            // Call API
            const token = await API.auth.login(username, password);
            
            // Save token
            saveToken(token);
            
            // Success alert
            alertContainer.innerHTML = `
                <div class="alert alert-success">Login successful! Redirecting...</div>
            `;
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
            
        } catch (err) {
            let errorMsg = 'Invalid username or password.';
            if (err.status === 401) {
                errorMsg = 'Invalid credentials. Please check your username and password.';
            } else if (err.details) {
                errorMsg = typeof err.details === 'object' ? JSON.stringify(err.details) : err.details;
            }
            
            alertContainer.innerHTML = `
                <div class="alert alert-danger">${errorMsg}</div>
            `;
        }
    });
});
