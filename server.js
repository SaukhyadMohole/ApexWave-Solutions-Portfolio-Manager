const express = require('express');
const mysql = require('mysql2/promise'); // Using 'mysql2/promise' for modern async/await
const cors = require('cors');

const app = express();
const port = 3000;

// --- Middleware ---
app.use(cors()); // Allows your frontend to make requests to this server
app.use(express.json()); // Allows the server to understand JSON request bodies

// --- MySQL Database Connection ---
// !! UPDATE THESE DETAILS to match your MySQL setup !!
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '@Ayush2004', 
    database: 'stock_portfolio_db'
};

// Create a connection pool (better for web servers than a single connection)
const pool = mysql.createPool(dbConfig);

// --- API ENDPOINTS ---

/**
 * Endpoint 1: GET /api/users
 * Fetches all users to populate a login/selection dropdown.
 */
app.get('/api/users', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT user_id, name, account_balance FROM Users');
        res.json(rows);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

/**
 * Endpoint 2: GET /api/stocks
 * Fetches all available stocks for the "Add Transaction" form.
 */
app.get('/api/stocks', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT stock_id, stock_symbol, stock_name, current_price FROM Stocks');
        res.json(rows);
    } catch (error) {
        console.error('Error fetching stocks:', error);
        res.status(500).json({ error: 'Failed to fetch stocks' });
    }
});

/**
 * Endpoint 3: GET /api/users/:userId/portfolio
 * This is the main portfolio calculation query for a specific user.
 * It shows your DBMS skill (JOINs, GROUP BY, SUM, CASE).
 */
app.get('/api/users/:userId/portfolio', async (req, res) => {
    try {
        const { userId } = req.params;

        const portfolioQuery = `
            SELECT
                s.stock_symbol,
                s.stock_name,
                SUM(CASE WHEN t.transaction_type = 'BUY' THEN t.quantity ELSE -t.quantity END) AS current_quantity,
                s.current_price,
                (SUM(CASE WHEN t.transaction_type = 'BUY' THEN t.quantity ELSE -t.quantity END) * s.current_price) AS current_total_value
            FROM
                Transactions t
            JOIN
                Stocks s ON t.stock_id = s.stock_id
            WHERE
                t.user_id = ?
            GROUP BY
                t.stock_id, s.stock_symbol, s.stock_name, s.current_price
            HAVING
                current_quantity > 0;
        `;

        const [rows] = await pool.query(portfolioQuery, [userId]);
        res.json(rows);

    } catch (error) {
        console.error('Error fetching portfolio:', error);
        res.status(500).json({ error: 'Failed to fetch portfolio' });
    }
});

/**
 * Endpoint 4: GET /api/users/:userId/transactions
 * Fetches the complete transaction history for a specific user.
 */
app.get('/api/users/:userId/transactions', async (req, res) => {
    try {
        const { userId } = req.params;

        const historyQuery = `
            SELECT
                s.stock_symbol,
                t.transaction_type,
                t.quantity,
                t.price_per_unit,
                t.total_amount,
                DATE_FORMAT(t.transaction_date, "%Y-%m-%d %H:%i") AS transaction_date
            FROM
                Transactions t
            JOIN
                Stocks s ON t.stock_id = s.stock_id
            WHERE
                t.user_id = ?
            ORDER BY
                t.transaction_date DESC;
        `;
        
        const [rows] = await pool.query(historyQuery, [userId]);
        res.json(rows);

    } catch (error) {
        console.error('Error fetching transaction history:', error);
        res.status(500).json({ error: 'Failed to fetch transaction history' });
    }
});

/**
 * Endpoint 5: POST /api/transactions
 * Adds a new transaction.
 * This uses a MySQL Transaction to ensure both the INSERT and UPDATE
 * either succeed or fail together. This is a critical DBMS concept.
 */
app.post('/api/transactions', async (req, res) => {
    // Get data from the frontend's request body
    const { userId, stockId, transactionType, quantity, pricePerUnit } = req.body;

    // Validate data (basic)
    if (!userId || !stockId || !transactionType || !quantity || !pricePerUnit) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const totalAmount = quantity * pricePerUnit;

    // Get a connection from the pool
    let connection;
    try {
        connection = await pool.getConnection();
        
        // Start a database transaction
        await connection.beginTransaction();

        // 1. Insert the new transaction
        const insertTransactionQuery = `
            INSERT INTO Transactions (user_id, stock_id, transaction_type, quantity, price_per_unit, total_amount)
            VALUES (?, ?, ?, ?, ?, ?);
        `;
        await connection.query(insertTransactionQuery, [
            userId,
            stockId,
            transactionType,
            quantity,
            pricePerUnit,
            totalAmount
        ]);

        // 2. Update the user's account balance
        let updateUserQuery;
        if (transactionType === 'BUY') {
            updateUserQuery = `
                UPDATE Users
                SET account_balance = account_balance - ?
                WHERE user_id = ?;
            `;
        } else { // 'SELL'
            updateUserQuery = `
                UPDATE Users
                SET account_balance = account_balance + ?
                WHERE user_id = ?;
            `;
        }
        
        await connection.query(updateUserQuery, [totalAmount, userId]);

        // If both queries are successful, commit the transaction
        await connection.commit();

        res.status(201).json({ message: 'Transaction recorded successfully!' });

    } catch (error) {
        // If any query fails, roll back all changes
        if (connection) {
            await connection.rollback();
        }
        console.error('Error recording transaction:', error);
        res.status(500).json({ error: 'Transaction failed. Rolled back changes.' });
    } finally {
        // Always release the connection back to the pool
        if (connection) {
            connection.release();
        }
    }
});


// --- Start the server ---
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log('Connected to MySQL database "stock_portfolio_db".');
});