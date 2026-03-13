-- ============================================
-- Billing System Database Schema
-- Run this file in MySQL Workbench to set up
-- the database and tables.
-- ============================================

-- Create the database
CREATE DATABASE IF NOT EXISTS billing_system;
USE billing_system;

-- ============================================
-- Products Table
-- Stores all product information including
-- name, price, and current stock level.
-- ============================================
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- Bills Table
-- Stores bill header information including
-- the bill number, date, and grand total.
-- ============================================
CREATE TABLE IF NOT EXISTS bills (
    bill_id INT AUTO_INCREMENT PRIMARY KEY,
    bill_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    customer_name VARCHAR(255) DEFAULT 'Walk-in Customer'
);

-- ============================================
-- Bill Items Table
-- Stores individual line items for each bill.
-- Links to both the bills and products tables.
-- ============================================
CREATE TABLE IF NOT EXISTS bill_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bill_id INT NOT NULL,
    product_id INT NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (bill_id) REFERENCES bills(bill_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ============================================
-- Sample Products (Optional)
-- Insert some sample products for testing.
-- ============================================
INSERT INTO products (name, price, stock) VALUES
    ('Rice (1kg)', 55.00, 100),
    ('Sugar (1kg)', 42.00, 80),
    ('Toor Dal (1kg)', 120.00, 60),
    ('Cooking Oil (1L)', 150.00, 50),
    ('Tea Powder (250g)', 85.00, 40),
    ('Wheat Flour (1kg)', 38.00, 90),
    ('Salt (1kg)', 20.00, 150),
    ('Milk (1L)', 56.00, 30),
    ('Biscuits (Pack)', 30.00, 200),
    ('Soap (Bar)', 35.00, 120);
