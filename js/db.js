/**
 * db.js
 * Simulated Backend Database using LocalStorage.
 * Handles Users, Books, Categories, and Reviews.
 */

const DB_KEY = 'pakLibraryDB';

const defaultDB = {
    users: [
        { id: 1, name: 'Admin User', email: 'admin@paklibrary.com', password: 'admin123', role: 'admin', wishlist: [], recent: [] },
        { id: 2, name: 'Test User', email: 'user@test.com', password: 'user123', role: 'user', wishlist: [1, 3], recent: [2, 1] }
    ],
    categories: [
        { id: 'islamic', name: 'Islamic', icon: 'fa-solid fa-mosque' },
        { id: 'urdu-novels', name: 'Urdu Novels', icon: 'fa-solid fa-book-open' },
        { id: 'english-lit', name: 'English Literature', icon: 'fa-solid fa-feather-pointed' },
        { id: 'academic', name: 'Academic', icon: 'fa-solid fa-graduation-cap' },
        { id: 'kids', name: 'Kids Books', icon: 'fa-solid fa-child' }
    ],
    books: [
        {
            id: 1,
            title: "Seerat-un-Nabi",
            author: "Shibli Nomani",
            category: "Islamic",
            desc: "A comprehensive biography of the Prophet Muhammad (PBUH).",
            cover: "images/seerat-un-nabi.png",
            url: "#",
            views: 1250,
            featured: true
        },
        {
            id: 2,
            title: "Peer-e-Kamil",
            author: "Umera Ahmed",
            category: "Urdu Novels",
            desc: "A spiritual and romantic journey of two individuals striving for perfection.",
            cover: "images/peer-e-kamil.png",
            url: "#",
            views: 3400,
            featured: true
        },
        {
            id: 3,
            title: "The Great Gatsby",
            author: "F. Scott Fitzgerald",
            category: "English Literature",
            desc: "A story of the fabulously wealthy Jay Gatsby and his love for the beautiful Daisy Buchanan.",
            cover: "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80&w=600",
            url: "#",
            views: 890,
            featured: false
        },
        {
            id: 4,
            title: "Data Structures and Algorithms",
            author: "Dr. A. B. Smith",
            category: "Academic",
            desc: "Fundamental concepts of data structures and algorithms in modern software engineering.",
            cover: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&q=80&w=600",
            url: "#",
            views: 560,
            featured: false
        },
        {
            id: 5,
            title: "Alice in Wonderland",
            author: "Lewis Carroll",
            category: "Kids Books",
            desc: "A young girl named Alice falls through a rabbit hole into a fantasy world.",
            cover: "images/alice-in-wonderland.png",
            url: "#",
            views: 1120,
            featured: true
        },
        {
            id: 6,
            title: "Roshni Ka Minar",
            author: "Mustansar Hussain Tarar",
            category: "Urdu Novels",
            desc: "A gripping tale of exploration and self-discovery in the northern areas.",
            cover: "images/roshni-ka-minar.png",
            url: "#",
            views: 2100,
            featured: true
        }
    ],
    reviews: [
        { id: 1, bookId: 1, userId: 2, rating: 5, text: "An absolute masterpiece. Highly recommended for everyone." },
        { id: 2, bookId: 2, userId: 2, rating: 4, text: "Beautiful story, very inspiring characters." }
    ]
};

// Initialize DB
function initDB() {
    // Resetting DB so latest image covers load into LocalStorage
    localStorage.removeItem(DB_KEY);
    if (!localStorage.getItem(DB_KEY)) {
        localStorage.setItem(DB_KEY, JSON.stringify(defaultDB));
    }
}

// Helper to get full dataset
function getDB() {
    return JSON.parse(localStorage.getItem(DB_KEY));
}

// Helper to save full dataset
function saveDB(data) {
    localStorage.setItem(DB_KEY, JSON.stringify(data));
}

/** 
 * API Mock 
 * We use simple synchronous functions, but return Promises to mock real fetch calls
 */
const api = {
    // ---- Books ----
    getBooks: async () => {
        return getDB().books;
    },

    getBookById: async (id) => {
        const books = getDB().books;
        return books.find(b => b.id == id);
    },

    getFeaturedBooks: async () => {
        const books = getDB().books;
        return books.filter(b => b.featured).slice(0, 4);
    },

    searchBooks: async (query, category) => {
        const books = getDB().books;
        query = query.toLowerCase();
        return books.filter(b => {
            const matchesQuery = b.title.toLowerCase().includes(query) || b.author.toLowerCase().includes(query);
            const matchesCat = category === 'all' || !category ? true : b.category === category;
            return matchesQuery && matchesCat;
        });
    },

    addBook: async (bookData) => {
        const db = getDB();
        const newBook = {
            id: Date.now(), // Generate mock ID
            ...bookData,
            views: 0,
            featured: false
        };
        db.books.push(newBook);
        saveDB(db);
        return newBook;
    },

    deleteBook: async (id) => {
        const db = getDB();
        db.books = db.books.filter(b => b.id != id);
        saveDB(db);
        return true;
    },

    // ---- Users & Auth ----
    login: async (email, password) => {
        const db = getDB();
        const user = db.users.find(u => u.email === email && u.password === password);
        if (user) {
            // Remove password from returned user object
            const { password, ...safeUser } = user;
            return safeUser;
        }
        throw new Error("Invalid credentials");
    },

    signup: async (name, email, password) => {
        const db = getDB();
        if (db.users.find(u => u.email === email)) {
            throw new Error("Email already exists");
        }
        const newUser = {
            id: Date.now(),
            name,
            email,
            password,
            role: 'user',
            wishlist: [],
            recent: []
        };
        db.users.push(newUser);
        saveDB(db);
        const { password: _, ...safeUser } = newUser;
        return safeUser;
    },

    getAllUsers: async () => {
        const db = getDB();
        return db.users.map(({ password, ...u }) => u);
    },

    // ---- Interactions ----
    toggleWishlist: async (userId, bookId) => {
        const db = getDB();
        const user = db.users.find(u => u.id === userId);
        if (!user) return false;

        const idx = user.wishlist.indexOf(bookId);
        if (idx === -1) {
            user.wishlist.push(bookId);
        } else {
            user.wishlist.splice(idx, 1);
        }
        saveDB(db);
        return user.wishlist;
    },

    addRecentView: async (userId, bookId) => {
        const db = getDB();
        const user = db.users.find(u => u.id === userId);
        if (!user) return;

        // Remove if exists, then add to front
        user.recent = user.recent.filter(id => id !== bookId);
        user.recent.unshift(bookId);
        // Keep only top 10
        if (user.recent.length > 10) user.recent.pop();

        saveDB(db);
        return user.recent;
    },

    // ---- Categories ----
    getCategories: async () => {
        return getDB().categories;
    },

    // ---- Reviews ----
    getReviewsForBook: async (bookId) => {
        const db = getDB();
        const reviews = db.reviews.filter(r => r.bookId == bookId);
        // Attach user info
        return reviews.map(r => {
            const u = db.users.find(u => u.id == r.userId);
            return { ...r, userName: u ? u.name : 'Unknown User' };
        });
    },

    addReview: async (bookId, userId, rating, text) => {
        const db = getDB();
        const newReview = {
            id: Date.now(),
            bookId,
            userId,
            rating,
            text
        };
        db.reviews.push(newReview);
        saveDB(db);
        return newReview;
    }
};

// Run on script load
initDB();
