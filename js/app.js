/**
 * app.js
 * Core application logic, routing, auth state, and initialization.
 */

const app = {
    state: {
        currentUser: null,
        currentView: 'home',
        browseCategory: 'all',
        searchQuery: ''
    },

    // ==========================================
    // Lifecycle & Initialization
    // ==========================================
    init: async () => {
        // Check session
        const session = localStorage.getItem('pakSession');
        if (session) {
            app.state.currentUser = JSON.parse(session);
        }

        // Attach global listeners
        app.attachListeners();

        // Initial routing based on hash or default
        const hash = window.location.hash.replace('#', '') || 'home';
        app.navigate(hash, null, true); // true = skip pushing state if just init
    },

    attachListeners: () => {
        // Mobile menu
        document.querySelector('.mobile-menu-toggle').addEventListener('click', () => {
            document.querySelector('.nav-links').classList.toggle('active');
        });

        // Global Search (Navbar)
        document.getElementById('globalSearch').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                app.navigate('browse', { search: e.target.value });
            }
        });

        // Browse Search
        document.getElementById('browseSearchInput')?.addEventListener('input', (e) => {
            app.state.searchQuery = e.target.value;
            app.renderBrowseGrid();
        });

        // Browse Filter
        document.getElementById('browseCategoryFilter')?.addEventListener('change', (e) => {
            app.state.browseCategory = e.target.value;
            app.renderBrowseGrid();
        });

        // Forms
        document.getElementById('loginForm')?.addEventListener('submit', app.handleLogin);
        document.getElementById('signupForm')?.addEventListener('submit', app.handleSignup);
        document.getElementById('reviewForm')?.addEventListener('submit', app.handleReviewSubmit);

        // Star rating UI
        document.querySelectorAll('#starInput i').forEach(star => {
            star.addEventListener('click', (e) => {
                const val = e.target.dataset.val;
                document.getElementById('reviewRatingVal').value = val;
                // update visual
                document.querySelectorAll('#starInput i').forEach(s => {
                    if (s.dataset.val <= val) {
                        s.classList.replace('fa-regular', 'fa-solid');
                        s.classList.add('text-warning');
                    } else {
                        s.classList.replace('fa-solid', 'fa-regular');
                        s.classList.remove('text-warning');
                    }
                });
            });
        });
    },

    updateAuthUI: () => {
        const u = app.state.currentUser;

        // Toggle Nav items
        document.querySelectorAll('.nav-item-auth').forEach(el => el.classList.toggle('hidden', !!u));
        document.querySelectorAll('.nav-item-user').forEach(el => el.classList.toggle('hidden', !u));
        document.querySelectorAll('.nav-item-admin').forEach(el => el.classList.toggle('hidden', !(u && u.role === 'admin')));

        // Update dashboard name
        if (u) {
            const dn = document.getElementById('dashboardUserName');
            if (dn) dn.textContent = u.name;
        }
    },


    // ==========================================
    // Routing (SPA Views)
    // ==========================================
    navigate: (viewName, params = {}, replaceState = false) => {
        // Auth Guards
        if (viewName === 'dashboard' && !app.state.currentUser) {
            uiUtils.showToast('Please log in first', 'error');
            return app.navigate('login');
        }
        if (viewName === 'admin' && (!app.state.currentUser || app.state.currentUser.role !== 'admin')) {
            uiUtils.showToast('Access Denied', 'error');
            return app.navigate('home');
        }

        // Hide all views
        document.querySelectorAll('.spa-view').forEach(v => {
            v.classList.remove('active');
            v.classList.add('hidden'); // fail-safe CSS class
        });

        // Show target
        const targetView = document.getElementById(`view-${viewName}`);
        if (targetView) {
            targetView.classList.remove('hidden');
            targetView.classList.add('active');
        }

        // Update Nav Active State
        document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
        const activeLink = Array.from(document.querySelectorAll('.nav-links a')).find(a => a.getAttribute('onclick')?.includes(viewName));
        if (activeLink) activeLink.parentElement.classList.add('active');

        // Close mobile menu
        document.querySelector('.nav-links').classList.remove('active');

        // Update state url
        if (!replaceState) {
            window.location.hash = viewName;
        }

        // Scroll top
        window.scrollTo(0, 0);

        app.state.currentView = viewName;
        app.updateAuthUI();

        // Run View-specific controller code
        app.mountView(viewName, params);
    },

    mountView: (viewName, params) => {
        switch (viewName) {
            case 'home':
                app.renderHome();
                break;
            case 'browse':
                if (params.category) {
                    app.state.browseCategory = params.category;
                    const filter = document.getElementById('browseCategoryFilter');
                    if (filter) filter.value = params.category;
                }
                if (params.search) {
                    app.state.searchQuery = params.search;
                    const searchInp = document.getElementById('browseSearchInput');
                    if (searchInp) searchInp.value = params.search;
                }
                app.renderBrowseGrid();
                break;
            case 'dashboard':
                userDashboard.init();
                break;
            case 'admin':
                adminDashboard.init();
                break;
        }
    },

    // ==========================================
    // Auth Logic
    // ==========================================
    handleLogin: async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const pass = document.getElementById('loginPassword').value;

        try {
            const user = await api.login(email, pass);
            app.state.currentUser = user;
            localStorage.setItem('pakSession', JSON.stringify(user));
            uiUtils.showToast(`Welcome back, ${user.name}!`);
            app.navigate(user.role === 'admin' ? 'admin' : 'dashboard');
        } catch (err) {
            uiUtils.showToast(err.message, 'error');
        }
    },

    handleSignup: async (e) => {
        e.preventDefault();
        const name = document.getElementById('signupName').value;
        const email = document.getElementById('signupEmail').value;
        const pass = document.getElementById('signupPassword').value;

        try {
            const user = await api.signup(name, email, pass);
            app.state.currentUser = user;
            localStorage.setItem('pakSession', JSON.stringify(user));
            uiUtils.showToast(`Account created successfully!`);
            app.navigate('dashboard');
        } catch (err) {
            uiUtils.showToast(err.message, 'error');
        }
    },

    logout: () => {
        app.state.currentUser = null;
        localStorage.removeItem('pakSession');
        uiUtils.showToast('Logged out successfully');
        app.navigate('home');
    },


    // ==========================================
    // Render Functions
    // ==========================================
    renderHome: async () => {
        // Cats
        const cats = await api.getCategories();
        document.getElementById('categoriesGrid').innerHTML = cats.map(components.renderCategoryCard).join('');

        // Featured
        const featured = await api.getFeaturedBooks();
        const wl = app.state.currentUser?.wishlist || [];
        document.getElementById('featuredBooksGrid').innerHTML = featured.map(b => components.renderBookCard(b, wl)).join('');
    },

    renderBrowseGrid: async () => {
        const grid = document.getElementById('browseBooksGrid');
        grid.innerHTML = '<div class="loader">Loading books...</div>';

        setTimeout(async () => {
            const books = await api.searchBooks(app.state.searchQuery, app.state.browseCategory);
            const wl = app.state.currentUser?.wishlist || [];
            if (books.length === 0) {
                grid.innerHTML = '<div class="empty-state">No books found matching your criteria.</div>';
                return;
            }
            grid.innerHTML = books.map(b => components.renderBookCard(b, wl)).join('');
        }, 300); // simulate latency
    },

    viewBookDetails: async (id) => {
        app.navigate('book-details'); // switch layout
        const container = document.getElementById('bookDetailsContainer');
        container.innerHTML = '<div class="loader">Loading details...</div>';

        const book = await api.getBookById(id);
        if (!book) return;

        // Add to recent
        if (app.state.currentUser) {
            const currU = app.state.currentUser;
            const updatedRecent = await api.addRecentView(currU.id, book.id);
            currU.recent = updatedRecent;
            localStorage.setItem('pakSession', JSON.stringify(currU));
        }

        const wl = app.state.currentUser?.wishlist || [];
        const isWished = wl.includes(id);

        container.innerHTML = `
            <div class="book-detail-cover">
                <img src="${book.cover}" alt="Cover">
            </div>
            <div class="book-detail-info">
                <span class="category-badge mb-2">${book.category}</span>
                <h2>${book.title}</h2>
                <h4 class="text-muted mb-3">by ${book.author}</h4>
                <div class="stats mb-3">
                    <span class="mr-2"><i class="fa-solid fa-eye text-primary"></i> ${book.views} Reads</span>
                </div>
                <p class="mb-4">${book.desc}</p>
                
                <div class="action-buttons">
                    <button class="btn-primary btn-lg"><i class="fa-solid fa-book-open"></i> Read Online</button>
                    <a href="${book.url}" target="_blank" class="btn-outline btn-lg"><i class="fa-solid fa-download"></i> Download PDF</a>
                    <button class="btn-icon btn-lg wish-btn ${isWished ? 'active' : ''}" onclick="app.toggleWishlist(${book.id}, event)" title="${isWished ? 'Remove from Wishlist' : 'Add to Wishlist'}">
                        <i class="${isWished ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
                    </button>
                </div>
            </div>
        `;

        // Render reviews
        const reviewList = document.getElementById('reviewList');
        const reviews = await api.getReviewsForBook(id);
        if (reviews.length === 0) {
            reviewList.innerHTML = '<p class="text-muted">No reviews yet. Be the first to review!</p>';
        } else {
            reviewList.innerHTML = reviews.map(components.renderReviewCard).join('');
        }

        // Show form if logged in
        const formC = document.getElementById('reviewFormContainer');
        if (app.state.currentUser) {
            formC.classList.remove('hidden');
            formC.dataset.bookId = id; // Store ID for submit handler
        } else {
            formC.classList.add('hidden');
        }
    },

    // ==========================================
    // Book Actions
    // ==========================================
    toggleWishlist: async (bookId, e) => {
        if (e) e.stopPropagation(); // prevent triggering details view if clicked on heart in card
        if (!app.state.currentUser) {
            uiUtils.showToast('Please log in to manage wishlist', 'error');
            return;
        }

        const wl = await api.toggleWishlist(app.state.currentUser.id, bookId);
        app.state.currentUser.wishlist = wl;
        localStorage.setItem('pakSession', JSON.stringify(app.state.currentUser));

        uiUtils.showToast('Wishlist updated');

        // Hard refresh current view to update icons
        if (app.state.currentView === 'home') app.renderHome();
        if (app.state.currentView === 'browse') app.renderBrowseGrid();
        if (app.state.currentView === 'dashboard') userDashboard.init();
        if (app.state.currentView === 'book-details') {
            const btn = e.target.closest('button');
            if (btn) {
                btn.classList.toggle('active');
                const i = btn.querySelector('i');
                i.classList.toggle('fa-solid');
                i.classList.toggle('fa-regular');
            }
        }
    },

    handleReviewSubmit: async (e) => {
        e.preventDefault();
        const bookId = document.getElementById('reviewFormContainer').dataset.bookId;
        const rating = parseInt(document.getElementById('reviewRatingVal').value);
        const text = document.getElementById('reviewText').value;

        if (!rating || rating === 0) return uiUtils.showToast('Please select a star rating', 'error');

        await api.addReview(bookId, app.state.currentUser.id, rating, text);
        uiUtils.showToast('Review submitted!');
        document.getElementById('reviewForm').reset();

        // Refresh reviews
        app.viewBookDetails(bookId);
    }
};

// ==========================================
// User Dashboard Controller
// ==========================================
const userDashboard = {
    init: async () => {
        userDashboard.showTab('wishlist');
    },

    showTab: async (tabId, el) => {
        // Toggle Nav
        if (el) {
            document.querySelectorAll('#view-dashboard .dashboard-nav li').forEach(li => li.classList.remove('active'));
            el.classList.add('active');
        }

        // Toggle Content
        document.querySelectorAll('#view-dashboard .dash-tab').forEach(t => t.classList.add('hidden'));
        document.getElementById(`dash-tab-${tabId}`).classList.remove('hidden');

        // Load Data
        const u = app.state.currentUser;
        if (tabId === 'wishlist') {
            const grid = document.getElementById('userWishlistGrid');
            if (u.wishlist.length === 0) {
                grid.innerHTML = '<p>Your wishlist is empty.</p>';
            } else {
                const books = [];
                for (let id of u.wishlist) {
                    const b = await api.getBookById(id);
                    if (b) books.push(b);
                }
                grid.innerHTML = books.map(b => components.renderBookCard(b, u.wishlist)).join('');
            }
        } else if (tabId === 'recent') {
            const grid = document.getElementById('userRecentGrid');
            if (u.recent.length === 0) {
                grid.innerHTML = '<p>No recently viewed books.</p>';
            } else {
                const books = [];
                for (let id of u.recent) {
                    const b = await api.getBookById(id);
                    if (b) books.push(b);
                }
                grid.innerHTML = books.map(b => components.renderBookCard(b, u.wishlist)).join('');
            }
        }
    }
};

// ==========================================
// Admin Dashboard Controller
// ==========================================
const adminDashboard = {
    init: async () => {
        adminDashboard.showTab('manage-books');

        // Bind Add Book form
        const addFrm = document.getElementById('addBookForm');
        // Prevent multiple bindings
        const newFrm = addFrm.cloneNode(true);
        addFrm.parentNode.replaceChild(newFrm, addFrm);
        newFrm.addEventListener('submit', adminDashboard.handleAddBook);
    },

    showTab: async (tabId, el) => {
        // Nav
        if (el) {
            document.querySelectorAll('#view-admin .dashboard-nav li').forEach(li => li.classList.remove('active'));
            el.classList.add('active');
        }

        // Content
        document.querySelectorAll('#view-admin .dash-tab').forEach(t => t.classList.add('hidden'));
        document.getElementById(`admin-tab-${tabId}`).classList.remove('hidden');

        // Load specific tabular data
        if (tabId === 'manage-books') {
            const table = document.querySelector('#adminBooksTable tbody');
            const books = await api.getBooks();
            table.innerHTML = books.map(components.renderAdminTableRow).join('');
        } else if (tabId === 'stats') {
            const books = await api.getBooks();
            const users = await api.getAllUsers();
            document.getElementById('statTotalBooks').textContent = books.length;
            document.getElementById('statTotalUsers').textContent = users.length;
        }
    },

    deleteBook: async (id) => {
        if (confirm('Are you sure you want to delete this book?')) {
            await api.deleteBook(id);
            uiUtils.showToast('Book deleted');
            adminDashboard.showTab('manage-books'); // reload
        }
    },

    handleAddBook: async (e) => {
        e.preventDefault();
        const bookData = {
            title: document.getElementById('addBookTitle').value,
            author: document.getElementById('addBookAuthor').value,
            category: document.getElementById('addBookCategory').value,
            cover: document.getElementById('addBookCover').value,
            desc: document.getElementById('addBookDesc').value,
            url: document.getElementById('addBookUrl').value
        };

        try {
            await api.addBook(bookData);
            uiUtils.showToast('Book Added Successfully');
            e.target.reset();
            // Swtich back to manage tab
            document.querySelector('#view-admin .dashboard-nav li:first-child').click();
        } catch (err) {
            uiUtils.showToast('Error adding book', 'error');
        }
    }
};


// Boot App
document.addEventListener('DOMContentLoaded', app.init);
