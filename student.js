// ========================================
// Global Variables
// ========================================
let currentStudent = null;

// ========================================
// Initialize on Load
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    // Check if student is logged in
    if (sessionStorage.getItem('studentLoggedIn') !== 'true') {
        window.location.href = 'index.html';
        return;
    }

    // Get current student data
    currentStudent = JSON.parse(sessionStorage.getItem('currentStudent'));

    if (!currentStudent) {
        window.location.href = 'index.html';
        return;
    }

    // Initialize theme
    initializeTheme();

    // Load student data
    displayStudentInfo();
    calculateAttendanceStats();
    displaySubjectWiseAttendance();
    displayAttendanceHistory();

    // Initialize event listeners
    initializeEventListeners();

    console.log('%c📚 Student Portal Loaded!', 'color: #f093fb; font-size: 16px; font-weight: bold;');
});

// ========================================
// Theme Management
// ========================================
function initializeTheme() {
    const themeToggle = document.getElementById('themeToggle');
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    });
}

// ========================================
// Event Listeners
// ========================================
function initializeEventListeners() {
    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', logout);

    // Filter inputs
    document.getElementById('historySearch').addEventListener('input', filterHistory);
    document.getElementById('monthFilter').addEventListener('change', filterHistory);
}

// ========================================
// Display Student Information
// ========================================
function displayStudentInfo() {
    document.getElementById('studentName').textContent = currentStudent.name;
    document.getElementById('studentRoll').textContent = currentStudent.rollNumber;
    document.getElementById('studentCollege').textContent = currentStudent.collegeId;
}

// ========================================
// Calculate Attendance Statistics
// ========================================
function calculateAttendanceStats() {
    const attendance = JSON.parse(localStorage.getItem('attendance')) || [];
    const studentRecords = attendance.filter(record => record.studentId === currentStudent.id);

    if (studentRecords.length === 0) {
        document.getElementById('overallPercentage').textContent = '0%';
        document.getElementById('overallProgress').style.width = '0%';
        document.getElementById('totalPresent').textContent = '0';
        document.getElementById('totalClasses').textContent = '0';
        document.getElementById('totalSubjects').textContent = '0';
        document.getElementById('daysPresent').textContent = '0';
        return;
    }

    // Calculate overall stats
    const totalClasses = studentRecords.length;
    const totalPresent = studentRecords.filter(r => r.status === 'Present').length;
    const percentage = Math.round((totalPresent / totalClasses) * 100);

    // Get unique subjects
    const uniqueSubjects = [...new Set(studentRecords.map(r => r.subject))];

    // Get unique dates
    const uniqueDates = [...new Set(studentRecords.map(r => r.date))];

    // Update DOM with animation
    animateValue('overallPercentage', 0, percentage, 1000, '%');
    document.getElementById('overallProgress').style.width = percentage + '%';
    animateValue('totalPresent', 0, totalPresent, 800);
    animateValue('totalClasses', 0, totalClasses, 800);
    animateValue('totalSubjects', 0, uniqueSubjects.length, 600);
    animateValue('daysPresent', 0, uniqueDates.length, 600);

    // Update progress bar color based on percentage
    const progressBar = document.getElementById('overallProgress');
    if (percentage >= 75) {
        progressBar.style.background = 'var(--success-gradient)';
    } else if (percentage >= 50) {
        progressBar.style.background = 'linear-gradient(135deg, #ffd166 0%, #f77f00 100%)';
    } else {
        progressBar.style.background = 'var(--secondary-gradient)';
    }
}

// ========================================
// Display Subject-wise Attendance
// ========================================
function displaySubjectWiseAttendance() {
    const container = document.getElementById('subjectAttendance');
    const attendance = JSON.parse(localStorage.getItem('attendance')) || [];
    const studentRecords = attendance.filter(record => record.studentId === currentStudent.id);

    if (studentRecords.length === 0) {
        container.innerHTML = '<p class="empty-message">No attendance records found</p>';
        return;
    }

    // Group by subject
    const subjectStats = {};

    studentRecords.forEach(record => {
        if (!subjectStats[record.subject]) {
            subjectStats[record.subject] = {
                total: 0,
                present: 0
            };
        }
        subjectStats[record.subject].total++;
        if (record.status === 'Present') {
            subjectStats[record.subject].present++;
        }
    });

    // Create subject cards
    const subjectCards = Object.entries(subjectStats).map(([subject, stats]) => {
        const percentage = Math.round((stats.present / stats.total) * 100);

        return `
            <div class="subject-item">
                <div class="subject-header">
                    <span class="subject-name">${subject}</span>
                    <span class="subject-percentage">${percentage}%</span>
                </div>
                <div class="subject-progress">
                    <div class="subject-progress-fill" style="width: ${percentage}%"></div>
                </div>
                <p class="subject-detail">${stats.present} / ${stats.total} classes attended</p>
            </div>
        `;
    }).join('');

    container.innerHTML = subjectCards;
}

// ========================================
// Display Attendance History
// ========================================
function displayAttendanceHistory() {
    const tbody = document.getElementById('attendanceHistory');
    const attendance = JSON.parse(localStorage.getItem('attendance')) || [];
    const studentRecords = attendance.filter(record => record.studentId === currentStudent.id);

    if (studentRecords.length === 0) {
        tbody.innerHTML = '<tr class="empty-state"><td colspan="4">No attendance records found</td></tr>';
        return;
    }

    // Sort by date and time (newest first)
    studentRecords.sort((a, b) => {
        const dateTimeA = new Date(`${a.date}T${a.time}`);
        const dateTimeB = new Date(`${b.date}T${b.time}`);
        return dateTimeB - dateTimeA;
    });

    tbody.innerHTML = studentRecords.map(record => {
        const formattedDate = formatDate(record.date);
        const formattedTime = formatTime(record.time);

        return `
            <tr data-subject="${record.subject}" data-date="${record.date}">
                <td>${formattedDate}</td>
                <td>${record.subject}</td>
                <td>${formattedTime}</td>
                <td><span class="status-badge">${record.status}</span></td>
            </tr>
        `;
    }).join('');
}

// ========================================
// Filter Attendance History
// ========================================
function filterHistory() {
    const searchTerm = document.getElementById('historySearch').value.toLowerCase();
    const monthFilter = document.getElementById('monthFilter').value;
    const rows = document.querySelectorAll('#attendanceHistory tr');

    rows.forEach(row => {
        if (row.classList.contains('empty-state')) return;

        const subject = row.dataset.subject ? row.dataset.subject.toLowerCase() : '';
        const date = row.dataset.date || '';

        const matchesSearch = !searchTerm || subject.includes(searchTerm);
        const matchesMonth = !monthFilter || date.startsWith(monthFilter);

        row.style.display = matchesSearch && matchesMonth ? '' : 'none';
    });
}

// ========================================
// Utility Functions
// ========================================
function animateValue(elementId, start, end, duration, suffix = '') {
    const element = document.getElementById(elementId);
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
            current = end;
            clearInterval(timer);
        }
        element.textContent = Math.round(current) + suffix;
    }, 16);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

function formatTime(timeString) {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('studentLoggedIn');
        sessionStorage.removeItem('currentStudent');
        window.location.href = 'index.html';
    }
}

// ========================================
// Prevent Back Navigation After Login
// ========================================
window.addEventListener('load', () => {
    window.history.pushState(null, null, window.location.href);
    window.onpopstate = () => {
        window.history.pushState(null, null, window.location.href);
    };
});

console.log('%c📊 Attendance Stats Calculated', 'color: #38ef7d; font-weight: bold;');
