// ============================================
// Billing Page - JavaScript
// Handles the billing workflow:
// - Loading products for selection
// - Adding items to cart
// - Quantity management
// - Total calculation
// - Generating and displaying invoice
// - Saving bill to database
// ============================================

const API_URL = 'http://localhost:3000/api';

// ============================================
// Cart State
// Stores the current bill items in memory
// ============================================
let cart = [];

// ============================================
// DOM Element References
// ============================================
const productList = document.getElementById('productList');
const noProducts = document.getElementById('noProducts');
const cartTableBody = document.getElementById('cartTableBody');
const cartTableWrapper = document.getElementById('cartTableWrapper');
const emptyCart = document.getElementById('emptyCart');
const cartSummary = document.getElementById('cartSummary');
const cartActions = document.getElementById('cartActions');
const subtotalAmount = document.getElementById('subtotalAmount');
const grandTotal = document.getElementById('grandTotal');
const itemCount = document.getElementById('itemCount');
const clearCartBtn = document.getElementById('clearCartBtn');
const generateBillBtn = document.getElementById('generateBillBtn');
const productSearchInput = document.getElementById('productSearch');
const customerNameInput = document.getElementById('customerName');
const invoiceModal = document.getElementById('invoiceModal');
const invoiceContent = document.getElementById('invoiceContent');

// All products loaded from DB
let allProducts = [];

// ============================================
// Toast Notification System
// ============================================
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = { success: '✅', error: '❌', warning: '⚠️' };

    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || '✅'}</span>
        <span class="toast-message">${message}</span>
        <button class="toast-close" type="button">&times;</button>
    `;

    container.appendChild(toast);

    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    });

    setTimeout(() => {
        if (toast.parentNode) {
            toast.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }
    }, 4000);
}

// ============================================
// Load Products for Selection
// Fetches products from the API and displays
// them in the product selection list
// ============================================
async function loadProducts() {
    try {
        const response = await fetch(`${API_URL}/products`);
        allProducts = await response.json();

        if (allProducts.length === 0) {
            productList.style.display = 'none';
            noProducts.style.display = 'block';
            return;
        }

        noProducts.style.display = 'none';
        productList.style.display = 'block';
        renderProductList(allProducts);
    } catch (error) {
        console.error('Error loading products:', error);
        showToast('Failed to load products. Is the server running?', 'error');
    }
}

// ============================================
// Render Product Selection List
// Creates clickable product items for billing
// ============================================
function renderProductList(products) {
    productList.innerHTML = products.map(product => {
        const isOutOfStock = product.stock <= 0;
        return `
            <div class="product-select-item ${isOutOfStock ? 'out-of-stock-item' : ''}" 
                 style="${isOutOfStock ? 'opacity: 0.5;' : ''}">
                <div class="product-info">
                    <span class="product-name">${escapeHTML(product.name)}</span>
                    <span class="product-price">₹${parseFloat(product.price).toFixed(2)}</span>
                    <span class="product-stock-info">Stock: ${product.stock}</span>
                </div>
                <button class="add-btn" 
                        onclick="addToCart(${product.id})" 
                        ${isOutOfStock ? 'disabled style="opacity: 0.3; cursor: not-allowed;"' : ''}
                        title="${isOutOfStock ? 'Out of stock' : 'Add to bill'}"
                        type="button">+</button>
            </div>
        `;
    }).join('');
}

// ============================================
// Product Search Filter
// Filters the product list based on search input
// ============================================
productSearchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();

    if (!query) {
        renderProductList(allProducts);
        return;
    }

    const filtered = allProducts.filter(p =>
        p.name.toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
        productList.innerHTML = `
            <div class="empty-state" style="padding: 2rem;">
                <p>No products match "${escapeHTML(query)}"</p>
            </div>
        `;
    } else {
        renderProductList(filtered);
    }
});

// ============================================
// Add Product to Cart
// Adds a product or increases quantity if
// already in the cart. Validates stock.
// ============================================
function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    // Check if product already in cart
    const existingItem = cart.find(item => item.product_id === productId);

    if (existingItem) {
        // Check stock before increasing quantity
        if (existingItem.quantity >= product.stock) {
            showToast(`Maximum stock reached for ${product.name} (${product.stock} available)`, 'warning');
            return;
        }
        existingItem.quantity += 1;
        existingItem.subtotal = existingItem.quantity * existingItem.price;
    } else {
        // Check stock
        if (product.stock <= 0) {
            showToast(`${product.name} is out of stock`, 'error');
            return;
        }

        cart.push({
            product_id: product.id,
            product_name: product.name,
            price: parseFloat(product.price),
            quantity: 1,
            subtotal: parseFloat(product.price)
        });
    }

    renderCart();
    showToast(`Added ${product.name} to bill`, 'success');
}

// ============================================
// Render Cart Table
// Updates the cart display with current items,
// quantities, subtotals, and grand total.
// ============================================
function renderCart() {
    if (cart.length === 0) {
        cartTableWrapper.style.display = 'none';
        cartSummary.style.display = 'none';
        cartActions.style.display = 'none';
        emptyCart.style.display = 'block';
        itemCount.textContent = '0 items';
        return;
    }

    emptyCart.style.display = 'none';
    cartTableWrapper.style.display = 'block';
    cartSummary.style.display = 'block';
    cartActions.style.display = 'flex';

    // Update item count
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    itemCount.textContent = `${totalItems} item${totalItems !== 1 ? 's' : ''}`;

    // Render cart items
    cartTableBody.innerHTML = cart.map((item, index) => `
        <tr>
            <td style="font-weight: 500; color: var(--gray-100);">${escapeHTML(item.product_name)}</td>
            <td class="price">₹${item.price.toFixed(2)}</td>
            <td>
                <div class="cart-item-qty">
                    <input type="number" 
                           value="${item.quantity}" 
                           min="1" 
                           max="${getMaxStock(item.product_id)}"
                           onchange="updateQuantity(${index}, this.value)"
                           id="qty-${index}">
                </div>
            </td>
            <td class="price">₹${item.subtotal.toFixed(2)}</td>
            <td>
                <button class="cart-item-remove" onclick="removeFromCart(${index})" title="Remove" type="button">✕</button>
            </td>
        </tr>
    `).join('');

    // Calculate and display totals
    const total = cart.reduce((sum, item) => sum + item.subtotal, 0);
    subtotalAmount.textContent = `₹${total.toFixed(2)}`;
    grandTotal.textContent = `₹${total.toFixed(2)}`;
}

// ============================================
// Get Maximum Stock for a Product
// Returns available stock for validation
// ============================================
function getMaxStock(productId) {
    const product = allProducts.find(p => p.id === productId);
    return product ? product.stock : 0;
}

// ============================================
// Update Item Quantity
// Validates and updates quantity in cart
// ============================================
function updateQuantity(index, newQty) {
    const quantity = parseInt(newQty);
    const item = cart[index];

    if (!item) return;

    // Prevent negative or zero quantities
    if (isNaN(quantity) || quantity <= 0) {
        showToast('Quantity must be at least 1', 'warning');
        document.getElementById(`qty-${index}`).value = item.quantity;
        return;
    }

    // Check stock availability
    const maxStock = getMaxStock(item.product_id);
    if (quantity > maxStock) {
        showToast(`Only ${maxStock} units available for ${item.product_name}`, 'warning');
        document.getElementById(`qty-${index}`).value = item.quantity;
        return;
    }

    item.quantity = quantity;
    item.subtotal = item.price * quantity;
    renderCart();
}

// ============================================
// Remove Item from Cart
// ============================================
function removeFromCart(index) {
    const removedItem = cart[index];
    cart.splice(index, 1);
    renderCart();
    showToast(`Removed ${removedItem.product_name}`, 'success');
}

// ============================================
// Clear Cart
// Removes all items from the cart
// ============================================
clearCartBtn.addEventListener('click', () => {
    if (cart.length === 0) return;
    if (confirm('Clear all items from the bill?')) {
        cart = [];
        renderCart();
        showToast('Cart cleared', 'success');
    }
});

// ============================================
// Generate Bill
// Sends cart data to the API to create a bill,
// then displays the invoice.
// ============================================
generateBillBtn.addEventListener('click', async () => {
    if (cart.length === 0) {
        showToast('Add some items to the bill first', 'warning');
        return;
    }

    const customerName = customerNameInput.value.trim() || 'Walk-in Customer';

    try {
        const response = await fetch(`${API_URL}/bills`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customer_name: customerName,
                items: cart
            })
        });

        const result = await response.json();

        if (response.ok) {
            showToast('Bill generated successfully!', 'success');

            // Display the invoice
            renderInvoice(result.bill_id, customerName, cart, result.total_amount);

            // Clear the cart after successful billing
            cart = [];
            customerNameInput.value = '';
            renderCart();

            // Reload products to reflect updated stock
            loadProducts();
        } else {
            showToast(result.error || 'Failed to generate bill', 'error');
        }
    } catch (error) {
        console.error('Error generating bill:', error);
        showToast('Failed to generate bill. Check server connection.', 'error');
    }
});

// ============================================
// Render Invoice
// Creates a formatted, printable invoice view
// ============================================
function renderInvoice(billId, customerName, items, totalAmount) {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    const timeStr = now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit'
    });

    const itemsHTML = items.map((item, i) => `
        <tr>
            <td style="text-align: center;">${i + 1}</td>
            <td>${escapeHTML(item.product_name)}</td>
            <td style="text-align: center;">${item.quantity}</td>
            <td style="text-align: right;">₹${item.price.toFixed(2)}</td>
            <td style="text-align: right; font-weight: 600;">₹${item.subtotal.toFixed(2)}</td>
        </tr>
    `).join('');

    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

    invoiceContent.innerHTML = `
        <div class="invoice-container">
            <div class="invoice-header">
                <h1>🧾 PROLYNC STORE</h1>
                <p>Retail Shop Billing System</p>
            </div>
            <div class="invoice-meta">
                <div class="invoice-meta-item">
                    <span class="label">Bill No.</span>
                    <span class="value">#INV-${String(billId).padStart(5, '0')}</span>
                </div>
                <div class="invoice-meta-item">
                    <span class="label">Date</span>
                    <span class="value">${dateStr}</span>
                </div>
                <div class="invoice-meta-item">
                    <span class="label">Time</span>
                    <span class="value">${timeStr}</span>
                </div>
                <div class="invoice-meta-item">
                    <span class="label">Customer</span>
                    <span class="value">${escapeHTML(customerName)}</span>
                </div>
            </div>
            <div class="invoice-body">
                <table class="invoice-table">
                    <thead>
                        <tr>
                            <th style="text-align: center; width: 50px;">#</th>
                            <th>Product</th>
                            <th style="text-align: center;">Qty</th>
                            <th style="text-align: right;">Price</th>
                            <th style="text-align: right;">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHTML}
                    </tbody>
                </table>
            </div>
            <div class="invoice-total-section">
                <div class="invoice-totals">
                    <div class="row">
                        <span>Total Items:</span>
                        <span>${totalItems}</span>
                    </div>
                    <div class="row">
                        <span>Subtotal:</span>
                        <span>₹${totalAmount.toFixed(2)}</span>
                    </div>
                    <div class="row grand-total">
                        <span>Grand Total:</span>
                        <span>₹${totalAmount.toFixed(2)}</span>
                    </div>
                </div>
            </div>
            <div class="invoice-footer">
                <p><strong>Thank you for your purchase!</strong></p>
                <p>Visit again • Exchange within 7 days with receipt</p>
            </div>
        </div>
    `;

    // Show the invoice modal
    invoiceModal.classList.add('active');
}

// ============================================
// Invoice Modal Controls
// ============================================
document.getElementById('invoiceCloseBtn').addEventListener('click', () => {
    invoiceModal.classList.remove('active');
});
document.getElementById('invoiceCloseBtn2').addEventListener('click', () => {
    invoiceModal.classList.remove('active');
});
document.getElementById('printInvoiceBtn').addEventListener('click', () => {
    window.print();
});

// Close modal on overlay click
invoiceModal.addEventListener('click', (e) => {
    if (e.target === invoiceModal) {
        invoiceModal.classList.remove('active');
    }
});

// ============================================
// Utility: Escape HTML
// ============================================
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ============================================
// Keyboard Shortcuts
// ============================================
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && invoiceModal.classList.contains('active')) {
        invoiceModal.classList.remove('active');
    }
});

// ============================================
// Initialize Page
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    renderCart();
});
