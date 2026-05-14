// ===== CONFIG =====
const API_URL = 'http://localhost:5000/api';
let authToken = localStorage.getItem('adminToken');

// ===== AUTH CHECK =====
if (!authToken && !window.location.href.includes('login.html')) {
    window.location.href = 'login.html';
}

// ===== API HELPER =====
async function apiRequest(endpoint, method = 'GET', body = null, requireAuth = true) {
    const headers = {
        'Content-Type': 'application/json'
    };
    
    if (requireAuth && authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }
    
    const config = {
        method,
        headers,
        body: body ? JSON.stringify(body) : null
    };
    
    try {
        const response = await fetch(`${API_URL}${endpoint}`, config);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'So\'rovda xato');
        }
        
        return data;
    } catch (err) {
        console.error('API Error:', err);
        showToast(err.message, 'error');
        throw err;
    }
}

// ===== RENDER PROJECTS =====
async function renderProjects() {
    try {
        const response = await apiRequest('/projects');
        const projects = response.data || [];
        
        const tbody = document.getElementById('projectsTableBody');
        
        if (projects.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 40px; color: #78909c;">
                        <i class="fas fa-inbox" style="font-size: 40px; margin-bottom: 10px; display: block;"></i>
                        Hozircha loyihalar yo\'q
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = projects.map(project => `
            <tr data-id="${project._id}">
                <td><strong>${escapeHtml(project.name)}</strong></td>
                <td>
                    <span style="text-transform: capitalize;">
                        ${getTypeIcon(project.type)} ${project.type}
                    </span>
                </td>
                <td>${formatDate(project.date)}</td>
                <td>
                    <span class="status-badge ${project.status === 'done' ? 'status-done' : 'status-progress'}">
                        ${project.status === 'done' ? '✓ Yakunlangan' : '⏳ Jarayonda'}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-action btn-edit" onclick="editProject('${project._id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-action btn-delete" onclick="deleteProject('${project._id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
        
        // Update stats
        document.getElementById('totalProjects').textContent = projects.length;
        document.getElementById('totalFilms').textContent = projects.filter(p => p.type === 'kino').length;
        document.getElementById('totalVideos').textContent = projects.filter(p => p.type === 'mobilograf').length;
        
    } catch (err) {
        console.error('Render error:', err);
    }
}

// ===== UTILITY FUNCTIONS =====
function getTypeIcon(type) {
    const icons = { 'brandface': '🎬', 'mobilograf': '🎥', 'kino': '🎞️' };
    return icons[type] || '📋';
}

function formatDate(dateString) {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('uz-UZ');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ===== MODAL FUNCTIONS =====
function openModal(mode, projectId = null) {
    const modal = document.getElementById('projectModal');
    const form = document.getElementById('projectForm');
    const title = document.getElementById('modalTitle');
    
    if (mode === 'edit' && projectId) {
        // Fetch project data from API
        apiRequest(`/projects/${projectId}`).then(response => {
            const project = response.data;
            title.textContent = 'Loyihani tahrirlash';
            document.getElementById('projectId').value = project._id;
            document.getElementById('projectName').value = project.name;
            document.getElementById('projectType').value = project.type;
            document.getElementById('projectDate').value = project.date?.split('T')[0] || '';
            document.getElementById('projectStatus').value = project.status;
            document.getElementById('projectDesc').value = project.description || '';
        });
    } else {
        title.textContent = 'Yangi loyiha qo\'shish';
        form.reset();
        document.getElementById('projectId').value = '';
        document.getElementById('projectDate').value = new Date().toISOString().split('T')[0];
    }
    
    modal.classList.add('active');
}

function closeModal() {
    document.getElementById('projectModal').classList.remove('active');
}

function openDeleteModal(projectId) {
    document.getElementById('deleteProjectId').value = projectId;
    document.getElementById('deleteModal').classList.add('active');
}

function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('active');
}

// ===== CRUD OPERATIONS (API BILAN) =====

// ➕ CREATE / ✏️ UPDATE
document.getElementById('projectForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const id = document.getElementById('projectId').value;
    const name = document.getElementById('projectName').value.trim();
    const type = document.getElementById('projectType').value;
    const date = document.getElementById('projectDate').value;
    const status = document.getElementById('projectStatus').value;
    const description = document.getElementById('projectDesc').value.trim();
    
    if (!name) {
        showToast('Loyiha nomini kiriting!', 'error');
        return;
    }
    
    const payload = { name, type, date, status, description };
    
    try {
        if (id) {
            // UPDATE - NOMINI O'ZGARTIRISH SHU YERDA ISHLAYDI!
            await apiRequest(`/projects/${id}`, 'PUT', payload);
            showToast('✅ Loyiha muvaffaqiyatli yangilandi!');
        } else {
            // CREATE
            await apiRequest('/projects', 'POST', payload);
            showToast('✅ Yangi loyiha qo\'shildi!');
        }
        
        renderProjects();
        closeModal();
    } catch (err) {
        console.error('Save error:', err);
    }
});

// ✏️ EDIT
async function editProject(id) {
    openModal('edit', id);
}

// 🗑️ DELETE
async function deleteProject(id) {
    openDeleteModal(id);
}

async function confirmDelete() {
    const id = document.getElementById('deleteProjectId').value;
    
    try {
        await apiRequest(`/projects/${id}`, 'DELETE', null);
        showToast('🗑️ Loyiha o\'chirildi!');
        renderProjects();
        closeDeleteModal();
    } catch (err) {
        console.error('Delete error:', err);
    }
}

// ===== TOAST NOTIFICATION =====
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'error' ? 'exclamation-circle' : 'check-circle'}"></i>
        <span>${message}</span>
    `;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ===== LOGIN FUNCTION =====
async function handleLogin(username, password) {
    try {
        const response = await apiRequest('/auth/login', 'POST', { username, password }, false);
        
        if (response.success) {
            authToken = response.token;
            localStorage.setItem('adminToken', authToken);
            localStorage.setItem('adminUser', JSON.stringify(response.user));
            return true;
        }
        return false;
    } catch (err) {
        return false;
    }
}

// ===== LOGOUT =====
function logout() {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    authToken = null;
    window.location.href = 'login.html';
}

// ===== SIDEBAR & UI =====
document.querySelectorAll('.sidebar-menu a').forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        document.querySelectorAll('.sidebar-menu a').forEach(l => l.classList.remove('active'));
        this.classList.add('active');
        document.getElementById('sidebar')?.classList.remove('active');
    });
});

// Mobile menu toggle
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.getElementById('sidebar');

if (menuToggle && window.innerWidth <= 992) {
    menuToggle.style.display = 'flex';
}

menuToggle?.addEventListener('click', () => {
    sidebar?.classList.toggle('active');
});

// Close modals on outside click
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
    });
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
        closeDeleteModal();
    }
});

// ===== INITIALIZE =====
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('projectsTableBody')) {
        renderProjects();
    }
    console.log('✅ Admin panel yuklandi - API bilan!');
});

// Export for login page
window.handleLogin = handleLogin;