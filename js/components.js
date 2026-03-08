/**
 * components.js
 * Renders reusable UI blocks like Book Cards and Category badges.
 */

const components = {
    /**
     * Renders a single book card HTML string
     */
    renderBookCard: (book, userWishlist = []) => {
        const isWishlisted = userWishlist.includes(book.id);
        const heartIcon = isWishlisted ? 'fa-solid' : 'fa-regular';

        return `
            <div class="book-card" data-id="${book.id}">
                <div class="book-cover">
                    <img src="${book.cover}" alt="${book.title} Cover" loading="lazy">
                    <div class="book-actions-overlay">
                        <button class="btn-icon wish-btn ${isWishlisted ? 'active' : ''}" onclick="app.toggleWishlist(${book.id}, event)" aria-label="Add to Wishlist">
                            <i class="${heartIcon} fa-heart"></i>
                        </button>
                    </div>
                </div>
                <div class="book-info">
                    <span class="category-badge">${book.category}</span>
                    <h3 class="book-title" onclick="app.viewBookDetails(${book.id})">${book.title}</h3>
                    <p class="book-author">by ${book.author}</p>
                    <div class="book-footer">
                        <button class="btn-primary btn-sm" onclick="app.viewBookDetails(${book.id})">View Details</button>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Renders category icon blocks
     */
    renderCategoryCard: (cat) => {
        return `
            <div class="category-card" onclick="app.navigate('browse', { category: '${cat.name}' })">
                <i class="${cat.icon} category-icon"></i>
                <h3>${cat.name}</h3>
            </div>
        `;
    },

    renderReviewCard: (review) => {
        const stars = Array.from({ length: 5 }, (_, i) => {
            return `<i class="${i < review.rating ? 'fa-solid' : 'fa-regular'} fa-star text-warning"></i>`;
        }).join('');

        return `
            <div class="review-card">
                <div class="review-header">
                    <div class="review-user"><i class="fa-solid fa-user-circle"></i> ${review.userName}</div>
                    <div class="review-stars">${stars}</div>
                </div>
                <p class="review-text">${review.text}</p>
            </div>
        `;
    },

    renderAdminTableRow: (book) => {
        return `
            <tr>
                <td>#${book.id}</td>
                <td><img src="${book.cover}" alt="cover" class="admin-table-cover"></td>
                <td class="fw-600">${book.title}</td>
                <td>${book.author}</td>
                <td><span class="badge badge-light">${book.category}</span></td>
                <td>
                    <button class="btn-icon text-danger" onclick="adminDashboard.deleteBook(${book.id})" title="Delete Book">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }
};

/**
 * Utility for Toast Notifications
 */
const uiUtils = {
    showToast: (message, type = 'success') => {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        const icon = type === 'success' ? 'fa-check-circle' : (type === 'error' ? 'fa-circle-exclamation' : 'fa-info-circle');

        toast.innerHTML = `
            <i class="fa-solid ${icon}"></i>
            <span>${message}</span>
        `;

        container.appendChild(toast);

        // Trigger reflow & animation
        setTimeout(() => toast.classList.add('show'), 10);

        // Remove after 3 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
}
