// Data Storage
let foodItems = JSON.parse(localStorage.getItem('foodItems')) || [];
let currentFilter = 'all';

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    loadFoodItems();
    updateStats();
    checkExpiryAlerts();
});

// Initialize App
function initializeApp() {
    // Set today's date as min for expiry date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('expiryDate').setAttribute('min', today);
    document.getElementById('editExpiryDate').setAttribute('min', today);
    
    // Set today as max for purchase date
    document.getElementById('purchaseDate').setAttribute('max', today);
    
    // Set today as default for purchase date
    document.getElementById('purchaseDate').value = today;
    
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const view = this.dataset.view;
            showView(view);
        });
    });
    
    // Filter tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            currentFilter = this.dataset.filter;
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            renderFoodItems();
        });
    });
    
    // Search
    document.getElementById('searchInput').addEventListener('input', function() {
        renderFoodItems();
    });
    
    // Add form
    document.getElementById('addFoodForm').addEventListener('submit', handleAddFood);
    
    // Edit form
    document.getElementById('editFoodForm').addEventListener('submit', handleEditFood);
}

// Show View
function showView(viewName) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(`${viewName}-view`).classList.add('active');
    
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-view="${viewName}"]`).classList.add('active');
    
    if (viewName === 'alerts') {
        updateAlertsView();
    }
}

// Handle Add Food
function handleAddFood(e) {
    e.preventDefault();
    
    const food = {
        id: Date.now(),
        name: document.getElementById('foodName').value,
        category: document.getElementById('category').value,
        expiryDate: document.getElementById('expiryDate').value,
        purchaseDate: document.getElementById('purchaseDate').value || new Date().toISOString().split('T')[0],
        quantity: document.getElementById('quantity').value,
        location: document.getElementById('location').value,
        notes: document.getElementById('notes').value,
        createdAt: new Date().toISOString()
    };
    
    foodItems.push(food);
    saveData();
    
    // Reset form
    document.getElementById('addFoodForm').reset();
    document.getElementById('purchaseDate').value = new Date().toISOString().split('T')[0];
    
    showToast('✅ Food item added successfully!', 'success');
    showView('dashboard');
    loadFoodItems();
    updateStats();
}

// Load Food Items
function loadFoodItems() {
    renderFoodItems();
    updateStats();
}

// Render Food Items
function renderFoodItems() {
    const grid = document.getElementById('foodGrid');
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    
    let filtered = foodItems.filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchTerm) ||
                            item.category.toLowerCase().includes(searchTerm);
        const status = getStatus(item.expiryDate);
        
        if (currentFilter === 'all') return matchesSearch;
        return matchesSearch && status.class === currentFilter;
    });
    
    // Sort by expiry date
    filtered.sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
    
    if (filtered.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <svg width="120" height="120" fill="none" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="50" fill="#f0f0f0"/>
                    <path d="M60 35v50M35 60h50" stroke="#ccc" stroke-width="4" stroke-linecap="round"/>
                </svg>
                <h3>${searchTerm ? 'No items found' : 'No food items yet'}</h3>
                <p>${searchTerm ? 'Try adjusting your search' : 'Start tracking your food by adding your first item'}</p>
                ${!searchTerm ? '<button class="btn-primary" onclick="showView(\'add\')"><svg width="20" height="20" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>Add First Item</button>' : ''}
            </div>
        `;
        return;
    }
    
    grid.innerHTML = filtered.map(item => createFoodCard(item)).join('');
}

// Create Food Card
function createFoodCard(item) {
    const status = getStatus(item.expiryDate);
    const daysLeft = getDaysLeft(item.expiryDate);
    
    return `
        <div class="food-card ${status.class}">
            <div class="food-header">
                <div class="food-title">
                    <h3>${escapeHtml(item.name)}</h3>
                    ${item.category ? `<p class="food-category">${escapeHtml(item.category)}</p>` : ''}
                </div>
                <span class="status-badge ${status.class}">${status.text}</span>
            </div>
            
            <div class="food-details">
                ${item.quantity ? `
                    <div class="detail-row">
                        <svg width="20" height="20" fill="currentColor"><path d="M3 3h18v2H3zm0 16h18v2H3zm0-8h18v2H3z"/></svg>
                        <span><strong>Quantity:</strong> ${escapeHtml(item.quantity)}</span>
                    </div>
                ` : ''}
                
                <div class="detail-row">
                    <svg width="20" height="20" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
                    <span><strong>Location:</strong> ${escapeHtml(item.location)}</span>
                </div>
                
                <div class="detail-row">
                    <svg width="20" height="20" fill="currentColor"><path d="M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z"/></svg>
                    <span><strong>Expires:</strong> ${formatDate(item.expiryDate)}</span>
                </div>
                
                <div class="days-left ${status.class}">
                    ${daysLeft < 0 ? 
                        `Expired ${Math.abs(daysLeft)} day${Math.abs(daysLeft) !== 1 ? 's' : ''} ago` :
                        daysLeft === 0 ?
                        'Expires today!' :
                        `${daysLeft} day${daysLeft !== 1 ? 's' : ''} remaining`
                    }
                </div>
                
                ${item.notes ? `<div class="food-notes">📝 ${escapeHtml(item.notes)}</div>` : ''}
            </div>
            
            <div class="food-actions">
                <button class="btn-icon btn-edit" onclick="editFood(${item.id})">
                    <svg width="18" height="18" fill="currentColor"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
                    Edit
                </button>
                <button class="btn-icon btn-delete" onclick="deleteFood(${item.id})">
                    <svg width="18" height="18" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
                    Delete
                </button>
            </div>
        </div>
    `;
}

// Get Status
function getStatus(expiryDate) {
    const days = getDaysLeft(expiryDate);
    
    if (days < 0) {
        return { class: 'expired', text: 'Expired', color: '#ef4444' };
    } else if (days === 0) {
        return { class: 'warning', text: 'Expires Today', color: '#f59e0b' };
    } else if (days <= 3) {
        return { class: 'warning', text: 'Expiring Soon', color: '#f59e0b' };
    } else if (days <= 7) {
        return { class: 'fresh', text: 'Use Soon', color: '#10b981' };
    }
    return { class: 'fresh', text: 'Fresh', color: '#10b981' };
}

// Get Days Left
function getDaysLeft(expiryDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(expiryDate);
    expiry.setHours(0, 0, 0, 0);
    return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
}

// Update Stats
function updateStats() {
    const stats = {
        total: foodItems.length,
        fresh: 0,
        warning: 0,
        expired: 0
    };
    
    foodItems.forEach(item => {
        const status = getStatus(item.expiryDate);
        if (status.class === 'expired') stats.expired++;
        else if (status.class === 'warning') stats.warning++;
        else stats.fresh++;
    });
    
    document.getElementById('totalItems').textContent = stats.total;
    document.getElementById('freshItems').textContent = stats.fresh;
    document.getElementById('warningItems').textContent = stats.warning;
    document.getElementById('expiredItems').textContent = stats.expired;
}

// Edit Food
function editFood(id) {
    const item = foodItems.find(f => f.id === id);
    if (!item) return;
    
    document.getElementById('editIndex').value = id;
    document.getElementById('editFoodName').value = item.name;
    document.getElementById('editCategory').value = item.category;
    document.getElementById('editExpiryDate').value = item.expiryDate;
    document.getElementById('editQuantity').value = item.quantity;
    document.getElementById('editLocation').value = item.location;
    document.getElementById('editNotes').value = item.notes;
    
    document.getElementById('editModal').classList.add('active');
}

// Handle Edit Food
function handleEditFood(e) {
    e.preventDefault();
    
    const id = parseInt(document.getElementById('editIndex').value);
    const index = foodItems.findIndex(f => f.id === id);
    
    if (index !== -1) {
        foodItems[index] = {
            ...foodItems[index],
            name: document.getElementById('editFoodName').value,
            category: document.getElementById('editCategory').value,
            expiryDate: document.getElementById('editExpiryDate').value,
            quantity: document.getElementById('editQuantity').value,
            location: document.getElementById('editLocation').value,
            notes: document.getElementById('editNotes').value,
            updatedAt: new Date().toISOString()
        };
        
        saveData();
        closeEditModal();
        loadFoodItems();
        showToast('✅ Food item updated successfully!', 'success');
    }
}

// Close Edit Modal
function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
}

// Delete Food
function deleteFood(id) {
    if (!confirm('Are you sure you want to delete this item?')) return;
    
    foodItems = foodItems.filter(f => f.id !== id);
    saveData();
    loadFoodItems();
    updateAlertsView();
    showToast('✅ Food item deleted successfully!', 'success');
}

// Update Alerts View
function updateAlertsView() {
    const expired = foodItems.filter(item => getDaysLeft(item.expiryDate) < 0);
    const expiring = foodItems.filter(item => {
        const days = getDaysLeft(item.expiryDate);
        return days >= 0 && days <= 3;
    });
    const fresh = foodItems.filter(item => getDaysLeft(item.expiryDate) > 3);
    
    document.getElementById('expiredCount').textContent = expired.length;
    document.getElementById('expiringCount').textContent = expiring.length;
    document.getElementById('freshCount').textContent = fresh.length;
    
    renderAlertList('expiredList', expired, 'expired');
    renderAlertList('expiringList', expiring, 'warning');
    renderAlertList('freshList', fresh, 'success');
}

// Render Alert List
function renderAlertList(elementId, items, className) {
    const element = document.getElementById(elementId);
    
    if (items.length === 0) {
        element.innerHTML = '<div class="alert-empty"><p>No items in this category</p></div>';
        return;
    }
    
    element.innerHTML = items.map(item => {
        const days = getDaysLeft(item.expiryDate);
        return `
            <div class="alert-item ${className}">
                <h4>${escapeHtml(item.name)}</h4>
                <p>
                    <svg width="16" height="16" fill="currentColor"><path d="M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z"/></svg>
                    ${formatDate(item.expiryDate)}
                </p>
                <p>
                    <svg width="16" height="16" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
                    ${escapeHtml(item.location)}
                </p>
            </div>
        `;
    }).join('');
}

// Check Expiry Alerts
function checkExpiryAlerts() {
    const expiring = foodItems.filter(item => {
        const days = getDaysLeft(item.expiryDate);
        return days >= 0 && days <= 3;
    });
    
    const expired = foodItems.filter(item => getDaysLeft(item.expiryDate) < 0);
    
    if (expired.length > 0 || expiring.length > 0) {
        let message = '';
        if (expired.length > 0) {
            message += `⚠️ ${expired.length} item${expired.length !== 1 ? 's' : ''} expired! `;
        }
        if (expiring.length > 0) {
            message += `📅 ${expiring.length} item${expiring.length !== 1 ? 's' : ''} expiring soon!`;
        }
        
        setTimeout(() => showToast(message, 'warning'), 1000);
    }
}

// Show Toast
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

// Save Data
function saveData() {
    localStorage.setItem('foodItems', JSON.stringify(foodItems));
}

// Format Date
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

// Escape HTML
function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}