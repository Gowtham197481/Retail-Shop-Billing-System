// ============================================
// Billing System - Express Server
// Main server file that handles all API routes
// for products and billing operations.
// ============================================

const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ============================================
// Middleware Setup
// ============================================
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ============================================
// MySQL Connection Pool
// Using a pool for better performance with
// multiple concurrent connections.
// ============================================
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'billing_system',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test database connection on startup
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Connected to MySQL database successfully!');
        connection.release();
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        console.error('   Make sure MySQL is running and .env is configured correctly.');
    }
}

// ============================================
// PRODUCT ROUTES
// ============================================

// GET /api/products - Fetch all products
app.get('/api/products', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM products ORDER BY name ASC'
        );
        res.json(rows);
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ error: 'Failed to fetch products' });
    }
});

// GET /api/products/:id - Fetch a single product
app.get('/api/products/:id', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM products WHERE id = ?',
            [req.params.id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json(rows[0]);
    } catch (error) {
        console.error('Error fetching product:', error);
        res.status(500).json({ error: 'Failed to fetch product' });
    }
});

// POST /api/products - Add a new product
app.post('/api/products', async (req, res) => {
    try {
        const { name, price, stock } = req.body;

        // Validate input
        if (!name || !price || stock === undefined) {
            return res.status(400).json({ error: 'Name, price, and stock are required' });
        }
        if (price < 0) {
            return res.status(400).json({ error: 'Price cannot be negative' });
        }
        if (stock < 0) {
            return res.status(400).json({ error: 'Stock cannot be negative' });
        }

        const [result] = await pool.query(
            'INSERT INTO products (name, price, stock) VALUES (?, ?, ?)',
            [name, parseFloat(price), parseInt(stock)]
        );

        res.status(201).json({
            message: 'Product added successfully',
            id: result.insertId
        });
    } catch (error) {
        console.error('Error adding product:', error);
        res.status(500).json({ error: 'Failed to add product' });
    }
});

// PUT /api/products/:id - Update a product
app.put('/api/products/:id', async (req, res) => {
    try {
        const { name, price, stock } = req.body;
        const { id } = req.params;

        // Validate input
        if (!name || !price || stock === undefined) {
            return res.status(400).json({ error: 'Name, price, and stock are required' });
        }
        if (price < 0) {
            return res.status(400).json({ error: 'Price cannot be negative' });
        }
        if (stock < 0) {
            return res.status(400).json({ error: 'Stock cannot be negative' });
        }

        const [result] = await pool.query(
            'UPDATE products SET name = ?, price = ?, stock = ? WHERE id = ?',
            [name, parseFloat(price), parseInt(stock), id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        res.json({ message: 'Product updated successfully' });
    } catch (error) {
        console.error('Error updating product:', error);
        res.status(500).json({ error: 'Failed to update product' });
    }
});

// DELETE /api/products/:id - Delete a product
app.delete('/api/products/:id', async (req, res) => {
    try {
        const [result] = await pool.query(
            'DELETE FROM products WHERE id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }

        res.json({ message: 'Product deleted successfully' });
    } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).json({ error: 'Failed to delete product' });
    }
});

// ============================================
// BILLING ROUTES
// ============================================

// POST /api/bills - Create a new bill
// This is a transaction: creates the bill,
// inserts line items, and updates product stock.
app.post('/api/bills', async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const { customer_name, items } = req.body;

        // Validate input
        if (!items || items.length === 0) {
            return res.status(400).json({ error: 'At least one item is required' });
        }

        // Validate quantities (prevent negative)
        for (const item of items) {
            if (item.quantity <= 0) {
                return res.status(400).json({
                    error: `Invalid quantity for product: ${item.product_name}`
                });
            }
        }

        // Start a database transaction
        await connection.beginTransaction();

        // Calculate grand total
        const totalAmount = items.reduce(
            (sum, item) => sum + (item.price * item.quantity), 0
        );

        // Insert the bill header
        const [billResult] = await connection.query(
            'INSERT INTO bills (customer_name, total_amount) VALUES (?, ?)',
            [customer_name || 'Walk-in Customer', totalAmount]
        );

        const billId = billResult.insertId;

        // Insert each bill item and update stock
        for (const item of items) {
            // Check stock availability
            const [product] = await connection.query(
                'SELECT stock FROM products WHERE id = ?',
                [item.product_id]
            );

            if (product.length === 0) {
                await connection.rollback();
                return res.status(400).json({
                    error: `Product not found: ${item.product_name}`
                });
            }

            if (product[0].stock < item.quantity) {
                await connection.rollback();
                return res.status(400).json({
                    error: `Insufficient stock for ${item.product_name}. Available: ${product[0].stock}`
                });
            }

            // Insert the bill item
            const subtotal = item.price * item.quantity;
            await connection.query(
                'INSERT INTO bill_items (bill_id, product_id, product_name, quantity, price, subtotal) VALUES (?, ?, ?, ?, ?, ?)',
                [billId, item.product_id, item.product_name, item.quantity, item.price, subtotal]
            );

            // Update product stock (decrease by quantity sold)
            await connection.query(
                'UPDATE products SET stock = stock - ? WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }

        // Commit the transaction
        await connection.commit();

        res.status(201).json({
            message: 'Bill created successfully',
            bill_id: billId,
            total_amount: totalAmount
        });
    } catch (error) {
        // Rollback on any error
        await connection.rollback();
        console.error('Error creating bill:', error);
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        console.error('SQL message:', error.sqlMessage);
        res.status(500).json({ error: 'Failed to create bill', details: error.message });
    } finally {
        connection.release();
    }
});

// GET /api/bills - Fetch all bills
app.get('/api/bills', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM bills ORDER BY bill_date DESC'
        );
        res.json(rows);
    } catch (error) {
        console.error('Error fetching bills:', error);
        res.status(500).json({ error: 'Failed to fetch bills' });
    }
});

// GET /api/bills/:id - Fetch a single bill with its items
app.get('/api/bills/:id', async (req, res) => {
    try {
        // Get bill header
        const [bills] = await pool.query(
            'SELECT * FROM bills WHERE bill_id = ?',
            [req.params.id]
        );

        if (bills.length === 0) {
            return res.status(404).json({ error: 'Bill not found' });
        }

        // Get bill items
        const [items] = await pool.query(
            'SELECT * FROM bill_items WHERE bill_id = ?',
            [req.params.id]
        );

        res.json({
            ...bills[0],
            items: items
        });
    } catch (error) {
        console.error('Error fetching bill:', error);
        res.status(500).json({ error: 'Failed to fetch bill' });
    }
});

// DELETE /api/bills/:id - Delete a bill
app.delete('/api/bills/:id', async (req, res) => {
    try {
        const [result] = await pool.query(
            'DELETE FROM bills WHERE bill_id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Bill not found' });
        }

        res.json({ message: 'Bill deleted successfully' });
    } catch (error) {
        console.error('Error deleting bill:', error);
        res.status(500).json({ error: 'Failed to delete bill' });
    }
});

// ============================================
// Serve Frontend Pages
// Default route serves the products page.
// ============================================
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============================================
// Start the Server
// ============================================
app.listen(PORT, () => {
    console.log(`\n🧾 Billing System Server is running!`);
    console.log(`   URL: http://localhost:${PORT}`);
    console.log(`   Press Ctrl+C to stop the server.\n`);
    testConnection();
});
