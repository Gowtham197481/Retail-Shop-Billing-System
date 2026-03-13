// ============================================
// Products Page - JavaScript
// Handles CRUD operations for products:
// - Fetching and displaying products
// - Adding new products
// - Editing existing products
// - Deleting products
// - Updating stats dashboard
// ============================================

const API_URL = 'http://localhost:3000/api';

// ============================================
// DOM Element References
// ============================================
const productsTableBody = document.getElementById('productsTableBody');
const emptyState = document.getElementById('emptyState');
const addProductBtn = document.getElementById('addProductBtn');
const productModal = document.getElementById('productModal');
const modalTitle = document.getElementById('modalTitle');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const modalCancelBtn = document.getElementById('modalCancelBtn');
const saveProductBtn = document.getElementById('saveProductBtn');
const productForm = document.getElementById('productForm');
const productIdField = document.getElementById('productId');
const productNameField = document.getElementById('productName');
const productPriceField = document.getElementById('productPrice');
const productStockField = document.getElementById('productStock');

// Stats elements
const totalProductsEl = document.getElementById('totalProducts');
const inStockCountEl = document.getElementById('inStockCount');
const lowStockCountEl = document.getElementById('lowStockCount');
const outOfStockCountEl = document.getElementById('outOfStockCount');

// ============================================
// Toast Notification System
// Shows temporary success/error messages
// ============================================
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️'
    };

    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || '✅'}</span>
        <span class="toast-message">${message}</span>
        <button class="toast-close" type="button">&times;</button>
    `;

    container.appendChild(toast);

    // Close button handler
    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    });

    // Auto-remove after 4 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }
    }, 4000);
}

// ============================================
// Fetch and Display All Products
// ============================================
async function loadProducts() {
    try {
        const response = await fetch(`${API_URL}/products`);
        const products = await response.json();

        if (products.length === 0) {
            // Show empty state
            productsTableBody.innerHTML = '';
            emptyState.style.display = 'block';
            updateStats([]);
            return;
        }

        emptyState.style.display = 'none';
        renderProductsTable(products);
        updateStats(products);
    } catch (error) {
        console.error('Error loading products:', error);
        showToast('Failed to load products. Is the server running?', 'error');
    }
}

// ============================================
// Render Products Table
// Builds the HTML table rows from product data
// ============================================
function renderProductsTable(products) {
    productsTableBody.innerHTML = products.map(product => {
        // Determine stock status
        let stockBadge = '';
        if (product.stock === 0) {
            stockBadge = '<span class="stock-badge out-of-stock">🚫 Out of Stock</span>';
        } else if (product.stock <= 10) {
            stockBadge = '<span class="stock-badge low-stock">⚠️ Low Stock</span>';
        } else {
            stockBadge = '<span class="stock-badge in-stock">✅ In Stock</span>';
        }

        return `
            <tr>
                <td style="color: var(--gray-500); font-family: 'JetBrains Mono', monospace; font-size: 0.8rem;">#${product.id}</td>
                <td style="font-weight: 500; color: var(--gray-100);">${escapeHTML(product.name)}</td>
                <td class="price">₹${parseFloat(product.price).toFixed(2)}</td>
                <td style="font-family: 'JetBrains Mono', monospace;">${product.stock}</td>
                <td>${stockBadge}</td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn" onclick="editProduct(${product.id})" title="Edit" type="button">✏️</button>
                        <button class="action-btn danger" onclick="deleteProduct(${product.id}, '${escapeHTML(product.name)}')" title="Delete" type="button">🗑️</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// ============================================
// Update Stats Dashboard
// Calculates and displays inventory statistics
// ============================================
function updateStats(products) {
    const total = products.length;
    const inStock = products.filter(p => p.stock > 10).length;
    const lowStock = products.filter(p => p.stock > 0 && p.stock <= 10).length;
    const outOfStock = products.filter(p => p.stock === 0).length;

    // Animate the number changes
    animateNumber(totalProductsEl, total);
    animateNumber(inStockCountEl, inStock);
    animateNumber(lowStockCountEl, lowStock);
    animateNumber(outOfStockCountEl, outOfStock);
}

// ============================================
// Animate Number Change
// Provides a smooth counting animation
// ============================================
function animateNumber(element, target) {
    const current = parseInt(element.textContent) || 0;
    const increment = target > current ? 1 : -1;
    const duration = 300;
    const steps = Math.abs(target - current);

    if (steps === 0) return;

    const stepDuration = duration / steps;
    let count = current;

    const timer = setInterval(() => {
        count += increment;
        element.textContent = count;
        if (count === target) {
            clearInterval(timer);
        }
    }, stepDuration);
}

// ============================================
// Modal Controls
// Open, close, and reset the product form
// ============================================
function openModal(editing = false) {
    modalTitle.textContent = editing ? 'Edit Product' : 'Add New Product';
    saveProductBtn.textContent = editing ? 'Update Product' : 'Save Product';
    productModal.classList.add('active');
    if (!editing) {
        productNameField.focus();
    }
}

function closeModal() {
    productModal.classList.remove('active');
    resetForm();
}

function resetForm() {
    productIdField.value = '';
    productNameField.value = '';
    productPriceField.value = '';
    productStockField.value = '';
}

// ============================================
// Add Product Handler
// Opens the modal in "Add" mode
// ============================================
addProductBtn.addEventListener('click', () => {
    openModal(false);
});

// Close modal handlers
modalCloseBtn.addEventListener('click', closeModal);
modalCancelBtn.addEventListener('click', closeModal);

// Close modal on overlay click
productModal.addEventListener('click', (e) => {
    if (e.target === productModal) closeModal();
});

// ============================================
// Save Product (Add or Update)
// Sends product data to the API
// ============================================
saveProductBtn.addEventListener('click', async () => {
    const name = productNameField.value.trim();
    const price = parseFloat(productPriceField.value);
    const stock = parseInt(productStockField.value);
    const id = productIdField.value;

    // Client-side validation
    if (!name) {
        showToast('Please enter a product name', 'warning');
        productNameField.focus();
        return;
    }
    if (isNaN(price) || price < 0) {
        showToast('Please enter a valid price', 'warning');
        productPriceField.focus();
        return;
    }
    if (isNaN(stock) || stock < 0) {
        showToast('Please enter a valid stock quantity', 'warning');
        productStockField.focus();
        return;
    }

    const productData = { name, price, stock };

    try {
        let response;
        if (id) {
            // Update existing product
            response = await fetch(`${API_URL}/products/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(productData)
            });
        } else {
            // Add new product
            response = await fetch(`${API_URL}/products`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(productData)
            });
        }

        const result = await response.json();

        if (response.ok) {
            showToast(result.message, 'success');
            closeModal();
            loadProducts(); // Refresh the product list
        } else {
            showToast(result.error || 'Operation failed', 'error');
        }
    } catch (error) {
        console.error('Error saving product:', error);
        showToast('Failed to save product. Check server connection.', 'error');
    }
});

// ============================================
// Edit Product
// Fetches product data and opens edit modal
// ============================================
async function editProduct(id) {
    try {
        const response = await fetch(`${API_URL}/products/${id}`);
        const product = await response.json();

        if (response.ok) {
            productIdField.value = product.id;
            productNameField.value = product.name;
            productPriceField.value = product.price;
            productStockField.value = product.stock;
            openModal(true);
        } else {
            showToast('Product not found', 'error');
        }
    } catch (error) {
        console.error('Error fetching product:', error);
        showToast('Failed to load product details', 'error');
    }
}

// ============================================
// Delete Product
// Confirms deletion and removes from database
// ============================================
async function deleteProduct(id, name) {
    // Confirm before deletion
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/products/${id}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        if (response.ok) {
            showToast(result.message, 'success');
            loadProducts(); // Refresh list
        } else {
            showToast(result.error || 'Failed to delete product', 'error');
        }
    } catch (error) {
        console.error('Error deleting product:', error);
        showToast('Failed to delete product', 'error');
    }
}

// ============================================
// Utility: Escape HTML
// Prevents XSS attacks in displayed content
// ============================================
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ============================================
// Keyboard Shortcuts
// Enter key submits the form
// Escape key closes the modal
// ============================================
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && productModal.classList.contains('active')) {
        closeModal();
    }
});

productForm.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        saveProductBtn.click();
    }
});

// ============================================
// Initialize Page
// Load products on page load
// ============================================
document.addEventListener('DOMContentLoaded', loadProducts);
