document.addEventListener('DOMContentLoaded', () => {
    /* ==========================================
       0. INITIAL DOM ELEMENTS & STATE MANAGEMENT
       ========================================== */
    const filterButtons = document.querySelectorAll('.filter-btn');
    const galleryItems = document.querySelectorAll('.gallery-item');
    
    // Lightbox Elements
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const closeBtn = document.getElementById('close-btn');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');

    // Navigation Search Element
    const searchBar = document.getElementById('nav-search');

    // Authentication Elements
    const authModal = document.getElementById('auth-modal');
    const loginTrigger = document.querySelector('.login-btn');
    const signupTrigger = document.querySelector('.signup-btn');
    const authCloseBtn = document.getElementById('auth-close-btn');
    const authTabs = document.querySelectorAll('.auth-tab-btn');
    const formPanels = document.querySelectorAll('.auth-form-container');
    const authActionsWrapper = document.querySelector('.auth-actions');
    const loginForm = document.querySelector('#login-form-panel form');
    const signupForm = document.querySelector('#signup-form-panel form');

    // Dynamic State Trackers
    let activeItems = [...galleryItems]; // Tracks items visible after filtering or searching
    let currentIndex = 0;

    /* ==========================================
       1. CATEGORY FILTER LOGIC
       ========================================== */
    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            // If the user chooses a filter category, clear out whatever they typed in search
            if (searchBar) searchBar.value = '';

            // Update active styling on categories
            document.querySelector('.filter-btn.active').classList.remove('active');
            button.classList.add('active');

            const targetCategory = button.getAttribute('data-target');
            activeItems = [];

            galleryItems.forEach(item => {
                const itemCategory = item.getAttribute('data-category');
                
                if (targetCategory === 'all' || itemCategory === targetCategory) {
                    item.classList.remove('hide');
                    activeItems.push(item);
                } else {
                    item.classList.add('hide');
                }
            });
        });
    });

    /* ==========================================
       2. REAL-TIME MULTI-FIELD SEARCH LOGIC
       ========================================== */
    if (searchBar) {
        searchBar.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase().trim();
            
            // Automatically reset category navigation highlights to "All" during an active search query
            const activeFilterBtn = document.querySelector('.filter-btn.active');
            const allFilterBtn = document.querySelector('[data-target="all"]');
            if (query !== "" && activeFilterBtn && allFilterBtn) {
                activeFilterBtn.classList.remove('active');
                allFilterBtn.classList.add('active');
            }

            activeItems = [];

            galleryItems.forEach(item => {
                const captionElement = item.querySelector('.img-overlay h3');
                
                if (captionElement) {
                    const captionText = captionElement.textContent.toLowerCase();
                    
                    if (captionText.includes(query)) {
                        item.classList.remove('hide');
                        activeItems.push(item);
                    } else {
                        item.classList.add('hide');
                    }
                }
            });
        });
    }

    /* ==========================================
       3. LIGHTBOX INTERACTION & CAROUSEL NAVIGATION
       ========================================== */
    const updateLightbox = (index) => {
        if (activeItems.length === 0) return;
        const targetItem = activeItems[index];
        const imgTarget = targetItem.querySelector('.gallery-img');
        const captionTarget = targetItem.querySelector('.img-overlay h3');

        lightboxImg.style.opacity = '0';
        setTimeout(() => {
            lightboxImg.src = imgTarget.src;
            lightboxCaption.textContent = captionTarget ? captionTarget.textContent : "";
            lightboxImg.style.opacity = '1';
        }, 150);
    };

    galleryItems.forEach(item => {
        item.addEventListener('click', () => {
            currentIndex = activeItems.indexOf(item);
            if (currentIndex === -1) return; // Ignore hidden elements clicking out of context

            updateLightbox(currentIndex);
            lightbox.classList.add('active');
            document.body.style.overflow = 'hidden';
        });
    });

    const closeLightbox = () => {
        lightbox.classList.remove('active');
        // Only return scroll functionality if login panels aren't also open
        if (!authModal || !authModal.classList.contains('active')) {
            document.body.style.overflow = 'auto';
        }
    };

    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });

    const showNext = () => {
        if (activeItems.length === 0) return;
        currentIndex = (currentIndex + 1) % activeItems.length;
        updateLightbox(currentIndex);
    };

    const showPrev = () => {
        if (activeItems.length === 0) return;
        currentIndex = (currentIndex - 1 + activeItems.length) % activeItems.length;
        updateLightbox(currentIndex);
    };

    if (nextBtn) nextBtn.addEventListener('click', showNext);
    if (prevBtn) prevBtn.addEventListener('click', showPrev);

    /* ==========================================
       4. LOCALSTORAGE USERS AUTH & USER PROFILE STATE
       ========================================== */
    const checkLoginStatus = () => {
        const loggedInUser = localStorage.getItem('currentUser');
        if (loggedInUser && authActionsWrapper) {
            authActionsWrapper.innerHTML = `
                <span class="user-greeting" style="margin-right: 10px; font-size: 0.95rem; color: var(--neon-cyan); font-weight: 500;">
                    <i class="fa-solid fa-user-astronaut"></i> Hi, ${loggedInUser}
                </span>
                <button class="btn-auth login-btn" id="logout-btn">Log Out</button>
            `;
            
            document.getElementById('logout-btn').addEventListener('click', () => {
                localStorage.removeItem('currentUser');
                window.location.reload();
            });
        }
    };

    const openAuthModal = (targetTab) => {
        if (!authModal) return;
        authModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        switchTab(targetTab);
    };

    const closeAuthModal = () => {
        if (!authModal) return;
        authModal.classList.remove('active');
        if (!lightbox.classList.contains('active')) {
            document.body.style.overflow = 'auto';
        }
    };

    const switchTab = (tabName) => {
        authTabs.forEach(tab => {
            tab.classList.toggle('active', tab.getAttribute('data-tab') === tabName);
        });
        formPanels.forEach(panel => {
            panel.classList.toggle('active', panel.id === `${tabName}-form-panel`);
        });
    };

    // Form Submissions Actions using persistent LocalStorage
    if (signupForm) {
        signupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = signupForm.querySelector('input[placeholder="Full Name"]').value;
            const email = signupForm.querySelector('input[placeholder="Email Address"]').value;
            const password = signupForm.querySelector('input[placeholder="Password"]').value;
            const users = JSON.parse(localStorage.getItem('pixyfy_users')) || [];

            if (users.some(user => user.email === email)) {
                alert('This email is already registered!');
                return;
            }

            users.push({ name, email, password });
            localStorage.setItem('pixyfy_users', JSON.stringify(users));
            alert('Account registered! Redirecting to sign in.');
            switchTab('login');
            signupForm.reset();
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = loginForm.querySelector('input[placeholder="Email Address"]').value;
            const password = loginForm.querySelector('input[placeholder="Password"]').value;
            const users = JSON.parse(localStorage.getItem('pixyfy_users')) || [];
            const authenticatedUser = users.find(u => u.email === email && u.password === password);

            if (authenticatedUser) {
                localStorage.setItem('currentUser', authenticatedUser.name.split(' ')[0]);
                closeAuthModal();
                checkLoginStatus();
                loginForm.reset();
            } else {
                alert('Wrong email or password details!');
            }
        });
    }

    // Static Click Event Mapping
    if (loginTrigger) loginTrigger.addEventListener('click', () => openAuthModal('login'));
    if (signupTrigger) signupTrigger.addEventListener('click', () => openAuthModal('signup'));
    if (authCloseBtn) authCloseBtn.addEventListener('click', closeAuthModal);
    if (authModal) authModal.addEventListener('click', (e) => { if (e.target === authModal) closeAuthModal(); });
    
    authTabs.forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.getAttribute('data-tab')));
    });

    /* ==========================================
       5. ESCAPE & KEYBOARD SHORTCUT SYSTEMS
       ========================================== */
    document.addEventListener('keydown', (e) => {
        // Escape controls for all modular UI sheets
        if (e.key === 'Escape') {
            closeAuthModal();
            closeLightbox();
        }
        
        // Lightbox carousel navigation triggers
        if (lightbox && lightbox.classList.contains('active')) {
            if (e.key === 'ArrowRight') showNext();
            if (e.key === 'ArrowLeft') showPrev();
        }
    });

    // Execute application login checks immediately at initial bootup
    checkLoginStatus();
});