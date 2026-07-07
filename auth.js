// auth.js - JWT Authentication Utilities

const TOKEN_KEY = 'shiftswift_jwt';

function saveToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
}

function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

function logout() {
    localStorage.removeItem(TOKEN_KEY);
    window.location.href = 'index.html';
}

function parseJwt(token) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    } catch (e) {
        return null;
    }
}

function getUserInfo() {
    const token = getToken();
    if (!token) return null;
    const claims = parseJwt(token);
    if (!claims) return null;
    
    // JWT claims mapping from JwtService:
    // subject is username, claim "role" is raw role, claim "fullname" is full name
    return {
        username: claims.sub,
        fullname: claims.fullname || 'User',
        role: claims.role || 'EMPLOYEE'
    };
}

function isAuthenticated() {
    const token = getToken();
    if (!token) return false;
    const claims = parseJwt(token);
    if (!claims) return false;
    
    // Check if expired
    const exp = claims.exp * 1000;
    if (Date.now() >= exp) {
        logout();
        return false;
    }
    return true;
}

function requireAuth(allowedRoles = []) {
    if (!isAuthenticated()) {
        window.location.href = 'index.html';
        return null;
    }
    
    const user = getUserInfo();
    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        alert('You are not authorized to access this page.');
        window.location.href = 'dashboard.html';
        return null;
    }
    
    return user;
}

// Common function to inject Sidebar navigation and User Info top-bar
function initializeLayout(activePage) {
    const user = requireAuth();
    if (!user) return;

    // Set user info on pages with placeholder containers
    const usernameElement = document.getElementById('user-fullname');
    const roleElement = document.getElementById('user-role');
    if (usernameElement) usernameElement.textContent = user.fullname;
    if (roleElement) {
        roleElement.textContent = user.role;
        roleElement.className = `role-badge role-${user.role.toLowerCase()}`;
    }

    // Dynamic sidebar based on roles
    const sidebarContainer = document.getElementById('sidebar-container');
    if (sidebarContainer) {
       

// After
let menuHtml = `
    <div class="sidebar-header">
    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="16 10 11 15 8 12"></polyline></svg>
        <span>ShiftSwift</span>
    </div>
    <ul class="sidebar-menu">
        <li><a href="dashboard.html" class="sidebar-link ${activePage === 'dashboard' ? 'active' : ''}">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect></svg>
            <span>Dashboard</span>
        </a></li>
        <li><a href="departments.html" class="sidebar-link ${activePage === 'departments' ? 'active' : ''}">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"></path><path d="M5 21V7l8-4v18"></path><path d="M19 21V11l-6-4"></path><line x1="9" y1="9" x2="9" y2="9.01"></line><line x1="9" y1="12" x2="9" y2="12.01"></line><line x1="9" y1="15" x2="9" y2="15.01"></line></svg>
            <span>Departments</span>
        </a></li>
        <li><a href="attendance.html" class="sidebar-link ${activePage === 'attendance' ? 'active' : ''}">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><path d="M9 16l2 2 4-4"></path></svg>
            <span>Attendance</span>
        </a></li>
        <li><a href="leaves.html" class="sidebar-link ${activePage === 'leaves' ? 'active' : ''}">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
            <span>Leave Requests</span>
        </a></li>
`;

if (user.role === 'ADMIN' || user.role === 'MANAGER') {
    menuHtml += `
        <li><a href="shifts.html" class="sidebar-link ${activePage === 'shifts' ? 'active' : ''}">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
            <span>Shifts & assignments</span>
        </a></li>
    `;
}

if (user.role === 'ADMIN') {
    menuHtml += `
        <li><a href="users.html" class="sidebar-link ${activePage === 'users' ? 'active' : ''}">
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
            <span>Users / Employees</span>
        </a></li>
    `;
}

        menuHtml += `
            </ul>
            <div class="sidebar-footer">
                <button class="btn btn-secondary" style="width:100%" onclick="logout()">🚪 Logout</button>
            </div>
        `;
        sidebarContainer.innerHTML = menuHtml;
    }
}
