// ========================================
// Theme Management
// ========================================
const themeToggle = document.getElementById('themeToggle');
const html = document.documentElement;

// Load saved theme or default to light
const savedTheme = localStorage.getItem('theme') || 'light';
html.setAttribute('data-theme', savedTheme);

// Theme toggle event listener
themeToggle.addEventListener('click', () => {
    const currentTheme = html.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    // Add animation
    themeToggle.style.transform = 'rotate(360deg)';
    setTimeout(() => {
        themeToggle.style.transform = '';
    }, 300);
});

// ========================================
// Admin Login Form Handler
// ========================================
const adminLoginForm = document.getElementById('adminLoginForm');
const adminError = document.getElementById('adminError');

adminLoginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const username = document.getElementById('adminUsername').value.trim();
    const password = document.getElementById('adminPassword').value;
    
    // Get admin credentials from localStorage
    const adminCredentials = JSON.parse(localStorage.getItem('adminCredentials')) || {
        username: 'admin',
        password: 'admin123'
    };
    
    // Save default credentials if not exists
    if (!localStorage.getItem('adminCredentials')) {
        localStorage.setItem('adminCredentials', JSON.stringify(adminCredentials));
    }
    
    // Validate credentials
    if (username === adminCredentials.username && password === adminCredentials.password) {
        // Store admin session
        sessionStorage.setItem('adminLoggedIn', 'true');
        
        // Add success animation
        adminLoginForm.style.transform = 'scale(0.95)';
        setTimeout(() => {
            window.location.href = 'admin.html';
        }, 200);
    } else {
        // Show error message
        adminError.textContent = 'Invalid credentials. Please try again.';
        adminError.style.animation = 'shake 0.5s';
        
        // Clear error after 3 seconds
        setTimeout(() => {
            adminError.textContent = '';
            adminError.style.animation = '';
        }, 3000);
        
        // Shake the card
        const adminCard = document.querySelector('.admin-card');
        adminCard.style.animation = 'shake 0.5s';
        setTimeout(() => {
            adminCard.style.animation = '';
        }, 500);
    }
});

// ========================================
// Student Login Form Handler
// ========================================
const studentLoginForm = document.getElementById('studentLoginForm');
const studentError = document.getElementById('studentError');

studentLoginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const rollNumber = document.getElementById('studentRollNumber').value.trim().toUpperCase();
    
    // Get students from localStorage
    const students = JSON.parse(localStorage.getItem('students')) || [];
    
    // Check if student exists
    const student = students.find(s => s.rollNumber === rollNumber);
    
    if (student) {
        // Store student session
        sessionStorage.setItem('studentLoggedIn', 'true');
        sessionStorage.setItem('currentStudent', JSON.stringify(student));
        
        // Add success animation
        studentLoginForm.style.transform = 'scale(0.95)';
        setTimeout(() => {
            window.location.href = 'student.html';
        }, 200);
    } else {
        // Show error message
        studentError.textContent = 'Roll number not found. Please contact admin.';
        studentError.style.animation = 'shake 0.5s';
        
        // Clear error after 3 seconds
        setTimeout(() => {
            studentError.textContent = '';
            studentError.style.animation = '';
        }, 3000);
        
        // Shake the card
        const studentCard = document.querySelector('.student-card');
        studentCard.style.animation = 'shake 0.5s';
        setTimeout(() => {
            studentCard.style.animation = '';
        }, 500);
    }
});

// ========================================
// Animations
// ========================================

// Add shake animation to CSS dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
`;
document.head.appendChild(style);

// Intersection Observer for scroll animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe feature cards
document.addEventListener('DOMContentLoaded', () => {
    const featureCards = document.querySelectorAll('.feature-card');
    featureCards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(card);
    });
});

// ========================================
// Input Focus Effects
// ========================================
const formInputs = document.querySelectorAll('.form-input');

formInputs.forEach(input => {
    input.addEventListener('focus', function() {
        this.parentElement.style.transform = 'scale(1.02)';
        this.parentElement.style.transition = 'transform 0.2s ease';
    });
    
    input.addEventListener('blur', function() {
        this.parentElement.style.transform = 'scale(1)';
    });
});

// ========================================
// Prevent Back Navigation After Login
// ========================================
window.addEventListener('load', () => {
    // Clear sessions if on homepage
    if (window.location.pathname.endsWith('index.html') || window.location.pathname === '/') {
        // Don't clear on initial load, only when navigating back
        if (performance.navigation.type === 2) { // Back button
            sessionStorage.removeItem('adminLoggedIn');
            sessionStorage.removeItem('studentLoggedIn');
            sessionStorage.removeItem('currentStudent');
        }
    }
});

// ========================================
// Keyboard Navigation
// ========================================
document.addEventListener('keydown', (e) => {
    // Alt + A for Admin Login focus
    if (e.altKey && e.key === 'a') {
        e.preventDefault();
        document.getElementById('adminUsername').focus();
    }
    
    // Alt + S for Student Login focus
    if (e.altKey && e.key === 's') {
        e.preventDefault();
        document.getElementById('studentRollNumber').focus();
    }
    
    // Alt + T for Theme Toggle
    if (e.altKey && e.key === 't') {
        e.preventDefault();
        themeToggle.click();
    }
});

console.log('%c🎓 FaceAttend System Loaded Successfully!', 'color: #667eea; font-size: 16px; font-weight: bold;');
console.log('%cKeyboard Shortcuts:', 'color: #764ba2; font-weight: bold;');
console.log('Alt + A: Focus Admin Login');
console.log('Alt + S: Focus Student Login');
console.log('Alt + T: Toggle Theme');
