// Global Variables
let currentUser = null;
let timers = {
    morning: { time: 0, interval: null, running: false },
    evening: { time: 0, interval: null, running: false }
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    checkUserSession();
});

// Initialize application
function initializeApp() {
    // Check if user is logged in
    const userData = localStorage.getItem('currentUser');
    if (userData) {
        currentUser = JSON.parse(userData);
        showLoggedInState();
    } else {
        showLoggedOutState();
    }
    
    // Initialize navigation
    setupNavigation();
    
    // Setup scroll effects
    setupScrollEffects();
    
    // Initialize task completion tracking
    initializeTaskTracking();
}

// Setup event listeners
function setupEventListeners() {
    // Navigation hamburger menu
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');
    
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
    });
    
    // Forms
    setupAuthForms();
    
    // Task checkboxes
    setupTaskCheckboxes();
    
    // Mobile menu links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        });
    });
}

// Navigation functionality
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetPage = link.getAttribute('href').substring(1);
            showPage(targetPage);
            
            // Update active nav link
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });
}

// Show specific page
function showPage(pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    // Show target page
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.add('active');
        
        // Add entrance animation
        targetPage.style.animation = 'none';
        setTimeout(() => {
            targetPage.style.animation = 'fadeInUp 0.6s ease-out';
        }, 10);
    }
}

// Scroll effects
function setupScrollEffects() {
    window.addEventListener('scroll', () => {
        const navbar = document.getElementById('navbar');
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });
}

// Authentication Forms
function setupAuthForms() {
    // Login form
    const loginForm = document.getElementById('login-form');
    loginForm.addEventListener('submit', handleLogin);
    
    // Register form
    const registerForm = document.getElementById('register-form');
    registerForm.addEventListener('submit', handleRegister);
    
    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn.addEventListener('click', handleLogout);
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    if (!email || !password) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    // Add loading animation to button
    const submitBtn = e.target.querySelector('.auth-btn');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...';
    submitBtn.disabled = true;
    
    try {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // For demo purposes, accept any email/password
        const userData = {
            id: Math.random().toString(36).substr(2, 9),
            name: email.split('@')[0],
            email: email,
            joinDate: new Date().toISOString(),
            stats: {
                streak: Math.floor(Math.random() * 30) + 1,
                completedTasks: Math.floor(Math.random() * 100) + 10,
                totalTime: (Math.random() * 50 + 5).toFixed(1)
            }
        };
        
        // Store user data
        currentUser = userData;
        localStorage.setItem('currentUser', JSON.stringify(userData));
        
        showToast('Welcome back! Login successful', 'success');
        showLoggedInState();
        showPage('home');
        
    } catch (error) {
        showToast('Login failed. Please try again.', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Handle registration
async function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;
    
    if (!name || !email || !password || !confirmPassword) {
        showToast('Please fill in all fields', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return;
    }
    
    if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
    }
    
    // Add loading animation
    const submitBtn = e.target.querySelector('.auth-btn');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account...';
    submitBtn.disabled = true;
    
    try {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const userData = {
            id: Math.random().toString(36).substr(2, 9),
            name: name,
            email: email,
            joinDate: new Date().toISOString(),
            stats: {
                streak: 0,
                completedTasks: 0,
                totalTime: 0
            }
        };
        
        currentUser = userData;
        localStorage.setItem('currentUser', JSON.stringify(userData));
        
        showToast('Account created successfully! Welcome to DailyBoost!', 'success');
        showLoggedInState();
        showPage('home');
        
    } catch (error) {
        showToast('Registration failed. Please try again.', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Handle logout
function handleLogout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    showLoggedOutState();
    showPage('home');
    showToast('Logged out successfully', 'success');
    
    // Reset timers
    resetTimer('morning');
    resetTimer('evening');
}

// Show logged in state
function showLoggedInState() {
    document.getElementById('login-link').style.display = 'none';
    document.getElementById('profile-link').style.display = 'block';
    document.getElementById('logout-btn').style.display = 'block';
    document.getElementById('routines-section').style.display = 'block';
    
    // Update profile information
    updateProfileDisplay();
}

// Show logged out state
function showLoggedOutState() {
    document.getElementById('login-link').style.display = 'block';
    document.getElementById('profile-link').style.display = 'none';
    document.getElementById('logout-btn').style.display = 'none';
    document.getElementById('routines-section').style.display = 'none';
}

// Update profile display
function updateProfileDisplay() {
    if (!currentUser) return;
    
    document.getElementById('profile-name').textContent = currentUser.name;
    document.getElementById('profile-email').textContent = currentUser.email;
    document.getElementById('days-streak').textContent = currentUser.stats.streak;
    document.getElementById('completed-tasks').textContent = currentUser.stats.completedTasks;
    document.getElementById('total-time').textContent = currentUser.stats.totalTime;
}

// Check user session
function checkUserSession() {
    const userData = localStorage.getItem('currentUser');
    if (userData) {
        currentUser = JSON.parse(userData);
        showLoggedInState();
    }
}

// Timer Functions
function startTimer(routine) {
    if (timers[routine].running) return;
    
    timers[routine].running = true;
    timers[routine].interval = setInterval(() => {
        timers[routine].time++;
        updateTimerDisplay(routine);
    }, 1000);
    
    // Update button states
    updateTimerButtons(routine, 'running');
    showToast(`${routine.charAt(0).toUpperCase() + routine.slice(1)} routine started!`, 'success');
}

function pauseTimer(routine) {
    if (!timers[routine].running) return;
    
    timers[routine].running = false;
    clearInterval(timers[routine].interval);
    
    updateTimerButtons(routine, 'paused');
    showToast(`${routine.charAt(0).toUpperCase() + routine.slice(1)} routine paused`, 'info');
}

function resetTimer(routine) {
    timers[routine].running = false;
    clearInterval(timers[routine].interval);
    timers[routine].time = 0;
    
    updateTimerDisplay(routine);
    updateTimerButtons(routine, 'stopped');
    
    // Reset all checkboxes
    const checkboxes = document.querySelectorAll(`#${routine}-tasks .task-checkbox`);
    checkboxes.forEach(checkbox => {
        checkbox.checked = false;
        checkbox.parentElement.classList.remove('completed');
    });
    
    showToast(`${routine.charAt(0).toUpperCase() + routine.slice(1)} routine reset`, 'info');
}

function updateTimerDisplay(routine) {
    const minutes = Math.floor(timers[routine].time / 60);
    const seconds = timers[routine].time % 60;
    const display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    document.getElementById(`${routine}-timer`).textContent = display;
}

function updateTimerButtons(routine, state) {
    const controls = document.querySelector(`#${routine}-tasks`).parentElement.querySelector('.routine-controls');
    const buttons = controls.querySelectorAll('button');
    
    buttons.forEach(btn => btn.classList.remove('active'));
    
    switch(state) {
        case 'running':
            controls.querySelector('.btn-secondary').classList.add('active');
            break;
        case 'paused':
            controls.querySelector('.btn-primary').classList.add('active');
            break;
        case 'stopped':
            break;
    }
}

// Task Management
function setupTaskCheckboxes() {
    const checkboxes = document.querySelectorAll('.task-checkbox');
    
    checkboxes.forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            const taskItem = e.target.parentElement;
            
            if (e.target.checked) {
                taskItem.classList.add('completed');
                taskItem.style.animation = 'none';
                setTimeout(() => {
                    taskItem.style.animation = 'bounce 0.6s ease';
                }, 10);
                
                // Update user stats
                if (currentUser) {
                    currentUser.stats.completedTasks++;
                    localStorage.setItem('currentUser', JSON.stringify(currentUser));
                    updateProfileDisplay();
                }
                
                showToast('Task completed! Great job!', 'success');
            } else {
                taskItem.classList.remove('completed');
                
                if (currentUser && currentUser.stats.completedTasks > 0) {
                    currentUser.stats.completedTasks--;
                    localStorage.setItem('currentUser', JSON.stringify(currentUser));
                    updateProfileDisplay();
                }
            }
            
            checkRoutineCompletion();
        });
    });
}

function initializeTaskTracking() {
    // Load saved task states from localStorage
    const savedTasks = localStorage.getItem('taskStates');
    if (savedTasks) {
        const taskStates = JSON.parse(savedTasks);
        Object.keys(taskStates).forEach(taskId => {
            const checkbox = document.getElementById(taskId);
            if (checkbox) {
                checkbox.checked = taskStates[taskId];
                if (taskStates[taskId]) {
                    checkbox.parentElement.classList.add('completed');
                }
            }
        });
    }
}

function saveTaskStates() {
    const taskStates = {};
    document.querySelectorAll('.task-checkbox').forEach(checkbox => {
        taskStates[checkbox.id] = checkbox.checked;
    });
    localStorage.setItem('taskStates', JSON.stringify(taskStates));
}

function checkRoutineCompletion() {
    saveTaskStates();
    
    // Check morning routine
    const morningTasks = document.querySelectorAll('#morning-tasks .task-checkbox');
    const morningCompleted = Array.from(morningTasks).every(task => task.checked);
    
    // Check evening routine
    const eveningTasks = document.querySelectorAll('#evening-tasks .task-checkbox');
    const eveningCompleted = Array.from(eveningTasks).every(task => task.checked);
    
    if (morningCompleted) {
        celebrateCompletion('morning');
    }
    
    if (eveningCompleted) {
        celebrateCompletion('evening');
    }
}

function celebrateCompletion(routine) {
    const routineCard = document.querySelector(`.${routine}-card`);
    routineCard.style.animation = 'none';
    setTimeout(() => {
        routineCard.style.animation = 'pulse 1s ease-in-out 3';
    }, 10);
    
    // Auto-stop timer if running
    if (timers[routine].running) {
        pauseTimer(routine);
    }
    
    // Update streak
    if (currentUser) {
        const today = new Date().toDateString();
        const lastCompletion = localStorage.getItem(`last_${routine}_completion`);
        
        if (lastCompletion !== today) {
            currentUser.stats.streak++;
            currentUser.stats.totalTime = parseFloat(currentUser.stats.totalTime) + (timers[routine].time / 60);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            localStorage.setItem(`last_${routine}_completion`, today);
            updateProfileDisplay();
        }
    }
    
    showToast(`🎉 ${routine.charAt(0).toUpperCase() + routine.slice(1)} routine completed! Streak updated!`, 'success');
}

// Toast Notifications
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    
    toastMessage.textContent = message;
    
    // Update toast style based on type
    toast.className = 'toast';
    if (type === 'error') {
        toast.style.background = 'rgba(245, 87, 108, 0.95)';
    } else if (type === 'info') {
        toast.style.background = 'rgba(255, 216, 155, 0.95)';
    } else {
        toast.style.background = 'rgba(102, 126, 234, 0.95)';
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Page Navigation Functions
function showLogin() {
    showPage('login');
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === '#login') {
            link.classList.add('active');
        }
    });
}

function showRegister() {
    showPage('register');
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
}

function showHome() {
    showPage('home');
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === '#home') {
            link.classList.add('active');
        }
    });
}

// Profile Functions
function editProfile() {
    const name = prompt('Enter your new name:', currentUser?.name || '');
    if (name && name.trim()) {
        currentUser.name = name.trim();
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        updateProfileDisplay();
        showToast('Profile updated successfully!', 'success');
    }
}

function exportData() {
    if (!currentUser) return;
    
    const data = {
        user: currentUser,
        taskStates: JSON.parse(localStorage.getItem('taskStates') || '{}'),
        exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dailyboost-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Data exported successfully!', 'success');
}

// Add some CSS animations via JavaScript
function addDynamicAnimations() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes bounce {
            0%, 20%, 60%, 100% {
                transform: translateY(0);
            }
            40% {
                transform: translateY(-10px);
            }
            80% {
                transform: translateY(-5px);
            }
        }
        
        .completed {
            background: rgba(34, 197, 94, 0.1) !important;
            border-left: 3px solid #22c55e !important;
        }
        
        .hamburger.active .bar:nth-child(2) {
            opacity: 0;
        }
        
        .hamburger.active .bar:nth-child(1) {
            transform: translateY(9px) rotate(45deg);
        }
        
        .hamburger.active .bar:nth-child(3) {
            transform: translateY(-9px) rotate(-45deg);
        }
    `;
    document.head.appendChild(style);
}

// Initialize dynamic animations
addDynamicAnimations();

// Auto-save progress every 30 seconds
setInterval(() => {
    if (currentUser) {
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        saveTaskStates();
    }
}, 30000);

// Add motivational quotes
const motivationalQuotes = [
    "Every small step counts towards your bigger goal!",
    "Consistency is the key to transformation!",
    "You're building amazing habits one day at a time!",
    "Progress, not perfection, is what matters!",
    "Your future self will thank you for today's efforts!"
];

// Show random motivational message
function showMotivationalMessage() {
    if (Math.random() < 0.3) { // 30% chance
        const randomQuote = motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)];
        setTimeout(() => {
            showToast(randomQuote, 'info');
        }, 2000);
    }
}

// Show motivational message on task completion
document.addEventListener('change', (e) => {
    if (e.target.classList.contains('task-checkbox') && e.target.checked) {
        showMotivationalMessage();
    }
});

console.log('🚀 DailyBoost is ready to transform your life!');