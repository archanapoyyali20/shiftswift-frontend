// api.js - Centralized API wrapper

const API_BASE_URL = 'https://shiftswift-backend.onrender.com';

// General request wrapper with auth header insertion
async function request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    
    // Set headers
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
    };
    
    const token = localStorage.getItem('shiftswift_jwt');
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const config = {
        ...options,
        headers
    };
    
    try {
        const response = await fetch(url, config);
        
        // Handle text responses (like "User updated successfully" string responses)
        const contentType = response.headers.get('content-type');
        let data;
        if (contentType && contentType.includes('application/json')) {
            data = await response.json();
        } else {
            data = await response.text();
        }
        
        if (!response.ok) {
            // Throw custom error with details
            const error = new Error(typeof data === 'object' ? JSON.stringify(data) : data);
            error.status = response.status;
            error.details = data;
            throw error;
        }
        
        return data;
    } catch (err) {
        console.error(`API Error on ${endpoint}:`, err);
        throw err;
    }
}

const API = {
    // Auth APIs
    auth: {
        login: (username, password) => request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        }),
        register: (dto) => request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(dto)
        })
    },
    
    // User APIs
    users: {
        getAll: () => request('/api/users'),
        getById: (id) => request(`/api/users/${id}`),
        create: (dto) => request('/api/users', {
            method: 'POST',
            body: JSON.stringify(dto)
        }),
        update: (id, userObj) => request(`/api/users/${id}`, {
            method: 'PUT',
            body: JSON.stringify(userObj)
        }),
        delete: (id) => request(`/api/users/${id}`, {
            method: 'DELETE'
        })
    },
    
    // Department APIs
    departments: {
        getAll: () => request('/api/departments/dept'),
        getById: (id) => request(`/api/departments/${id}`),
        create: (deptObj) => request('/api/departments', {
            method: 'POST',
            body: JSON.stringify(deptObj)
        }),
        update: (id, deptObj) => request(`/api/departments/${id}`, {
            method: 'PUT',
            body: JSON.stringify(deptObj)
        }),
        delete: (id) => request(`/api/departments/${id}`, {
            method: 'DELETE'
        })
    },
    
    // Shift APIs
    shifts: {
        getAll: () => request('/api/shifts'),
        getById: (id) => request(`/api/shifts/${id}`),
        create: (shiftObj) => request('/api/shifts', {
            method: 'POST',
            body: JSON.stringify(shiftObj)
        }),
        update: (id, shiftObj) => request(`/api/shifts/${id}`, {
            method: 'PUT',
            body: JSON.stringify(shiftObj)
        }),
        delete: (id) => request(`/api/shifts/${id}`, {
            method: 'DELETE'
        })
    },
    
    // Shift Assignment APIs
    assignments: {
        getAll: () => request('/api/assignments'),
        getById: (id) => request(`/api/assignments/${id}`),
        getByStatus: (status) => request(`/api/assignments/status?status=${status}`),
        create: (assignmentObj) => request('/api/assignments', {
            method: 'POST',
            body: JSON.stringify(assignmentObj)
        }),
        update: (id, assignmentObj) => request(`/api/assignments/${id}`, {
            method: 'PUT',
            body: JSON.stringify(assignmentObj)
        }),
        delete: (id) => request(`/api/assignments/${id}`, {
            method: 'DELETE'
        })
    },
    
    // Attendance APIs
    attendance: {
        getAll: () => request('/api/attendance'),
        getById: (id) => request(`/api/attendance/${id}`),
        create: (attendanceObj) => request('/api/attendance', {
            method: 'POST',
            body: JSON.stringify(attendanceObj)
        }),
        update: (id, attendanceObj) => request(`/api/attendance/${id}`, {
            method: 'PUT',
            body: JSON.stringify(attendanceObj)
        }),
        delete: (id) => request(`/api/attendance/${id}`, {
            method: 'DELETE'
        })
    },
    
    // Leave Request APIs
    leaves: {
        getAll: () => request('/api/leaves'),
        getById: (id) => request(`/api/leaves/${id}`),
        create: (leaveObj) => request('/api/leaves', {
            method: 'POST',
            body: JSON.stringify(leaveObj)
        }),
        update: (id, leaveObj) => request(`/api/leaves/${id}`, {
            method: 'PUT',
            body: JSON.stringify(leaveObj)
        }),
        delete: (id) => request(`/api/leaves/${id}`, {
            method: 'DELETE'
        })
    }
};
