const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");
const app = express();

app.use(cors());
app.use(express.json());

// DB Connection
const db = new sqlite3.Database("./database.db");

// Initialize Database Schema
db.serialize(() => {
  // Products Table: Added cost_price, category, image
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      barcode TEXT UNIQUE NOT NULL,
      price REAL NOT NULL,        -- Selling Price
      cost_price REAL DEFAULT 0,  -- Cost Price (for profit calc)
      quantity INTEGER DEFAULT 0,
      category TEXT,
      image_url TEXT
    )
  `);

  // Transactions Table: The Ledger (Sales & Purchases)
  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT CHECK(type IN ('SELL', 'BUY')) NOT NULL, -- 'SELL' = Sale to customer, 'BUY' = Restock
      total_amount REAL NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Transaction Items: Detail of each transaction
  db.run(`
    CREATE TABLE IF NOT EXISTS transaction_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id INTEGER,
      product_id INTEGER,
      product_name TEXT, -- Stored explicitly to keep history even if product is deleted
      quantity INTEGER,
      unit_price REAL, -- Price at the moment of transaction
      FOREIGN KEY(transaction_id) REFERENCES transactions(id),
      FOREIGN KEY(product_id) REFERENCES products(id)
    )
  `);
});

// --- API ROUTES ---

// 1. GET ALL PRODUCTS (Inventory) - Paginated
app.get("/api/products", (req, res) => {
  const { page = 1, limit = 50, search } = req.query;
  const offset = (page - 1) * limit;
  const params = [];
  
  let query = "SELECT * FROM products WHERE 1=1";
  let countQuery = "SELECT COUNT(*) as count FROM products WHERE 1=1";
  
  if (search) {
    const searchCondition = " AND (name LIKE ? OR barcode LIKE ?)";
    query += searchCondition;
    countQuery += searchCondition;
    params.push(`%${search}%`, `%${search}%`);
  }

  query += " ORDER BY name LIMIT ? OFFSET ?";
  const queryParams = [...params, limit, offset];

  db.all(query, queryParams, (err, rows) => {
    if (err) return res.status(500).json(err);
    
    db.get(countQuery, params, (err, countRow) => {
      if (err) return res.status(500).json(err);
      res.json({
        data: rows,
        pagination: {
          total: countRow.count,
          page: parseInt(page),
          totalPages: Math.ceil(countRow.count / limit)
        }
      });
    });
  });
});

// 2. GET SINGLE PRODUCT BY BARCODE (Scanner)
app.get("/api/products/:barcode", (req, res) => {
  db.get(
    "SELECT * FROM products WHERE barcode = ?",
    [req.params.barcode],
    (err, row) => {
      if (err) return res.status(500).json(err);
      if (!row) return res.status(404).json({ message: "Product not found" });
      res.json(row);
    }
  );
});

// 3. CREATE/UPDATE PRODUCT (Inventory Management)
app.post("/api/products", (req, res) => {
  const { name, barcode, price, cost_price, quantity, category } = req.body;
  
  // Upsert logic: If barcode exists, update; else insert
  // (Simplified for now: we'll just try insert and fail if exists, or basic update)
  // For a shop, usually you have a separate "Edit" action. Let's stick to "Add New".
  
  const sql = `
    INSERT INTO products (name, barcode, price, cost_price, quantity, category)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  
  db.run(sql, [name, barcode, price, cost_price || 0, quantity || 0, category], function(err) {
    if (err) {
      if (err.message.includes("UNIQUE")) {
        return res.status(409).json({ error: "Barcode already exists" });
      }
      return res.status(500).json(err);
    }
    res.json({ id: this.lastID, success: true });
  });
});

// 4. CHECKOUT / TRANSACTION (The Core POS feature)
app.post("/api/checkout", (req, res) => {
  /**
   * Body: {
   *   type: 'SELL' | 'BUY',
   *   items: [ { productId, quantity, price, name } ]
   * }
   */
  const { type, items } = req.body;
  if (!items || items.length === 0) return res.status(400).json({ error: "No items in cart" });

  const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // Use a serialized mode to ensure atomicity (SQLite doesn't do async transactions easily in node driver without locking)
  db.serialize(() => {
    // 1. Create Transaction Record
    db.run(
      `INSERT INTO transactions (type, total_amount) VALUES (?, ?)`,
      [type, totalAmount],
      function(err) {
        if (err) return res.status(500).json(err);
        
        const transactionId = this.lastID;
        const stmtItems = db.prepare(`
          INSERT INTO transaction_items (transaction_id, product_id, product_name, quantity, unit_price)
          VALUES (?, ?, ?, ?, ?)
        `);

        const stmtUpdateStock = db.prepare(`
          UPDATE products SET quantity = quantity + ? WHERE id = ?
        `);

        items.forEach(item => {
          // Record item
          stmtItems.run(transactionId, item.productId, item.name, item.quantity, item.price);
          
          // Update Stock
          // If 'SELL', quantity decreases (add negative). If 'BUY', increases.
          const quantityChange = type === 'SELL' ? -item.quantity : item.quantity;
          stmtUpdateStock.run(quantityChange, item.productId);
        });

        stmtItems.finalize();
        stmtUpdateStock.finalize();
        
        res.json({ success: true, transactionId });
      }
    );
  });
});

// 5. GET TRANSACTIONS (Ledger / History) - Advanced
app.get("/api/transactions", (req, res) => {
  const { page = 1, limit = 50, type, startDate, endDate } = req.query;
  const offset = (page - 1) * limit;
  const params = [];
  
  let query = `
    SELECT t.*, COUNT(ti.id) as item_count 
    FROM transactions t 
    LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
    WHERE 1=1 
  `;

  if (type) {
    query += ` AND t.type = ?`;
    params.push(type);
  }
  
  if (startDate) {
    query += ` AND date(t.timestamp) >= date(?)`;
    params.push(startDate);
  }

  if (endDate) {
    query += ` AND date(t.timestamp) <= date(?)`;
    params.push(endDate);
  }

  query += ` GROUP BY t.id ORDER BY t.timestamp DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  // Get total count for pagination
  const countQuery = `SELECT COUNT(*) as count FROM transactions t WHERE 1=1 ` + 
    (type ? "AND t.type = ?" : "") + 
    (startDate ? " AND date(t.timestamp) >= date(?)" : "") + 
    (endDate ? " AND date(t.timestamp) <= date(?)" : "");
    
  // Simplify count params (remove limit/offset)
  const countParams = params.slice(0, params.length - 2);

  db.all(query, params, (err, rows) => {
    if (err) return res.status(500).json(err);
    
    db.get(countQuery, countParams, (err, countRow) => {
      if (err) return res.status(500).json(err);
      res.json({
        data: rows,
        pagination: {
          total: countRow.count,
          page: parseInt(page),
          totalPages: Math.ceil(countRow.count / limit)
        }
      });
    });
  });
});

// 6. DASHBOARD STATS
app.get("/api/dashboard/stats", (req, res) => {
  db.serialize(() => {
    const stats = {};
    
    // Total Revenue (Sales)
    db.get("SELECT SUM(total_amount) as total FROM transactions WHERE type='SELL'", (err, row) => {
      stats.revenue = row?.total || 0;
      
      // Total Expenses (Purchases)
      db.get("SELECT SUM(total_amount) as total FROM transactions WHERE type='BUY'", (err, row) => {
        stats.expenses = row?.total || 0;
        
        // Items in Stock
        db.get("SELECT COUNT(*) as count, SUM(quantity) as items FROM products", (err, row) => {
          stats.productsCount = row?.count || 0;
          stats.totalItems = row?.items || 0;
          
          res.json(stats);
        });
      });
    });
  });
});

// 7. GET TRANSACTION DETAILS
app.get("/api/transactions/:id", (req, res) => {
  const transactionId = req.params.id;
  
  db.get("SELECT * FROM transactions WHERE id = ?", [transactionId], (err, transaction) => {
    if (err) return res.status(500).json(err);
    if (!transaction) return res.status(404).json({ error: "Transaction not found" });

    db.all("SELECT * FROM transaction_items WHERE transaction_id = ?", [transactionId], (err, items) => {
      if (err) return res.status(500).json(err);
      res.json({ ...transaction, items });
    });
  });
});

// Start Server
const PORT = 4000;
app.listen(PORT, () => {
  console.log(`Pos System Backend running on http://localhost:${PORT}`);
});
