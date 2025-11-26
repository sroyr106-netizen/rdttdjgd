// ========================================
// Global Variables & Constants
// ========================================
let faceApiModelsLoaded = false;
let currentStream = null;
let currentFacingMode = 'user';
let capturedFaceDescriptor = null;
let isScanning = false;
let scanInterval = null;

// DOM Elements
const loadingOverlay = document.getElementById('loadingOverlay');
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// ========================================
// Initialize on Load
// ========================================
document.addEventListener('DOMContentLoaded', async () => {
    // Check if admin is logged in
    if (sessionStorage.getItem('adminLoggedIn') !== 'true') {
        window.location.href = 'index.html';
        return;
    }

    // Initialize theme
    initializeTheme();

    // Load face-api models
    await loadFaceApiModels();

    // Initialize event listeners
    initializeEventListeners();

    // Load data
    loadStudentsTable();
    loadSubjects();
    loadAttendanceRecords();

    console.log('%c🎓 Admin Portal Loaded!', 'color: #667eea; font-size: 16px; font-weight: bold;');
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
// Face API Models Loading
// ========================================
async function loadFaceApiModels() {
    try {
        loadingOverlay.classList.remove('hidden');

        const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
            faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
            faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
            faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL)
        ]);

        faceApiModelsLoaded = true;
        console.log('✅ Face API models loaded successfully');
    } catch (error) {
        console.error('Error loading face-api models:', error);
        showMessage('registerMessage', 'Failed to load face recognition models. Please refresh the page.', 'error');
    } finally {
        loadingOverlay.classList.add('hidden');
    }
}

// ========================================
// Event Listeners Initialization
// ========================================
function initializeEventListeners() {
    // Tab navigation
    tabButtons.forEach(button => {
        button.addEventListener('click', () => switchTab(button.dataset.tab));
    });

    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', logout);

    // Settings button
    document.getElementById('settingsBtn').addEventListener('click', () => {
        document.getElementById('settingsModal').classList.add('active');
        loadCurrentCredentials();
    });

    // Close settings modal
    document.getElementById('closeSettingsBtn').addEventListener('click', () => {
        document.getElementById('settingsModal').classList.remove('active');
    });

    // Settings form
    document.getElementById('settingsForm').addEventListener('submit', updateAdminCredentials);

    // Register form
    document.getElementById('registerForm').addEventListener('submit', registerStudent);
    document.getElementById('startCameraBtn').addEventListener('click', () => startCamera('register'));
    document.getElementById('switchCameraBtn').addEventListener('click', switchCamera);
    document.getElementById('captureFaceBtn').addEventListener('click', captureFace);

    // Student search
    document.getElementById('studentSearch').addEventListener('input', filterStudents);

    // Edit modal
    document.getElementById('closeEditBtn').addEventListener('click', () => {
        document.getElementById('editModal').classList.remove('active');
    });
    document.getElementById('editForm').addEventListener('submit', updateStudent);

    // Subject form
    document.getElementById('subjectForm').addEventListener('submit', addSubject);

    // Scan attendance
    document.getElementById('startScanCameraBtn').addEventListener('click', startScanning);
    document.getElementById('switchScanCameraBtn').addEventListener('click', switchScanCamera);
    document.getElementById('stopScanCameraBtn').addEventListener('click', stopScanning);

    // Attendance filters
    document.getElementById('recordSearch').addEventListener('input', filterAttendance);
    document.getElementById('dateFilter').addEventListener('change', filterAttendance);

    // Export buttons
    document.getElementById('copyBtn').addEventListener('click', copyAttendance);
    document.getElementById('excelBtn').addEventListener('click', exportToExcel);
    document.getElementById('pdfBtn').addEventListener('click', exportToPDF);
}

// ========================================
// Tab Switching
// ========================================
function switchTab(tabName) {
    tabButtons.forEach(btn => btn.classList.remove('active'));
    tabContents.forEach(content => content.classList.remove('active'));

    const activeButton = document.querySelector(`[data-tab="${tabName}"]`);
    const activeContent = document.getElementById(`${tabName}Tab`);

    if (activeButton && activeContent) {
        activeButton.classList.add('active');
        activeContent.classList.add('active');

        // Stop any active cameras when switching tabs
        stopAllCameras();

        // Refresh data based on tab
        if (tabName === 'manage') loadStudentsTable();
        if (tabName === 'subjects') loadSubjects();
        if (tabName === 'scan') {
            loadSubjectDropdown();
            loadAttendanceRecords();
        }
    }
}

// ========================================
// Camera Functions
// ========================================
async function startCamera(mode) {
    const video = mode === 'register' ? document.getElementById('registerVideo') : document.getElementById('scanVideo');
    const container = mode === 'register' ? document.getElementById('registerVideoContainer') : document.getElementById('scanVideoContainer');
    const startBtn = mode === 'register' ? document.getElementById('startCameraBtn') : document.getElementById('startScanCameraBtn');
    const switchBtn = mode === 'register' ? document.getElementById('switchCameraBtn') : document.getElementById('switchScanCameraBtn');
    const captureBtn = mode === 'register' ? document.getElementById('captureFaceBtn') : null;

    try {
        // Stop any existing stream
        if (currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
        }

        const constraints = {
            video: {
                facingMode: currentFacingMode,
                width: { ideal: 640 },
                height: { ideal: 480 }
            },
            audio: false
        };

        currentStream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = currentStream;

        container.style.display = 'block';
        startBtn.style.display = 'none';
        switchBtn.style.display = 'inline-flex';
        if (captureBtn) captureBtn.style.display = 'inline-flex';

        console.log(`✅ Camera started in ${mode} mode`);
    } catch (error) {
        console.error('Error accessing camera:', error);
        showMessage(`${mode}Message`, 'Failed to access camera. Please grant permission.', 'error');
    }
}

function switchCamera() {
    currentFacingMode = currentFacingMode === 'user' ? 'environment' : 'user';
    startCamera('register');
}

function switchScanCamera() {
    currentFacingMode = currentFacingMode === 'user' ? 'environment' : 'user';
    startCamera('scan');
}

function stopAllCameras() {
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
        currentStream = null;
    }

    const videos = document.querySelectorAll('video');
    videos.forEach(video => {
        if (video.srcObject) {
            video.srcObject.getTracks().forEach(track => track.stop());
            video.srcObject = null;
        }
    });

    const containers = document.querySelectorAll('.video-container');
    containers.forEach(container => container.style.display = 'none');

    // Reset buttons
    document.getElementById('startCameraBtn').style.display = 'inline-flex';
    document.getElementById('switchCameraBtn').style.display = 'none';
    document.getElementById('captureFaceBtn').style.display = 'none';

    if (isScanning) {
        stopScanning();
    }
}

// ========================================
// Face Capture for Registration
// ========================================
async function captureFace() {
    if (!faceApiModelsLoaded) {
        showMessage('registerMessage', 'Face detection models are still loading...', 'error');
        return;
    }

    const video = document.getElementById('registerVideo');
    const canvas = document.getElementById('registerCanvas');
    const statusDiv = document.getElementById('cameraStatus');
    const submitBtn = document.getElementById('registerSubmitBtn');

    try {
        statusDiv.textContent = 'Detecting face...';
        statusDiv.style.display = 'block';

        const detections = await faceapi
            .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceDescriptor();

        if (detections) {
            // Draw detection on canvas
            const displaySize = { width: video.videoWidth, height: video.videoHeight };
            faceapi.matchDimensions(canvas, displaySize);

            const resizedDetections = faceapi.resizeResults(detections, displaySize);
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            faceapi.draw.drawDetections(canvas, resizedDetections);
            faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);

            // Store face descriptor
            capturedFaceDescriptor = detections.descriptor;

            statusDiv.textContent = '✓ Face captured successfully!';
            statusDiv.style.color = '#38ef7d';
            submitBtn.disabled = false;

            console.log('✅ Face descriptor captured');
        } else {
            statusDiv.textContent = '✗ No face detected. Please try again.';
            statusDiv.style.color = '#f45c43';
            submitBtn.disabled = true;
        }
    } catch (error) {
        console.error('Error capturing face:', error);
        statusDiv.textContent = '✗ Error detecting face';
        statusDiv.style.color = '#f45c43';
        submitBtn.disabled = true;
    }
}

// ========================================
// Student Registration
// ========================================
async function registerStudent(e) {
    e.preventDefault();

    const name = document.getElementById('studentName').value.trim();
    const collegeId = document.getElementById('collegeId').value.trim();
    const rollNumber = document.getElementById('rollNumber').value.trim().toUpperCase();

    if (!capturedFaceDescriptor) {
        showMessage('registerMessage', 'Please capture student face before registering.', 'error');
        return;
    }

    try {
        // Check if student already exists
        const students = JSON.parse(localStorage.getItem('students')) || [];
        const existingStudent = students.find(s =>
            s.rollNumber === rollNumber || s.collegeId === collegeId
        );

        if (existingStudent) {
            showMessage('registerMessage', 'Student with this Roll Number or College ID already exists.', 'error');
            return;
        }

        // Create student object
        const student = {
            id: Date.now().toString(),
            name,
            collegeId,
            rollNumber,
            registeredDate: new Date().toISOString().split('T')[0]
        };

        // Save student data
        students.push(student);
        localStorage.setItem('students', JSON.stringify(students));

        // Save face descriptor to IndexedDB
        await saveFaceDescriptor(student.id, capturedFaceDescriptor);

        showMessage('registerMessage', `✓ Student ${name} registered successfully!`, 'success');

        // Reset form
        document.getElementById('registerForm').reset();
        document.getElementById('registerSubmitBtn').disabled = true;
        capturedFaceDescriptor = null;
        stopAllCameras();

        // Clear canvas
        const canvas = document.getElementById('registerCanvas');
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        document.getElementById('cameraStatus').style.display = 'none';

        console.log('✅ Student registered:', student);
    } catch (error) {
        console.error('Error registering student:', error);
        showMessage('registerMessage', 'Error registering student. Please try again.', 'error');
    }
}

// ========================================
// IndexedDB Functions for Face Descriptors
// ========================================
function openFaceDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('FaceAttendanceDB', 1);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains('faceDescriptors')) {
                db.createObjectStore('faceDescriptors', { keyPath: 'studentId' });
            }
        };
    });
}

async function saveFaceDescriptor(studentId, descriptor) {
    const db = await openFaceDB();
    const transaction = db.transaction(['faceDescriptors'], 'readwrite');
    const store = transaction.objectStore('faceDescriptors');

    await store.put({
        studentId,
        descriptor: Array.from(descriptor)
    });

    db.close();
}

async function getFaceDescriptor(studentId) {
    const db = await openFaceDB();
    const transaction = db.transaction(['faceDescriptors'], 'readonly');
    const store = transaction.objectStore('faceDescriptors');

    return new Promise((resolve, reject) => {
        const request = store.get(studentId);
        request.onsuccess = () => {
            db.close();
            resolve(request.result ? new Float32Array(request.result.descriptor) : null);
        };
        request.onerror = () => {
            db.close();
            reject(request.error);
        };
    });
}

async function deleteFaceDescriptor(studentId) {
    const db = await openFaceDB();
    const transaction = db.transaction(['faceDescriptors'], 'readwrite');
    const store = transaction.objectStore('faceDescriptors');

    await store.delete(studentId);
    db.close();
}

async function getAllFaceDescriptors() {
    const db = await openFaceDB();
    const transaction = db.transaction(['faceDescriptors'], 'readonly');
    const store = transaction.objectStore('faceDescriptors');

    return new Promise((resolve, reject) => {
        const request = store.getAll();
        request.onsuccess = () => {
            db.close();
            resolve(request.result.map(item => ({
                studentId: item.studentId,
                descriptor: new Float32Array(item.descriptor)
            })));
        };
        request.onerror = () => {
            db.close();
            reject(request.error);
        };
    });
}

// ========================================
// Student Management
// ========================================
function loadStudentsTable() {
    const tbody = document.getElementById('studentsTableBody');
    const students = JSON.parse(localStorage.getItem('students')) || [];

    if (students.length === 0) {
        tbody.innerHTML = '<tr class="empty-state"><td colspan="5">No students registered yet</td></tr>';
        return;
    }

    tbody.innerHTML = students.map(student => `
        <tr data-id="${student.id}">
            <td>${student.name}</td>
            <td>${student.collegeId}</td>
            <td>${student.rollNumber}</td>
            <td>${student.registeredDate}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-action btn-edit" onclick="editStudent('${student.id}')">Edit</button>
                    <button class="btn-action btn-delete" onclick="deleteStudent('${student.id}')">Delete</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function filterStudents(e) {
    const searchTerm = e.target.value.toLowerCase();
    const rows = document.querySelectorAll('#studentsTableBody tr');

    rows.forEach(row => {
        if (row.classList.contains('empty-state')) return;

        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

function editStudent(id) {
    const students = JSON.parse(localStorage.getItem('students')) || [];
    const student = students.find(s => s.id === id);

    if (!student) return;

    document.getElementById('editStudentId').value = student.id;
    document.getElementById('editName').value = student.name;
    document.getElementById('editCollegeId').value = student.collegeId;
    document.getElementById('editRollNumber').value = student.rollNumber;

    document.getElementById('editModal').classList.add('active');
}

async function updateStudent(e) {
    e.preventDefault();

    const id = document.getElementById('editStudentId').value;
    const name = document.getElementById('editName').value.trim();
    const collegeId = document.getElementById('editCollegeId').value.trim();
    const rollNumber = document.getElementById('editRollNumber').value.trim().toUpperCase();

    const students = JSON.parse(localStorage.getItem('students')) || [];
    const index = students.findIndex(s => s.id === id);

    if (index !== -1) {
        students[index] = { ...students[index], name, collegeId, rollNumber };
        localStorage.setItem('students', JSON.stringify(students));

        // Update attendance records with new info
        const attendance = JSON.parse(localStorage.getItem('attendance')) || [];
        attendance.forEach(record => {
            if (record.studentId === id) {
                record.rollNumber = rollNumber;
                record.name = name;
            }
        });
        localStorage.setItem('attendance', JSON.stringify(attendance));

        showMessage('editMessage', 'Student updated successfully!', 'success');
        setTimeout(() => {
            document.getElementById('editModal').classList.remove('active');
            loadStudentsTable();
        }, 1500);
    }
}

async function deleteStudent(id) {
    if (!confirm('Are you sure you want to delete this student? This will remove all attendance records.')) {
        return;
    }

    try {
        // Remove student
        const students = JSON.parse(localStorage.getItem('students')) || [];
        const filtered = students.filter(s => s.id !== id);
        localStorage.setItem('students', JSON.stringify(filtered));

        // Remove attendance records
        const attendance = JSON.parse(localStorage.getItem('attendance')) || [];
        const filteredAttendance = attendance.filter(a => a.studentId !== id);
        localStorage.setItem('attendance', JSON.stringify(filteredAttendance));

        // Remove face descriptor
        await deleteFaceDescriptor(id);

        loadStudentsTable();
        console.log('✅ Student deleted:', id);
    } catch (error) {
        console.error('Error deleting student:', error);
        alert('Error deleting student. Please try again.');
    }
}

// ========================================
// Subject Management
// ========================================
function loadSubjects() {
    const grid = document.getElementById('subjectsGrid');
    const subjects = JSON.parse(localStorage.getItem('subjects')) || [];

    if (subjects.length === 0) {
        grid.innerHTML = '<div class="empty-state-message">No subjects added yet</div>';
        return;
    }

    grid.innerHTML = subjects.map((subject, index) => `
        <div class="subject-card">
            <h3>${subject}</h3>
            <button onclick="deleteSubject(${index})" title="Delete subject">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>
    `).join('');
}

function addSubject(e) {
    e.preventDefault();

    const input = document.getElementById('subjectInput');
    const subjectName = input.value.trim();

    if (!subjectName) return;

    const subjects = JSON.parse(localStorage.getItem('subjects')) || [];

    if (subjects.includes(subjectName)) {
        showMessage('subjectMessage', 'Subject already exists.', 'error');
        return;
    }

    subjects.push(subjectName);
    localStorage.setItem('subjects', JSON.stringify(subjects));

    showMessage('subjectMessage', `✓ Subject "${subjectName}" added successfully!`, 'success');
    input.value = '';
    loadSubjects();
    loadSubjectDropdown();
}

function deleteSubject(index) {
    if (!confirm('Are you sure you want to delete this subject?')) return;

    const subjects = JSON.parse(localStorage.getItem('subjects')) || [];
    subjects.splice(index, 1);
    localStorage.setItem('subjects', JSON.stringify(subjects));

    loadSubjects();
    loadSubjectDropdown();
}

function loadSubjectDropdown() {
    const select = document.getElementById('subjectSelect');
    const subjects = JSON.parse(localStorage.getItem('subjects')) || [];

    select.innerHTML = '<option value="">-- Choose Subject --</option>' +
        subjects.map(subject => `<option value="${subject}">${subject}</option>`).join('');
}

// ========================================
// Attendance Scanning
// ========================================
async function startScanning() {
    const subjectSelect = document.getElementById('subjectSelect');
    const selectedSubject = subjectSelect.value;

    if (!selectedSubject) {
        showMessage('scanMessage', 'Please select a subject first.', 'error');
        return;
    }

    if (!faceApiModelsLoaded) {
        showMessage('scanMessage', 'Face detection models are still loading...', 'error');
        return;
    }

    await startCamera('scan');

    document.getElementById('startScanCameraBtn').style.display = 'none';
    document.getElementById('switchScanCameraBtn').style.display = 'inline-flex';
    document.getElementById('stopScanCameraBtn').style.display = 'inline-flex';

    isScanning = true;
    performFaceRecognition();
}

async function performFaceRecognition() {
    const video = document.getElementById('scanVideo');
    const canvas = document.getElementById('scanCanvas');
    const statusDiv = document.getElementById('recognitionStatus');
    const selectedSubject = document.getElementById('subjectSelect').value;

    if (!isScanning || !selectedSubject) return;

    try {
        const detections = await faceapi
            .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceDescriptor();

        const displaySize = { width: video.videoWidth, height: video.videoHeight };
        faceapi.matchDimensions(canvas, displaySize);

        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (detections) {
            const resizedDetections = faceapi.resizeResults(detections, displaySize);
            faceapi.draw.drawDetections(canvas, resizedDetections);
            faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);

            // Match face with database
            const matchedStudent = await matchFaceWithDatabase(detections.descriptor);

            if (matchedStudent) {
                statusDiv.textContent = `✓ Recognized: ${matchedStudent.name}`;
                statusDiv.style.backgroundColor = 'rgba(56, 239, 125, 0.9)';
                statusDiv.style.display = 'block';

                // Mark attendance
                await markAttendance(matchedStudent, selectedSubject);

                // Brief pause after recognition
                isScanning = false;
                setTimeout(() => {
                    statusDiv.style.display = 'none';
                    isScanning = true;
                    performFaceRecognition();
                }, 2000);
                return;
            } else {
                statusDiv.textContent = '✗ Face not recognized';
                statusDiv.style.backgroundColor = 'rgba(244, 92, 67, 0.9)';
                statusDiv.style.display = 'block';
            }
        } else {
            statusDiv.style.display = 'none';
        }
    } catch (error) {
        console.error('Error in face recognition:', error);
    }

    // Continue scanning
    if (isScanning) {
        setTimeout(() => performFaceRecognition(), 100);
    }
}

async function matchFaceWithDatabase(detectedDescriptor) {
    const students = JSON.parse(localStorage.getItem('students')) || [];
    const allDescriptors = await getAllFaceDescriptors();

    let bestMatch = null;
    let bestDistance = 0.6; // Threshold for matching

    for (const { studentId, descriptor } of allDescriptors) {
        const distance = faceapi.euclideanDistance(detectedDescriptor, descriptor);

        if (distance < bestDistance) {
            bestDistance = distance;
            const student = students.find(s => s.id === studentId);
            if (student) bestMatch = student;
        }
    }

    return bestMatch;
}

async function markAttendance(student, subject) {
    const attendance = JSON.parse(localStorage.getItem('attendance')) || [];

    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const time = now.toTimeString().split(' ')[0];

    // Check if already marked today for this subject
    const alreadyMarked = attendance.some(record =>
        record.studentId === student.id &&
        record.subject === subject &&
        record.date === today
    );

    if (alreadyMarked) {
        showMessage('scanMessage', `${student.name} has already been marked present for ${subject} today.`, 'info');
        return;
    }

    const record = {
        id: Date.now().toString(),
        studentId: student.id,
        rollNumber: student.rollNumber,
        name: student.name,
        subject,
        date: today,
        time,
        status: 'Present'
    };

    attendance.push(record);
    localStorage.setItem('attendance', JSON.stringify(attendance));

    loadAttendanceRecords();
    showMessage('scanMessage', `✓ Attendance marked for ${student.name} in ${subject}`, 'success');

    console.log('✅ Attendance marked:', record);
}

function stopScanning() {
    isScanning = false;
    stopAllCameras();

    document.getElementById('startScanCameraBtn').style.display = 'inline-flex';
    document.getElementById('switchScanCameraBtn').style.display = 'none';
    document.getElementById('stopScanCameraBtn').style.display = 'none';
    document.getElementById('recognitionStatus').style.display = 'none';
}

// ========================================
// Attendance Records
// ========================================
function loadAttendanceRecords() {
    const tbody = document.getElementById('attendanceTableBody');
    const attendance = JSON.parse(localStorage.getItem('attendance')) || [];

    if (attendance.length === 0) {
        tbody.innerHTML = '<tr class="empty-state"><td colspan="6">No attendance records yet</td></tr>';
        return;
    }

    // Sort by date and time (newest first)
    attendance.sort((a, b) => {
        const dateTimeA = new Date(`${a.date}T${a.time}`);
        const dateTimeB = new Date(`${b.date}T${b.time}`);
        return dateTimeB - dateTimeA;
    });

    tbody.innerHTML = attendance.map(record => `
        <tr data-id="${record.id}">
            <td>${record.rollNumber}</td>
            <td>${record.name}</td>
            <td>${record.subject}</td>
            <td>${record.date}</td>
            <td>${record.time}</td>
            <td><span class="status-badge">${record.status}</span></td>
        </tr>
    `).join('');
}

function filterAttendance() {
    const searchTerm = document.getElementById('recordSearch').value.toLowerCase();
    const dateFilter = document.getElementById('dateFilter').value;
    const rows = document.querySelectorAll('#attendanceTableBody tr');

    rows.forEach(row => {
        if (row.classList.contains('empty-state')) return;

        const text = row.textContent.toLowerCase();
        const cells = row.querySelectorAll('td');
        const rowDate = cells[3].textContent;

        const matchesSearch = text.includes(searchTerm);
        const matchesDate = !dateFilter || rowDate === dateFilter;

        row.style.display = matchesSearch && matchesDate ? '' : 'none';
    });
}

function getFilteredAttendance() {
    const searchTerm = document.getElementById('recordSearch').value.toLowerCase();
    const dateFilter = document.getElementById('dateFilter').value;
    const attendance = JSON.parse(localStorage.getItem('attendance')) || [];

    return attendance.filter(record => {
        const matchesSearch = !searchTerm ||
            record.name.toLowerCase().includes(searchTerm) ||
            record.rollNumber.toLowerCase().includes(searchTerm) ||
            record.subject.toLowerCase().includes(searchTerm);

        const matchesDate = !dateFilter || record.date === dateFilter;

        return matchesSearch && matchesDate;
    });
}

// ========================================
// Export Functions
// ========================================
function copyAttendance() {
    const filtered = getFilteredAttendance();

    if (filtered.length === 0) {
        showMessage('scanMessage', 'No records to copy.', 'error');
        return;
    }

    const text = filtered.map(r => `${r.rollNumber}\t${r.name}`).join('\n');

    navigator.clipboard.writeText(text).then(() => {
        showMessage('scanMessage', '✓ Copied to clipboard!', 'success');
    }).catch(err => {
        console.error('Error copying:', err);
        showMessage('scanMessage', 'Failed to copy.', 'error');
    });
}

function exportToExcel() {
    const filtered = getFilteredAttendance();

    if (filtered.length === 0) {
        showMessage('scanMessage', 'No records to export.', 'error');
        return;
    }

    const data = filtered.map(r => ({
        'Roll Number': r.rollNumber,
        'Name': r.name,
        'Subject': r.subject,
        'Date': r.date,
        'Time': r.time,
        'Status': r.status
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance');

    const fileName = `Attendance_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);

    showMessage('scanMessage', '✓ Excel file downloaded!', 'success');
}

function exportToPDF() {
    const filtered = getFilteredAttendance();

    if (filtered.length === 0) {
        showMessage('scanMessage', 'No records to export.', 'error');
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('Attendance Report', 14, 20);

    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 30);

    let y = 45;
    doc.setFontSize(12);
    doc.text('Roll No.', 14, y);
    doc.text('Name', 50, y);
    doc.text('Subject', 110, y);
    doc.text('Date', 150, y);
    doc.text('Time', 180, y);

    y += 7;
    doc.setFontSize(10);

    filtered.forEach(record => {
        if (y > 280) {
            doc.addPage();
            y = 20;
        }

        doc.text(record.rollNumber, 14, y);
        doc.text(record.name.substring(0, 20), 50, y);
        doc.text(record.subject.substring(0, 15), 110, y);
        doc.text(record.date, 150, y);
        doc.text(record.time, 180, y);

        y += 7;
    });

    const fileName = `Attendance_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);

    showMessage('scanMessage', '✓ PDF file downloaded!', 'success');
}

// ========================================
// Admin Settings
// ========================================
function loadCurrentCredentials() {
    const credentials = JSON.parse(localStorage.getItem('adminCredentials')) || {
        username: 'admin',
        password: 'admin123'
    };

    document.getElementById('newUsername').value = credentials.username;
}

function updateAdminCredentials(e) {
    e.preventDefault();

    const newUsername = document.getElementById('newUsername').value.trim();
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (newPassword !== confirmPassword) {
        showMessage('settingsMessage', 'Passwords do not match!', 'error');
        return;
    }

    if (newPassword.length < 6) {
        showMessage('settingsMessage', 'Password must be at least 6 characters.', 'error');
        return;
    }

    const credentials = { username: newUsername, password: newPassword };
    localStorage.setItem('adminCredentials', JSON.stringify(credentials));

    showMessage('settingsMessage', '✓ Credentials updated successfully!', 'success');

    setTimeout(() => {
        document.getElementById('settingsModal').classList.remove('active');
    }, 1500);
}

// ========================================
// Logout
// ========================================
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('adminLoggedIn');
        stopAllCameras();
        window.location.href = 'index.html';
    }
}

// ========================================
// Utility Functions
// ========================================
function showMessage(elementId, message, type) {
    const messageDiv = document.getElementById(elementId);
    messageDiv.textContent = message;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';

    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 4000);
}

// Make functions global for onclick handlers
window.editStudent = editStudent;
window.deleteStudent = deleteStudent;
window.deleteSubject = deleteSubject;
