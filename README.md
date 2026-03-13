# 🧾 BillEase - Retail Shop Billing System

A complete full-stack billing system for small retail shops built with **Node.js**, **Express**, **MySQL**, and vanilla **HTML/CSS/JavaScript**.

---

## 📋 Features

| Feature | Description |
|---------|-------------|
| **Product Management** | Add, edit, delete products with name, price, stock |
| **Billing System** | Select products, enter quantities, auto-calculate totals |
| **Invoice Generation** | Formatted invoice with bill number, date, and print support |
| **Bill History** | View past bills, revenue stats, and detailed invoices |
| **Stock Management** | Automatic stock deduction on billing |
| **Responsive Design** | Works on desktop, tablet, and mobile devices |

---

## 🗂️ Folder Structure

```
billing-system/
├── database/
│   └── schema.sql          # MySQL database & table creation
├── public/
│   ├── css/
│   │   └── style.css       # Complete stylesheet
│   ├── js/
│   │   ├── products.js     # Product CRUD logic
│   │   ├── billing.js      # Billing & invoice logic
│   │   └── history.js      # Bill history logic
│   ├── index.html          # Products page
│   ├── billing.html        # Create bill page
│   └── history.html        # View bills page
├── server.js               # Express server + all API routes
├── package.json            # Node.js dependencies
├── .env                    # Database config (edit this!)
└── README.md               # This file
```

---

## 🚀 How to Run This Project

### Prerequisites

1. **Node.js** (v16 or later) - [Download](https://nodejs.org/)
2. **MySQL** (v8.0 or later) - [Download](https://dev.mysql.com/downloads/)
3. **MySQL Workbench** - [Download](https://dev.mysql.com/downloads/workbench/)

### Step 1: Set Up the Database

1. Open **MySQL Workbench**
2. Connect to your MySQL server
3. Open the file `database/schema.sql`
4. Click the ⚡ **Execute** button to run the SQL
5. This will create:
   - `billing_system` database
   - `products` table
   - `bills` table
   - `bill_items` table
   - 10 sample products

### Step 2: Configure Database Connection

1. Open the `.env` file in the project root
2. Update the values to match your MySQL setup:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=billing_system
PORT=3000
```

### Step 3: Install Dependencies

Open a terminal in the project folder and run:

```bash
npm install
```

### Step 4: Start the Server

```bash
npm start
```

You should see:
```
🧾 Billing System Server is running!
   URL: http://localhost:3000
   Press Ctrl+C to stop the server.

✅ Connected to MySQL database successfully!
```

### Step 5: Open in Browser

Navigate to: **http://localhost:3000**

---

## 📡 API Endpoints

### Products

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | Get all products |
| GET | `/api/products/:id` | Get single product |
| POST | `/api/products` | Add new product |
| PUT | `/api/products/:id` | Update product |
| DELETE | `/api/products/:id` | Delete product |

### Bills

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bills` | Get all bills |
| GET | `/api/bills/:id` | Get bill with items |
| POST | `/api/bills` | Create new bill |
| DELETE | `/api/bills/:id` | Delete a bill |

---

## 🛠️ Technology Stack

- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **Backend:** Node.js, Express.js
- **Database:** MySQL with mysql2 driver
- **Fonts:** Inter, JetBrains Mono (Google Fonts)
- **Design:** Dark theme with glassmorphism

---

## 📝 Important Notes

- Make sure MySQL server is running before starting the Node.js server
- The `.env` file must have the correct database credentials
- Stock is automatically updated when a bill is generated
- All bill operations use database transactions for data integrity
- The system prevents negative quantities and stock overflow
