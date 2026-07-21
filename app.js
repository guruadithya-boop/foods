// Global State
let auth = null;
let db = null;
let currentUser = null;
let userRole = 'worker'; // Default is worker
let recruiterStatus = 'none'; // 'none', 'pending', 'approved'
let isAdminSession = false; // Admin session unlocked via password
let isDemoMode = false;
let demoJobs = [];
let demoUsers = [];

// DOM Elements
const elements = {
    demoBanner: document.getElementById('demo-banner'),
    userName: document.getElementById('user-name'),
    userBadge: document.getElementById('user-badge'),
    btnSignout: document.getElementById('btn-signout'),
    btnThemeToggle: document.getElementById('btn-theme-toggle'),
    
    // Header Navigation buttons
    btnEditProfile: document.getElementById('btn-edit-profile'),
    btnShowWorker: document.getElementById('btn-show-worker'),
    btnRecruiterPortal: document.getElementById('btn-recruiter-portal'),
    btnAdminLogin: document.getElementById('btn-admin-login'),
    btnAdminPanel: document.getElementById('btn-admin-panel'),

    // Views
    viewAuth: document.getElementById('view-auth'),
    viewWorker: document.getElementById('view-worker'),
    viewRecruiterApply: document.getElementById('view-recruiter-apply'),
    viewRecruiter: document.getElementById('view-recruiter'),
    viewAdmin: document.getElementById('view-admin'),
    
    // Auth elements
    btnGoogleLogin: document.getElementById('btn-google-login'),
    
    // Recruiter Request elements
    recruiterApplyInitial: document.getElementById('recruiter-apply-initial'),
    recruiterApplyPending: document.getElementById('recruiter-apply-pending'),
    recruiterApplyForm: document.getElementById('recruiter-apply-form'),
    
    // Worker view elements
    workerJobsList: document.getElementById('worker-jobs-list'),
    
    // Recruiter view elements
    jobForm: document.getElementById('job-form'),
    recruiterJobsList: document.getElementById('recruiter-jobs-list'),
    
    // Admin view elements
    adminStatsJobs: document.getElementById('admin-stats-jobs'),
    adminStatsBookings: document.getElementById('admin-stats-bookings'),
    adminStatsUsers: document.getElementById('admin-stats-users'),
    adminPendingTable: document.getElementById('admin-pending-table-body'),
    adminJobsTable: document.getElementById('admin-jobs-table-body'),
    adminUsersTable: document.getElementById('admin-users-table-body'),
    btnAdminClose: document.getElementById('btn-admin-close'),
    
    // Admin Password Modal
    adminModal: document.getElementById('admin-modal'),
    adminPasswordInput: document.getElementById('admin-password-input'),
    btnAdminModalCancel: document.getElementById('btn-admin-modal-cancel'),
    btnAdminModalSubmit: document.getElementById('btn-admin-modal-submit'),

    // Worker Profile Modal
    workerProfileModal: document.getElementById('worker-profile-modal'),
    workerProfileForm: document.getElementById('worker-profile-form'),
    profileName: document.getElementById('profile-name'),
    profilePhone: document.getElementById('profile-phone'),
    profileSkills: document.getElementById('profile-skills')
};

// Initialize App
function init() {
    initTheme();
    const config = window.firebaseConfig;
    const isFileProtocol = location.protocol === 'file:';

    // Firebase Auth requires http/https. Force demo mode when opened directly as a file.
    if (isFileProtocol) {
        setupDemoMode(true);
    // Check if Firebase config is still using default placeholders
    } else if (!config || config.apiKey === "YOUR_API_KEY_HERE" || !config.apiKey) {
        setupDemoMode(false);
    } else {
        setupFirebaseMode(config);
    }
    
    setupEventListeners();
}

// -------------------------------------------------------------
// DEMO MODE SETUP (Runs completely client-side via LocalStorage)
// -------------------------------------------------------------
function setupDemoMode(isFileProtocol = false) {
    isDemoMode = true;
    elements.demoBanner.style.display = 'block';
    if (isFileProtocol) {
        elements.demoBanner.innerHTML = '⚠️ <strong>Opened via file://</strong> — Running in Demo Mode. To use Google Login &amp; Firebase, serve via a local server (e.g. <code>npx serve .</code> or VS Code Live Server).';
        console.warn("Running on file:// protocol. Firebase Auth requires http/https. Falling back to Demo Mode.");
    } else {
        elements.demoBanner.innerHTML = '⚠️ Running in Demo Mode (Mock Database). Customize <code>config.js</code> with your Firebase details to go live!';
        console.warn("Firebase config is empty. Running in Demo Mode (Mock Database).");
    }
    
    // Initialize Mock DB
    if (!localStorage.getItem('catering_demo_jobs')) {
        const initialJobs = [
            {
                id: "demo-job-1",
                recruiterId: "demo-rec-1",
                recruiterName: "Chef Antonio",
                recruiterEmail: "antonio@catering.com",
                roleName: "Sous Chef & Plating Assistant",
                description: "Need help with plate preparation, dressing, and salad assembly for an upscale wedding banquet. Black pants and clean white shirt required.",
                location: "Taj Gateway Hotel, Sector 4",
                locationUrl: "https://www.google.com/maps/search/?api=1&query=Taj+Gateway+Hotel+Sector+4",
                spotsNeeded: 4,
                spotsFilled: 2,
                workersBooked: ["worker-1", "worker-2"],
                createdAt: new Date().toISOString(),
                status: "open"
            },
            {
                id: "demo-job-2",
                recruiterId: "demo-rec-2",
                recruiterName: "Elegant Events",
                recruiterEmail: "events@elegant.com",
                roleName: "High-End Buffet Servers",
                description: "Catering service staff needed for corporate dinner. Tasks include replenishing food trays, clearing plates, and assisting guests. Friendly behavior is a must.",
                location: "Cyber City Convention Center, Hall B",
                locationUrl: "https://www.google.com/maps/search/?api=1&query=Cyber+City+Convention+Center",
                spotsNeeded: 5,
                spotsFilled: 5,
                workersBooked: ["worker-1", "worker-2", "worker-3", "worker-4", "worker-5"],
                createdAt: new Date().toISOString(),
                status: "closed"
            }
        ];
        localStorage.setItem('catering_demo_jobs', JSON.stringify(initialJobs));
    }
    
    if (!localStorage.getItem('catering_demo_users')) {
        const initialUsers = [
            { uid: "worker-1", name: "John Doe", email: "john@gmail.com", role: "worker", recruiterStatus: "none" },
            { uid: "worker-2", name: "Jane Smith", email: "jane@gmail.com", role: "worker", recruiterStatus: "none" },
            { uid: "demo-rec-1", name: "Chef Antonio", email: "antonio@catering.com", role: "recruiter", recruiterStatus: "approved" },
            { uid: "demo-rec-pending", name: "Chef Bobby", email: "bobby@catering.com", role: "worker", recruiterStatus: "pending" }
        ];
        localStorage.setItem('catering_demo_users', JSON.stringify(initialUsers));
    }
    
    demoJobs = JSON.parse(localStorage.getItem('catering_demo_jobs'));
    demoUsers = JSON.parse(localStorage.getItem('catering_demo_users'));
    
    // Simulate auth state from session
    const savedUser = sessionStorage.getItem('demo_current_user');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        const match = demoUsers.find(u => u.uid === currentUser.uid);
        if (match) {
            userRole = match.role;
            recruiterStatus = match.recruiterStatus || 'none';
            showView('view-worker');
            updateHeaderUI();
            // Show profile modal if worker profile is incomplete
            if (userRole === 'worker' && (!match.phone || !match.skills)) {
                openWorkerProfileModal(match);
            }
        } else {
            userRole = 'worker';
            recruiterStatus = 'none';
            showView('view-worker');
            updateHeaderUI();
        }
    } else {
        showView('view-auth');
    }
}

// Mock sign in for Demo Mode
function demoSignIn(emailPrefix) {
    currentUser = {
        uid: emailPrefix === 'recruiter' ? "demo-rec-1" : (emailPrefix === 'pending' ? "demo-rec-pending" : `demo-worker-${Date.now()}`),
        displayName: emailPrefix === 'recruiter' ? "Chef Antonio" : (emailPrefix === 'pending' ? "Chef Bobby" : "New Worker"),
        email: `${emailPrefix}@demo.com`
    };
    
    sessionStorage.setItem('demo_current_user', JSON.stringify(currentUser));
    
    // Find or register role in Demo Mode
    const match = demoUsers.find(u => u.uid === currentUser.uid);
    if (match) {
        userRole = match.role;
        recruiterStatus = match.recruiterStatus;
        isAdminSession = false;
        showView('view-worker');
        updateHeaderUI();
        // Prompt for worker profile if incomplete
        if (userRole === 'worker' && (!match.phone || !match.skills)) {
            openWorkerProfileModal(match);
        }
    } else {
        userRole = 'worker';
        recruiterStatus = 'none';
        // Save new user in mock DB
        const newUser = {
            uid: currentUser.uid,
            name: currentUser.displayName,
            email: currentUser.email,
            role: userRole,
            recruiterStatus: recruiterStatus,
            phone: '',
            skills: ''
        };
        demoUsers.push(newUser);
        localStorage.setItem('catering_demo_users', JSON.stringify(demoUsers));
        isAdminSession = false;
        showView('view-worker');
        updateHeaderUI();
        // New worker must fill profile
        openWorkerProfileModal(newUser);
    }
}

// -------------------------------------------------------------
// REAL FIREBASE MODE SETUP (v8 Compat)
// -------------------------------------------------------------
function setupFirebaseMode(config) {
    try {
        firebase.initializeApp(config);
        auth = firebase.auth();
        db = firebase.firestore();
        
        auth.onAuthStateChanged(async (user) => {
            if (user) {
                currentUser = user;
                const userDocRef = db.collection("users").doc(user.uid);
                
                try {
                    const userDoc = await userDocRef.get();
                    if (userDoc.exists) {
                        userRole = userDoc.data().role || 'worker';
                        recruiterStatus = userDoc.data().recruiterStatus || 'none';
                    } else {
                        // New Google Login user: Default role as worker
                        userRole = 'worker';
                        recruiterStatus = 'none';
                        await userDocRef.set({
                            uid: user.uid,
                            name: user.displayName || user.email,
                            email: user.email,
                            role: userRole,
                            recruiterStatus: recruiterStatus,
                            phone: '',
                            skills: '',
                            createdAt: new Date().toISOString()
                        });
                    }
                } catch (e) {
                    console.error("Database user config failed:", e);
                    // Fallback locally
                    userRole = 'worker';
                    recruiterStatus = 'none';
                }
                
                isAdminSession = false; // Reset admin session
                showView('view-worker');
                updateHeaderUI();

                // Show profile modal if worker profile is incomplete
                try {
                    const freshDoc = await userDocRef.get();
                    const data = freshDoc.data();
                    if (userRole === 'worker' && (!data.phone || !data.skills)) {
                        openWorkerProfileModal(data);
                    }
                } catch (e) { /* ignore */ }
            } else {
                currentUser = null;
                userRole = 'worker';
                recruiterStatus = 'none';
                isAdminSession = false;
                updateHeaderUI();
                showView('view-auth');
            }
        });
    } catch (error) {
        console.error("Firebase init failed: ", error);
        showToast("Firebase connection failed. Starting Demo Mode (mock database) instead.", "error");
        setupDemoMode();
    }
}

// -------------------------------------------------------------
// ROUTING & NAVIGATION
// -------------------------------------------------------------
function showView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
    
    // Render specific view data when navigated to
    if (viewId === 'view-worker') {
        loadJobsForWorker();
    } else if (viewId === 'view-recruiter') {
        loadJobsForRecruiter();
    } else if (viewId === 'view-admin') {
        loadAdminDashboard();
    } else if (viewId === 'view-recruiter-apply') {
        renderRecruiterApplicationView();
    }
}

function updateHeaderUI() {
    if (currentUser) {
        elements.userName.textContent = currentUser.displayName || currentUser.email;
        elements.btnSignout.style.display = 'block';
        elements.btnShowWorker.style.display = 'block';
        elements.btnRecruiterPortal.style.display = 'block';
        // Show Edit Profile button only for workers
        elements.btnEditProfile.style.display = (userRole === 'worker' && !isAdminSession) ? 'block' : 'none';
        
        // Show role badge
        let displayRoleName = userRole;
        if (isAdminSession) {
            displayRoleName = "Admin";
            elements.userBadge.className = "user-badge badge-admin";
            elements.btnAdminPanel.style.display = 'block';
            elements.btnAdminLogin.style.display = 'none';
        } else {
            elements.userBadge.className = `user-badge badge-${userRole}`;
            elements.btnAdminPanel.style.display = 'none';
            elements.btnAdminLogin.style.display = 'block';
        }
        elements.userBadge.textContent = displayRoleName;
        elements.userBadge.style.display = 'inline-block';
    } else {
        elements.userName.textContent = '';
        elements.userBadge.textContent = '';
        elements.userBadge.style.display = 'none';
        elements.btnSignout.style.display = 'none';
        elements.btnShowWorker.style.display = 'none';
        elements.btnEditProfile.style.display = 'none';
        elements.btnRecruiterPortal.style.display = 'none';
        elements.btnAdminLogin.style.display = 'none';
        elements.btnAdminPanel.style.display = 'none';
    }
}

// -------------------------------------------------------------
// EVENT LISTENERS
// -------------------------------------------------------------
function setupEventListeners() {
    // Theme Toggle
    if (elements.btnThemeToggle) {
        elements.btnThemeToggle.addEventListener('click', toggleTheme);
    }

    // Google Sign In
    elements.btnGoogleLogin.addEventListener('click', () => {
        if (isDemoMode) {
            const roleSim = prompt("Demo Mode: Enter 'worker' for new worker, 'recruiter' for Chef Antonio, or 'pending' for Chef Bobby:", "worker");
            if (roleSim) demoSignIn(roleSim);
        } else {
            const provider = new firebase.auth.GoogleAuthProvider();
            auth.signInWithPopup(provider).catch(error => {
                console.error("Auth popup failed: ", error);
                showToast("Login failed: " + error.message, "error");
            });
        }
    });

    // Sign Out
    elements.btnSignout.addEventListener('click', () => {
        if (isDemoMode) {
            sessionStorage.removeItem('demo_current_user');
            currentUser = null;
            userRole = 'worker';
            recruiterStatus = 'none';
            isAdminSession = false;
            updateHeaderUI();
            showView('view-auth');
        } else {
            auth.signOut().catch(err => console.error(err));
        }
    });

    // Header Links
    elements.btnShowWorker.addEventListener('click', () => showView('view-worker'));
    elements.btnEditProfile.addEventListener('click', () => {
        const u = demoUsers.find(user => user.uid === currentUser?.uid);
        openWorkerProfileModal(u || currentUser);
    });
    
    elements.btnRecruiterPortal.addEventListener('click', () => {
        if (userRole === 'recruiter') {
            showView('view-recruiter');
        } else {
            showView('view-recruiter-apply');
        }
    });

    // Admin Access Triggers
    elements.btnAdminLogin.addEventListener('click', () => {
        elements.adminPasswordInput.value = "";
        elements.adminModal.classList.add('active');
        elements.adminPasswordInput.focus();
    });

    elements.btnAdminPanel.addEventListener('click', () => {
        showView('view-admin');
    });

    elements.btnAdminClose.addEventListener('click', () => {
        showView('view-worker');
    });

    // Password verification modal
    elements.btnAdminModalCancel.addEventListener('click', () => {
        elements.adminModal.classList.remove('active');
    });

    elements.btnAdminModalSubmit.addEventListener('click', verifyAdminPassword);
    elements.adminPasswordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') verifyAdminPassword();
    });

    // Worker Profile Form Submit
    elements.workerProfileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = elements.profileName.value.trim();
        const phone = elements.profilePhone.value.trim();
        const skills = elements.profileSkills.value;

        if (!name || !phone || !skills) {
            showToast('Please fill in all fields.', 'warning');
            return;
        }

        const submitBtn = elements.workerProfileForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving...';

        if (isDemoMode) {
            const u = demoUsers.find(user => user.uid === currentUser.uid);
            if (u) {
                u.name = name;
                u.phone = phone;
                u.skills = skills;
                localStorage.setItem('catering_demo_users', JSON.stringify(demoUsers));
            }
            currentUser.displayName = name;
            sessionStorage.setItem('demo_current_user', JSON.stringify(currentUser));
            elements.workerProfileModal.classList.remove('active');
            updateHeaderUI();
            submitBtn.disabled = false;
            submitBtn.textContent = 'Save Profile & View Gigs';
            showToast('✅ Profile saved! You can now book gigs.');
        } else {
            try {
                await db.collection('users').doc(currentUser.uid).set(
                    { name, phone, skills },
                    { merge: true }
                );
                elements.workerProfileModal.classList.remove('active');
                updateHeaderUI();
                submitBtn.disabled = false;
                submitBtn.textContent = 'Save Profile & View Gigs';
                showToast('✅ Profile saved! You can now book gigs.');
            } catch (err) {
                console.error('Profile save failed:', err);
                showToast('Failed to save profile. Please try again.', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Save Profile & View Gigs';
            }
        }
    });

    // Recruiter Application Form Submit
    elements.recruiterApplyForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const company = document.getElementById('apply-company').value.trim();
        const phone   = document.getElementById('apply-contact').value.trim();
        const email   = document.getElementById('apply-email').value.trim();
        const desc    = document.getElementById('apply-desc').value.trim();

        if (!company || !phone || !email || !desc) {
            showToast('Please fill in all fields.', 'warning');
            return;
        }

        const submitBtn = elements.recruiterApplyForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';

        const applicationData = {
            recruiterStatus: 'pending',
            company,
            contactPhone: phone,
            businessEmail: email,
            businessDesc: desc
        };

        if (isDemoMode) {
            recruiterStatus = 'pending';
            const u = demoUsers.find(user => user.uid === currentUser.uid);
            if (u) {
                Object.assign(u, applicationData);
                localStorage.setItem('catering_demo_users', JSON.stringify(demoUsers));
            }
            // Populate pending display
            document.getElementById('pending-display-company').textContent = company;
            document.getElementById('pending-display-phone').textContent   = phone;
            document.getElementById('pending-display-email').textContent   = email;
            renderRecruiterApplicationView();
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Verification Application';
            showToast('📋 Application submitted! Awaiting admin review.');
        } else {
            try {
                await db.collection('users').doc(currentUser.uid).set(
                    applicationData,
                    { merge: true }
                );
                recruiterStatus = 'pending';
                document.getElementById('pending-display-company').textContent = company;
                document.getElementById('pending-display-phone').textContent   = phone;
                document.getElementById('pending-display-email').textContent   = email;
                renderRecruiterApplicationView();
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit Verification Application';
                showToast('📋 Application submitted! Awaiting admin review.');
            } catch (err) {
                console.error('Recruiter application failed:', err);
                showToast('Failed to submit application. Check database rules.', 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit Verification Application';
            }
        }
    });

    // Recruiter Job Form Submission
    elements.jobForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const roleName = document.getElementById('job-role').value.trim();
        const spotsNeeded = parseInt(document.getElementById('job-spots').value);
        const location = document.getElementById('job-location').value.trim();
        const description = document.getElementById('job-description').value.trim();

        if (!roleName || !spotsNeeded || !location || !description) {
            showToast("All fields are required.", "warning");
            return;
        }

        const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;

        const newJob = {
            recruiterId: currentUser.uid,
            recruiterName: currentUser.displayName || currentUser.email,
            recruiterEmail: currentUser.email,
            roleName,
            spotsNeeded,
            spotsFilled: 0,
            workersBooked: [],
            location,
            locationUrl: mapsUrl,
            description,
            createdAt: new Date().toISOString(),
            status: 'open'
        };

        if (isDemoMode) {
            newJob.id = 'demo-' + Date.now();
            demoJobs.unshift(newJob);
            localStorage.setItem('catering_demo_jobs', JSON.stringify(demoJobs));
            showToast("🚀 Job posted successfully!", "success");
            elements.jobForm.reset();
            loadJobsForRecruiter();
        } else {
            try {
                await db.collection("jobs").add(newJob);
                showToast("🚀 Job posted successfully!", "success");
                elements.jobForm.reset();
                loadJobsForRecruiter();
            } catch (error) {
                console.error("Error creating job:", error);
                showToast("❌ Failed to create job.", "error");
            }
        }
    });
}

// Verify Admin Password
function verifyAdminPassword() {
    const password = elements.adminPasswordInput.value;
    if (password === '12345678') {
        isAdminSession = true;
        elements.adminModal.classList.remove('active');
        updateHeaderUI();
        showView('view-admin');
        showToast("🛡️ Admin Mode Unlocked!", "success");
    } else {
        showToast("⛔ Incorrect Admin password! Access denied.", "error");
    }
}

// -------------------------------------------------------------
// RECRUITER APPLY / STATUS VIEW RENDERING
// -------------------------------------------------------------
function renderRecruiterApplicationView() {
    if (recruiterStatus === 'pending') {
        elements.recruiterApplyInitial.style.display = 'none';
        elements.recruiterApplyPending.style.display = 'block';
    } else {
        elements.recruiterApplyInitial.style.display = 'block';
        elements.recruiterApplyPending.style.display = 'none';
    }
}

// -------------------------------------------------------------
// WORKER VIEW LOGIC (Job list & Booking)
// -------------------------------------------------------------
function loadJobsForWorker() {
    elements.workerJobsList.innerHTML = '<div style="grid-column: 1/-1; text-align:center; color: var(--text-muted);">Loading jobs...</div>';

    if (isDemoMode) {
        renderWorkerJobs(demoJobs);
    } else {
        db.collection("jobs")
          .where("status", "==", "open")
          .onSnapshot((snapshot) => {
              const jobs = [];
              snapshot.forEach((doc) => {
                  jobs.push({ id: doc.id, ...doc.data() });
              });
              renderWorkerJobs(jobs);
          }, (error) => {
              console.error("Error fetching jobs: ", error);
          });
    }
}

function renderWorkerJobs(jobs) {
    if (jobs.length === 0) {
        elements.workerJobsList.innerHTML = '<div style="grid-column: 1/-1; text-align:center; color: var(--text-muted);">No open jobs available.</div>';
        return;
    }

    elements.workerJobsList.innerHTML = '';
    jobs.forEach(job => {
        const isBooked = job.workersBooked.includes(currentUser.uid);
        const isFull = job.spotsFilled >= job.spotsNeeded;
        const fillPercentage = Math.min((job.spotsFilled / job.spotsNeeded) * 100, 100);

        const card = document.createElement('div');
        card.className = 'job-card';
        card.innerHTML = `
            <div class="job-header">
                <div class="job-role">${escapeHTML(job.roleName)}</div>
                <span class="job-meta-tag ${isFull ? 'tag-closed' : 'tag-open'}">${isFull ? 'Full' : 'Open'}</span>
            </div>
            <div class="job-body">
                <p>${escapeHTML(job.description)}</p>
                <div class="job-details">
                    <div class="job-detail-item">
                        <strong>Recruiter:</strong> ${escapeHTML(job.recruiterName)} (${escapeHTML(job.recruiterEmail)})
                    </div>
                    <div class="job-detail-item">
                        <strong>Location:</strong> 
                        <a href="${job.locationUrl}" target="_blank" class="location-link">
                            📍 ${escapeHTML(job.location)} 
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                        </a>
                    </div>
                </div>
                <div class="spot-counter">
                    <span>Spots filled: <strong>${job.spotsFilled} / ${job.spotsNeeded}</strong></span>
                    <span style="font-size: 0.75rem; color: var(--text-secondary);">${Math.max(0, job.spotsNeeded - job.spotsFilled)} left</span>
                </div>
                <div class="progress-bar-container">
                    <div class="progress-bar-fill" style="width: ${fillPercentage}%"></div>
                </div>
            </div>
            <div class="job-footer" style="margin-top: 1rem;">
                ${isBooked ? 
                    `<button class="btn btn-danger" style="width:100%;" id="action-btn-${job.id}">Cancel Booking</button>` : 
                    (isFull ? 
                        `<button class="btn btn-secondary" style="width:100%;" disabled>Job Full</button>` : 
                        `<button class="btn btn-primary" style="width:100%;" id="action-btn-${job.id}">Book Spot</button>`
                    )
                }
            </div>
        `;

        elements.workerJobsList.appendChild(card);

        // Event listener for action buttons
        const actionBtn = document.getElementById(`action-btn-${job.id}`);
        if (actionBtn) {
            actionBtn.addEventListener('click', () => {
                if (isBooked) {
                    cancelSpot(job.id);
                } else {
                    bookSpot(job.id);
                }
            });
        }
    });
}

// Enforce atomic booking via transactions (First come first serve)
async function bookSpot(jobId) {
    if (isDemoMode) {
        const job = demoJobs.find(j => j.id === jobId);
        if (job.workersBooked.includes(currentUser.uid)) return;
        if (job.spotsFilled >= job.spotsNeeded) {
            showToast("Sorry, this job is already full!", "warning");
            return;
        }
        job.workersBooked.push(currentUser.uid);
        job.spotsFilled += 1;
        if (job.spotsFilled >= job.spotsNeeded) job.status = 'closed';
        
        localStorage.setItem('catering_demo_jobs', JSON.stringify(demoJobs));
        loadJobsForWorker();
        showToast("✅ Booking successful!", "success");
    } else {
        const jobRef = db.collection("jobs").doc(jobId);
        try {
            await db.runTransaction(async (transaction) => {
                const sfDoc = await transaction.get(jobRef);
                if (!sfDoc.exists) {
                    throw "Job does not exist!";
                }

                const job = sfDoc.data();
                if (job.workersBooked.includes(currentUser.uid)) {
                    throw "You are already booked for this job!";
                }

                if (job.spotsFilled >= job.spotsNeeded) {
                    throw "Sorry, this job is already full!";
                }

                const newWorkers = [...job.workersBooked, currentUser.uid];
                const newSpotsFilled = job.spotsFilled + 1;
                const status = newSpotsFilled >= job.spotsNeeded ? 'closed' : 'open';

                transaction.update(jobRef, { 
                    workersBooked: newWorkers,
                    spotsFilled: newSpotsFilled,
                    status: status
                });
            });
            showToast("✅ Booking successful!", "success");
        } catch (error) {
            console.error("Booking transaction failed: ", error);
            showToast(error, "error");
        }
    }
}

// Cancel Booking
async function cancelSpot(jobId) {
    if (isDemoMode) {
        const job = demoJobs.find(j => j.id === jobId);
        const idx = job.workersBooked.indexOf(currentUser.uid);
        if (idx > -1) {
            job.workersBooked.splice(idx, 1);
            job.spotsFilled -= 1;
            job.status = 'open';
            localStorage.setItem('catering_demo_jobs', JSON.stringify(demoJobs));
            loadJobsForWorker();
            showToast("Booking canceled.", "info");
        }
    } else {
        const jobRef = db.collection("jobs").doc(jobId);
        try {
            await db.runTransaction(async (transaction) => {
                const sfDoc = await transaction.get(jobRef);
                if (!sfDoc.exists) {
                    throw "Job does not exist!";
                }

                const job = sfDoc.data();
                const workerIdx = job.workersBooked.indexOf(currentUser.uid);
                if (workerIdx === -1) {
                    throw "You aren't booked for this job.";
                }

                const newWorkers = job.workersBooked.filter(uid => uid !== currentUser.uid);
                const newSpotsFilled = Math.max(0, job.spotsFilled - 1);

                transaction.update(jobRef, { 
                    workersBooked: newWorkers,
                    spotsFilled: newSpotsFilled,
                    status: 'open'
                });
            });
            showToast("Booking canceled.", "info");
        } catch (error) {
            console.error("Cancellation transaction failed: ", error);
            showToast(error, "error");
        }
    }
}

// -------------------------------------------------------------
// RECRUITER VIEW LOGIC (Create postings, see bookings)
// -------------------------------------------------------------
function loadJobsForRecruiter() {
    elements.recruiterJobsList.innerHTML = '<div style="text-align:center; color: var(--text-muted);">Loading your job postings...</div>';

    if (isDemoMode) {
        const myJobs = demoJobs.filter(j => j.recruiterId === currentUser.uid);
        renderRecruiterJobs(myJobs);
    } else {
        db.collection("jobs")
          .where("recruiterId", "==", currentUser.uid)
          .onSnapshot((snapshot) => {
              const jobs = [];
              snapshot.forEach((doc) => {
                  jobs.push({ id: doc.id, ...doc.data() });
              });
              renderRecruiterJobs(jobs);
          }, (error) => {
              console.error(error);
          });
    }
}

async function renderRecruiterJobs(jobs) {
    if (jobs.length === 0) {
        elements.recruiterJobsList.innerHTML = '<div style="text-align:center; color: var(--text-muted);">You have not posted any catering jobs yet.</div>';
        return;
    }

    elements.recruiterJobsList.innerHTML = '';
    
    // Fetch all user names in batch for looking up worker names
    let allUsers = [];
    if (isDemoMode) {
        allUsers = demoUsers;
    } else {
        try {
            const snapshot = await db.collection("users").get();
            snapshot.forEach(doc => {
                allUsers.push(doc.data());
            });
        } catch (e) {
            console.error("Error loading users:", e);
        }
    }

    jobs.forEach(job => {
        const fillPercentage = Math.min((job.spotsFilled / job.spotsNeeded) * 100, 100);
        
        // Map worker UIDs to details (include phone if available)
        const workerDetails = job.workersBooked.map(uid => {
            const userMatch = allUsers.find(u => u.uid === uid);
            if (!userMatch) return { display: 'Anonymous Worker', phone: '', skills: '' };
            return {
                display: userMatch.name || userMatch.email,
                email: userMatch.email || '',
                phone: userMatch.phone || '',
                skills: userMatch.skills || ''
            };
        });

        const card = document.createElement('div');
        card.className = 'job-card';
        card.style.style = 'margin-bottom: 1.5rem;';
        card.innerHTML = `
            <div class="job-header">
                <div>
                    <div class="job-role">${escapeHTML(job.roleName)}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.25rem;">Posted on: ${new Date(job.createdAt).toLocaleDateString()}</div>
                </div>
                <span class="job-meta-tag ${job.status === 'open' ? 'tag-open' : 'tag-closed'}">${job.status}</span>
            </div>
            <div class="job-body">
                <p>${escapeHTML(job.description)}</p>
                <div class="job-details">
                    <div class="job-detail-item">
                        <strong>Location:</strong> 
                        <a href="${job.locationUrl}" target="_blank" class="location-link">📍 ${escapeHTML(job.location)}</a>
                    </div>
                </div>
                
                <div class="spot-counter">
                    <span>Spots filled: <strong>${job.spotsFilled} / ${job.spotsNeeded}</strong></span>
                </div>
                <div class="progress-bar-container" style="margin-bottom: 1.25rem;">
                    <div class="progress-bar-fill" style="width: ${fillPercentage}%"></div>
                </div>

                <div class="worker-list">
                    <div class="worker-list-title">Booked Workers (${workerDetails.length}):</div>
                    ${workerDetails.length === 0 ? 
                        '<div style="font-size: 0.8rem; color: var(--text-muted); font-style: italic;">No bookings yet</div>' : 
                        workerDetails.map(w => `
                            <div class="worker-pill" style="display:flex; flex-direction:column; gap:2px; align-items:flex-start;">
                                <span>👷 <strong>${escapeHTML(w.display)}</strong>${w.skills ? ` &mdash; ${escapeHTML(w.skills)}` : ''}</span>
                                ${w.phone ? `<span style="font-size:0.75rem; color:var(--text-secondary); padding-left:1.3rem;">📞 ${escapeHTML(w.phone)}</span>` : ''}
                                ${w.email ? `<span style="font-size:0.75rem; color:var(--text-muted); padding-left:1.3rem;">✉️ ${escapeHTML(w.email)}</span>` : ''}
                            </div>`).join('')
                    }
                </div>
            </div>
            <div class="job-footer" style="margin-top: 1.5rem; justify-content: flex-end; display: flex; gap: 0.75rem;">
                <button class="btn btn-secondary" id="toggle-status-${job.id}">${job.status === 'open' ? 'Close Job' : 'Reopen Job'}</button>
                <button class="btn btn-danger" id="delete-job-${job.id}">Delete Post</button>
            </div>
        `;

        elements.recruiterJobsList.appendChild(card);

        // Wire event handlers
        document.getElementById(`toggle-status-${job.id}`).addEventListener('click', () => {
            toggleJobStatus(job.id, job.status);
        });

        document.getElementById(`delete-job-${job.id}`).addEventListener('click', async () => {
            const confirmed = await showConfirm("Are you sure you want to delete this job posting?");
            if (confirmed) {
                deleteJobPosting(job.id);
            }
        });
    });
}

// Toggle Job Status
async function toggleJobStatus(jobId, currentStatus) {
    const newStatus = currentStatus === 'open' ? 'closed' : 'open';
    if (isDemoMode) {
        const job = demoJobs.find(j => j.id === jobId);
        job.status = newStatus;
        localStorage.setItem('catering_demo_jobs', JSON.stringify(demoJobs));
        loadJobsForRecruiter();
    } else {
        try {
            await db.collection("jobs").doc(jobId).update({ status: newStatus });
            loadJobsForRecruiter();
        } catch (e) {
            console.error(e);
        }
    }
}

// Delete Job Posting
async function deleteJobPosting(jobId) {
    if (isDemoMode) {
        demoJobs = demoJobs.filter(j => j.id !== jobId);
        localStorage.setItem('catering_demo_jobs', JSON.stringify(demoJobs));
        loadJobsForRecruiter();
    } else {
        try {
            await db.collection("jobs").doc(jobId).delete();
            loadJobsForRecruiter();
        } catch (e) {
            console.error(e);
        }
    }
}

// -------------------------------------------------------------
// ADMIN VIEW LOGIC (Control / Admin Panel)
// -------------------------------------------------------------
async function loadAdminDashboard() {
    elements.adminPendingTable.innerHTML = '<tr><td colspan="4" style="text-align: center;">Loading pending approvals...</td></tr>';
    elements.adminJobsTable.innerHTML = '<tr><td colspan="6" style="text-align: center;">Loading jobs database...</td></tr>';
    elements.adminUsersTable.innerHTML = '<tr><td colspan="4" style="text-align: center;">Loading user logs...</td></tr>';

    let jobs = [];
    let users = [];

    if (isDemoMode) {
        jobs = demoJobs;
        users = demoUsers;
    } else {
        try {
            // Load Jobs
            const jobsSnap = await db.collection("jobs").get();
            jobsSnap.forEach(d => jobs.push({ id: d.id, ...d.data() }));

            // Load Users
            const usersSnap = await db.collection("users").get();
            usersSnap.forEach(d => users.push(d.data()));
        } catch (error) {
            console.error("Admin load failed:", error);
            showToast("Admin query error. Check firestore rules.", "error");
            return;
        }
    }

    // Render stats
    elements.adminStatsJobs.textContent = jobs.length;
    elements.adminStatsBookings.textContent = jobs.reduce((acc, curr) => acc + curr.spotsFilled, 0);
    elements.adminStatsUsers.textContent = users.length;

    // 1. Render Pending Recruiter Request Table
    elements.adminPendingTable.innerHTML = '';
    const pendingUsers = users.filter(u => u.recruiterStatus === 'pending');
    
    if (pendingUsers.length === 0) {
        elements.adminPendingTable.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--text-muted); font-style: italic;">No pending recruiter applications.</td></tr>';
    } else {
        pendingUsers.forEach(u => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <strong>${escapeHTML(u.name || 'N/A')}</strong><br>
                    <span style="font-size:0.8rem; color:var(--text-secondary);">✉️ ${escapeHTML(u.email)}</span>
                    ${u.contactPhone ? `<br><span style="font-size:0.8rem; color:var(--primary);">📞 ${escapeHTML(u.contactPhone)}</span>` : ''}
                </td>
                <td>
                    ${u.company ? `<strong>${escapeHTML(u.company)}</strong><br>` : '<em style="color:var(--text-muted)">Not provided</em>'}
                    ${u.businessEmail ? `<span style="font-size:0.8rem; color:var(--text-secondary);">📧 ${escapeHTML(u.businessEmail)}</span>` : ''}
                </td>
                <td style="max-width: 200px; font-size: 0.85rem; color: var(--text-secondary);">
                    ${u.businessDesc ? escapeHTML(u.businessDesc.slice(0, 120)) + (u.businessDesc.length > 120 ? '...' : '') : '<em>No description</em>'}
                </td>
                <td>
                    <button class="btn btn-success" style="padding: 0.3rem 0.6rem; font-size: 0.8rem; margin-right: 0.5rem;" id="btn-approve-${u.uid}">✅ Approve</button>
                    <button class="btn btn-danger" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" id="btn-reject-${u.uid}">❌ Reject</button>
                </td>
            `;
            elements.adminPendingTable.appendChild(tr);

            document.getElementById(`btn-approve-${u.uid}`).addEventListener('click', () => approveRecruiter(u.uid));
            document.getElementById(`btn-reject-${u.uid}`).addEventListener('click', () => rejectRecruiter(u.uid));
        });
    }

    // 2. Render Jobs Table
    elements.adminJobsTable.innerHTML = '';
    if (jobs.length === 0) {
        elements.adminJobsTable.innerHTML = '<tr><td colspan="6" style="text-align: center;">No job postings in system.</td></tr>';
    } else {
        jobs.forEach(job => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="font-weight: 600;">${escapeHTML(job.roleName)}</td>
                <td>${escapeHTML(job.recruiterName)}</td>
                <td>${escapeHTML(job.location)}</td>
                <td style="text-align: center;"><strong>${job.spotsFilled} / ${job.spotsNeeded}</strong></td>
                <td><span class="job-meta-tag ${job.status === 'open' ? 'tag-open' : 'tag-closed'}">${job.status}</span></td>
                <td>
                    <button class="btn btn-danger" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;" id="admin-del-job-${job.id}">Delete</button>
                </td>
            `;
            elements.adminJobsTable.appendChild(tr);
            
            document.getElementById(`admin-del-job-${job.id}`).addEventListener('click', async () => {
                const confirmed = await showConfirm(`ADMIN: Delete posting "${job.roleName}"?`);
                if (confirmed) {
                    deleteJobPosting(job.id).then(() => loadAdminDashboard());
                }
            });
        });
    }

    // 3. Render Users Table
    elements.adminUsersTable.innerHTML = '';
    users.forEach(u => {
        const isSelf = u.uid === currentUser.uid;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${escapeHTML(u.name || 'No Name')}</strong></td>
            <td>${escapeHTML(u.email)}</td>
            <td>
                <select class="user-role-select" id="admin-user-select-${u.uid}" ${isSelf ? 'disabled' : ''} style="padding: 0.2rem 0.5rem; font-size: 0.85rem; background: #000; border-radius: 4px; color: #fff;">
                    <option value="worker" ${u.role === 'worker' ? 'selected' : ''}>Worker</option>
                    <option value="recruiter" ${u.role === 'recruiter' ? 'selected' : ''}>Recruiter</option>
                    <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
                </select>
            </td>
            <td>
                ${isSelf ? '<span style="color: var(--text-muted); font-size: 0.8rem; font-style: italic;">Self (Current User)</span>' : `Status: ${escapeHTML(u.recruiterStatus || 'none')}`}
            </td>
        `;
        elements.adminUsersTable.appendChild(tr);

        if (!isSelf) {
            document.getElementById(`admin-user-select-${u.uid}`).addEventListener('change', (e) => {
                updateUserRoleByAdmin(u.uid, e.target.value);
            });
        }
    });
}

// Admin Action: Approve Recruiter
async function approveRecruiter(uid) {
    if (isDemoMode) {
        const u = demoUsers.find(user => user.uid === uid);
        if (u) {
            u.role = 'recruiter';
            u.recruiterStatus = 'approved';
            localStorage.setItem('catering_demo_users', JSON.stringify(demoUsers));
            showToast("Recruiter approved!", "success");
            loadAdminDashboard();
        }
    } else {
        try {
            await db.collection("users").doc(uid).set({
                role: 'recruiter',
                recruiterStatus: 'approved'
            }, { merge: true });
            showToast("Recruiter approved in Firestore!", "success");
            loadAdminDashboard();
        } catch (e) {
            console.error(e);
            showToast("Approval failed.", "error");
        }
    }
}

// Admin Action: Reject Recruiter
async function rejectRecruiter(uid) {
    if (isDemoMode) {
        const u = demoUsers.find(user => user.uid === uid);
        if (u) {
            u.role = 'worker';
            u.recruiterStatus = 'none';
            localStorage.setItem('catering_demo_users', JSON.stringify(demoUsers));
            showToast("Request rejected.", "info");
            loadAdminDashboard();
        }
    } else {
        try {
            await db.collection("users").doc(uid).set({
                role: 'worker',
                recruiterStatus: 'none'
            }, { merge: true });
            showToast("Request rejected in Firestore.", "info");
            loadAdminDashboard();
        } catch (e) {
            console.error(e);
            showToast("Rejection failed.", "error");
        }
    }
}

// Admin Action: Change User Role
async function updateUserRoleByAdmin(uid, newRole) {
    const status = newRole === 'recruiter' ? 'approved' : 'none';
    if (isDemoMode) {
        const u = demoUsers.find(user => user.uid === uid);
        if (u) {
            u.role = newRole;
            u.recruiterStatus = status;
            localStorage.setItem('catering_demo_users', JSON.stringify(demoUsers));
            showToast("User role updated successfully.", "success");
            loadAdminDashboard();
        }
    } else {
        try {
            await db.collection("users").doc(uid).set({ 
                role: newRole,
                recruiterStatus: status
            }, { merge: true });
            showToast("User role updated successfully in Firestore.", "success");
            loadAdminDashboard();
        } catch (e) {
            console.error(e);
            showToast("Failed to update user role.", "error");
        }
    }
}

// -------------------------------------------------------------
// UTILITY FUNCTIONS
// -------------------------------------------------------------
function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Open worker profile modal and pre-fill existing data
function openWorkerProfileModal(userData) {
    if (userData) {
        elements.profileName.value  = userData.name  || '';
        elements.profilePhone.value = userData.phone || '';
        if (userData.skills) elements.profileSkills.value = userData.skills;
    }
    elements.workerProfileModal.classList.add('active');
}

// Toast notification helper
function showToast(message, type = 'info') {
    let toast = document.getElementById('ag-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'ag-toast';
        toast.className = 'toast-notification';
        document.body.appendChild(toast);
    }
    
    // Set appropriate class based on type
    toast.className = `toast-notification toast-${type}`;
    toast.textContent = message;
    
    // Clear existing timeout
    if (toast.timeoutId) {
        clearTimeout(toast.timeoutId);
    }
    
    requestAnimationFrame(() => {
        toast.classList.add('visible');
    });
    
    toast.timeoutId = setTimeout(() => {
        toast.classList.remove('visible');
    }, 3500);
}

// Custom Promise-based confirm dialog
function showConfirm(message) {
    return new Promise((resolve) => {
        const modal = document.getElementById('confirm-modal');
        const textEl = document.getElementById('confirm-modal-text');
        const cancelBtn = document.getElementById('btn-confirm-cancel');
        const okBtn = document.getElementById('btn-confirm-ok');
        
        textEl.textContent = message;
        modal.classList.add('active');
        
        const onOk = () => {
            modal.classList.remove('active');
            okBtn.removeEventListener('click', onOk);
            cancelBtn.removeEventListener('click', onCancel);
            resolve(true);
        };
        
        const onCancel = () => {
            modal.classList.remove('active');
            okBtn.removeEventListener('click', onOk);
            cancelBtn.removeEventListener('click', onCancel);
            resolve(false);
        };
        
        okBtn.addEventListener('click', onOk);
        cancelBtn.addEventListener('click', onCancel);
    });
}

// Theme handling
function initTheme() {
    const savedTheme = localStorage.getItem('catering_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    const themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) {
        themeBtn.textContent = savedTheme === 'light' ? '🌙' : '☀️';
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('catering_theme', newTheme);
    const themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) {
        themeBtn.textContent = newTheme === 'light' ? '🌙' : '☀️';
    }
    showToast(`Theme switched to ${newTheme} mode!`, 'info');
}

// Initialize on document load
window.addEventListener('DOMContentLoaded', init);
