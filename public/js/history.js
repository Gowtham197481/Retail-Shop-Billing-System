// ============================================
// Bill History Page - JavaScript
// Handles viewing past bills:
// - Loading and displaying bill history
// - Viewing individual bill details
// - Printing past invoices
// - Deleting old bills
// - Revenue statistics
// ============================================

const API_URL = 'http://localhost:3000/api';

// ============================================
// DOM Element References
// ============================================
const billsList = document.getElementById('billsList');
const emptyState = document.getElementById('emptyState');
const billDetailModal = document.getElementById('billDetailModal');
const billDetailContent = document.getElementById('billDetailContent');

// Stats elements
const totalBillsEl = document.getElementById('totalBills');
const totalRevenueEl = document.getElementById('totalRevenue');
const todayBillsEl = document.getElementById('todayBills');
const todayRevenueEl = document.getElementById('todayRevenue');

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
// Load All Bills
// Fetches bill history from the API
// ============================================
async function loadBills() {
    try {
        const response = await fetch(`${API_URL}/bills`);
        const bills = await response.json();

        if (bills.length === 0) {
            billsList.innerHTML = '';
            emptyState.style.display = 'block';
            updateStats([]);
            return;
        }

        emptyState.style.display = 'none';
        renderBillsList(bills);
        updateStats(bills);
    } catch (error) {
        console.error('Error loading bills:', error);
        showToast('Failed to load bills. Is the server running?', 'error');
    }
}

// ============================================
// Render Bills List
// Creates bill cards for each record
// ============================================
function renderBillsList(bills) {
    billsList.innerHTML = bills.map(bill => {
        const date = new Date(bill.bill_date);
        const dateStr = date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
        const timeStr = date.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit'
        });

        return `
            <div class="bill-card" onclick="viewBillDetail(${bill.bill_id})">
                <div class="bill-card-header">
                    <span class="bill-number">#INV-${String(bill.bill_id).padStart(5, '0')}</span>
                    <span class="bill-total">₹${parseFloat(bill.total_amount).toFixed(2)}</span>
                </div>
                <div class="bill-card-meta">
                    <span>📅 ${dateStr}</span>
                    <span>🕐 ${timeStr}</span>
                    <span>👤 ${escapeHTML(bill.customer_name || 'Walk-in Customer')}</span>
                </div>
                <div class="bill-card-actions">
                    <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); viewBillDetail(${bill.bill_id})" type="button">
                        👁️ View
                    </button>
                    <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); printBill(${bill.bill_id})" type="button">
                        🖨️ Print
                    </button>
                    <button class="btn btn-sm btn-outline" style="color: var(--danger);" onclick="event.stopPropagation(); deleteBill(${bill.bill_id})" type="button">
                        🗑️ Delete
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// ============================================
// Update Stats Dashboard
// Calculates revenue and bill count stats
// ============================================
function updateStats(bills) {
    const totalBills = bills.length;
    const totalRevenue = bills.reduce((sum, b) => sum + parseFloat(b.total_amount), 0);

    // Calculate today's stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaysBills = bills.filter(b => {
        const billDate = new Date(b.bill_date);
        billDate.setHours(0, 0, 0, 0);
        return billDate.getTime() === today.getTime();
    });

    const todayBillCount = todaysBills.length;
    const todayRevenueAmount = todaysBills.reduce(
        (sum, b) => sum + parseFloat(b.total_amount), 0
    );

    // Update display
    totalBillsEl.textContent = totalBills;
    totalRevenueEl.textContent = `₹${formatNumber(totalRevenue)}`;
    todayBillsEl.textContent = todayBillCount;
    todayRevenueEl.textContent = `₹${formatNumber(todayRevenueAmount)}`;
}

// ============================================
// Format Number
// Adds commas for readability (Indian format)
// ============================================
function formatNumber(num) {
    if (num >= 10000000) {
        return (num / 10000000).toFixed(1) + 'Cr';
    }
    if (num >= 100000) {
        return (num / 100000).toFixed(1) + 'L';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toFixed(0);
}

// ============================================
// View Bill Detail
// Fetches full bill info and displays invoice
// ============================================
async function viewBillDetail(billId) {
    try {
        const response = await fetch(`${API_URL}/bills/${billId}`);
        const bill = await response.json();

        if (!response.ok) {
            showToast('Bill not found', 'error');
            return;
        }

        const date = new Date(bill.bill_date);
        const dateStr = date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        const timeStr = date.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit'
        });

        const totalItems = bill.items.reduce((sum, item) => sum + item.quantity, 0);

        const itemsHTML = bill.items.map((item, i) => `
            <tr>
                <td style="text-align: center;">${i + 1}</td>
                <td>${escapeHTML(item.product_name)}</td>
                <td style="text-align: center;">${item.quantity}</td>
                <td style="text-align: right;">₹${parseFloat(item.price).toFixed(2)}</td>
                <td style="text-align: right; font-weight: 600;">₹${parseFloat(item.subtotal).toFixed(2)}</td>
            </tr>
        `).join('');

        billDetailContent.innerHTML = `
            <div class="invoice-container">
                <div class="invoice-header">
                    <h1>🧾 PROLYNC STORE</h1>
                    <p>Retail Shop Billing System</p>
                </div>
                <div class="invoice-meta">
                    <div class="invoice-meta-item">
                        <span class="label">Bill No.</span>
                        <span class="value">#INV-${String(bill.bill_id).padStart(5, '0')}</span>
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
                        <span class="value">${escapeHTML(bill.customer_name || 'Walk-in Customer')}</span>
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
                            <span>₹${parseFloat(bill.total_amount).toFixed(2)}</span>
                        </div>
                        <div class="row grand-total">
                            <span>Grand Total:</span>
                            <span>₹${parseFloat(bill.total_amount).toFixed(2)}</span>
                        </div>
                    </div>
                </div>
                <div class="invoice-footer">
                    <p><strong>Thank you for your purchase!</strong></p>
                    <p>Visit again • Exchange within 7 days with receipt</p>
                </div>
            </div>
        `;

        // Store current bill ID for print
        billDetailModal.dataset.currentBillId = billId;
        billDetailModal.classList.add('active');
    } catch (error) {
        console.error('Error fetching bill details:', error);
        showToast('Failed to load bill details', 'error');
    }
}

// ============================================
// Print Bill
// Opens the bill detail and triggers print
// ============================================
async function printBill(billId) {
    await viewBillDetail(billId);
    setTimeout(() => window.print(), 500);
}

// ============================================
// Delete Bill
// Confirms and deletes a bill record
// ============================================
async function deleteBill(billId) {
    if (!confirm(`Are you sure you want to delete Bill #INV-${String(billId).padStart(5, '0')}?`)) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/bills/${billId}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        if (response.ok) {
            showToast('Bill deleted successfully', 'success');
            loadBills(); // Refresh list
        } else {
            showToast(result.error || 'Failed to delete bill', 'error');
        }
    } catch (error) {
        console.error('Error deleting bill:', error);
        showToast('Failed to delete bill', 'error');
    }
}

// ============================================
// Modal Controls
// ============================================
document.getElementById('billDetailClose').addEventListener('click', () => {
    billDetailModal.classList.remove('active');
});

document.getElementById('billDetailCloseBtn').addEventListener('click', () => {
    billDetailModal.classList.remove('active');
});

document.getElementById('printBillBtn').addEventListener('click', () => {
    window.print();
});

// Close on overlay click
billDetailModal.addEventListener('click', (e) => {
    if (e.target === billDetailModal) {
        billDetailModal.classList.remove('active');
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
    if (e.key === 'Escape' && billDetailModal.classList.contains('active')) {
        billDetailModal.classList.remove('active');
    }
});

// ============================================
// Initialize Page
// ============================================
document.addEventListener('DOMContentLoaded', loadBills);
