// ===== AUTH CHECK =====
if (!localStorage.getItem('isLoggedIn')) {
    window.location.href = 'login.html';
}

// ===== DATA STORAGE (LocalStorage bilan) =====
const STORAGE_KEY = 'samadbek_projects';
const MESSAGES_KEY = 'samadbek_messages';

// Default projects data
const defaultProjects = [
    { id: 1, name: 'International English School', type: 'brandface', date: '2026-05-10', status: 'done', desc: 'Reklama loyihasi' },
    { id: 2, name: 'IMAN Invest', type: 'brandface', date: '2026-05-08', status: 'done', desc: 'Investitsiya kompaniyasi' },
    { id: 3, name: 'Focus o\'quv markazi', type: 'mobilograf', date: '2026-05-05', status: 'progress', desc: 'Video kontent' },
    { id: 4, name: '"Qirmizi xonadon" seriali', type: 'kino', date: '2026-04-28', status: 'done', desc: 'Aktyorlik ishi' },
    { id: 5, name: '18+ Energetik', type: 'brandface', date: '2026-04-20', status: 'done', desc: 'Brend vakili' },
    { id: 6, name: 'Chicken House', type: 'mobilograf', date: '2026-04-15', status: 'done', desc: 'Restoran video' },
];

// Initialize data
function initData() {
    if (!localStorage.getItem(STORAGE_KEY)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultProjects));
    }
    if (!localStorage.getItem(MESSAGES_KEY)) {
        localStorage.setItem(MESSAGES_KEY, JSON.stringify([]));
    }
}

// Get projects from storage
function getProjects() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

// Save projects to storage
function saveProjects(projects) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

// ===== RENDER FUNCTIONS =====
function renderProjects() {
    const projects = getProjects();
    const tbody = document.getElementById('projectsTableBody');
    
    tbody.innerHTML = projects.map(project => `
        <tr>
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
                    <button class="btn-action btn-edit" onclick="editProject(${project.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-action btn-delete" onclick="deleteProject(${project.id})">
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
}

function getTypeIcon(type) {
    const icons = {
        'brandface': '🎬',
        'mobilograf': '🎥',
        'kino': '🎞️'
    };
    return icons[type] || '📋';
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('uz-UZ');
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
        const projects = getProjects();
        const project = projects.find(p => p.id === projectId);
        
        if (project) {
            title.textContent = 'Loyihani tahrirlash';
            document.getElementById('projectId').value = project.id;
            document.getElementById('projectName').value = project.name;
            document.getElementById('projectType').value = project.type;
            document.getElementById('projectDate').value = project.date || '';
            document.getElementById('projectStatus').value = project.status;
            document.getElementById('projectDesc').value = project.desc || '';
        }
    } else {
        title.textContent = 'Yangi loyiha qo\'shish';
        form.reset();
        document.getElementById('projectId').value = '';
        // Set today's date as default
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

// ===== CRUD OPERATIONS =====
document.getElementById('projectForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const id = document.getElementById('projectId').value;
    const name = document.getElementById('projectName').value.trim();
    const type = document.getElementById('projectType').value;
    const date = document.getElementById('projectDate').value;
    const status = document.getElementById('projectStatus').value;
    const desc = document.getElementById('projectDesc').value.trim();
    
    if (!name) {
        showToast('Loyiha nomini kiriting!', 'error');
        return;
    }
    
    const projects = getProjects();
    
    if (id) {
        // UPDATE
        const index = projects.findIndex(p => p.id == id);
        if (index !== -1) {
            projects[index] = { ...projects[index], name, type, date, status, desc };
            showToast('✅ Loyiha muvaffaqiyatli yangilandi!');
        }
    } else {
        // CREATE
        const newProject = {
            id: Date.now(),
            name,
            type,
            date,
            status,
            desc
        };
        projects.unshift(newProject);
        showToast('✅ Yangi loyiha qo\'shildi!');
    }
    
    saveProjects(projects);
    renderProjects();
    closeModal();
});

function editProject(id) {
    openModal('edit', id);
}

function deleteProject(id) {
    openDeleteModal(id);
}

function confirmDelete() {
    const id = document.getElementById('deleteProjectId').value;
    let projects = getProjects();
    projects = projects.filter(p => p.id != id);
    saveProjects(projects);
    renderProjects();
    closeDeleteModal();
    showToast('🗑️ Loyiha o\'chirildi!');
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

// ===== SIDEBAR NAVIGATION =====
document.querySelectorAll('.sidebar-menu a').forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        
        // Active class
        document.querySelectorAll('.sidebar-menu a').forEach(l => l.classList.remove('active'));
        this.classList.add('active');
        
        // Mobile: close sidebar
        document.getElementById('sidebar').classList.remove('active');
    });
});

// ===== MOBILE MENU TOGGLE =====
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.getElementById('sidebar');

if (window.innerWidth <= 992) {
    menuToggle.style.display = 'flex';
}

menuToggle?.addEventListener('click', () => {
    sidebar.classList.toggle('active');
});

window.addEventListener('resize', () => {
    if (window.innerWidth <= 992) {
        menuToggle.style.display = 'flex';
    } else {
        menuToggle.style.display = 'none';
        sidebar.classList.remove('active');
    }
});

// ===== LOGOUT =====
function logout() {
    localStorage.removeItem('isLoggedIn');
    window.location.href = 'login.html';
}

// ===== CLOSE MODALS ON OUTSIDE CLICK =====
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
});

// ===== KEYBOARD SHORTCUTS =====
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
        closeDeleteModal();
    }
});

// ===== INITIALIZE =====
document.addEventListener('DOMContentLoaded', () => {
    initData();
    renderProjects();
    console.log('✅ Admin panel yuklandi!');
});