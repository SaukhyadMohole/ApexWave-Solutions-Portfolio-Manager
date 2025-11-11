// Import necessary modules
const express = require('express');          // Express framework for building the REST API server
const mysql = require('mysql2/promise');      // MySQL driver with promise support for async/await
const cors = require('cors');                  // CORS middleware to allow cross-origin requests from frontend
const path = require('path');                  // Node.js module for handling and transforming file paths

// Initialize Express app
const app = express();                         // Create an Express application instance
const port = 3000;                            // Port where the backend server will listen

// --- Middleware setup ---
// Enable CORS so frontend code from different origin can call backend API
app.use(cors());

// Enable JSON body parsing for incoming requests
app.use(express.json());

// Serve static frontend files (CSS, JS, images) from the project root directory
// Disable automatic index.html at root so our '/' route serves login.html
app.use(express.static(path.join(__dirname), { index: false }));

// Serve login page at root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
});

// Serve dashboard (main app) at /dashboard
app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// --- MySQL Database Connection ---
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '#June2005',
    database: 'stock_portfolio_db'
};

const pool = mysql.createPool(dbConfig);

// --- New API endpoint: User Login ---
app.get('/api/login', async (req, res) => {
    const username = req.query.username;
    if (!username) {
        return res.status(400).json({ error: 'Username is required' });
    }

    try {
        // Query database to find user by name
        const [rows] = await pool.query('SELECT user_id FROM Users WHERE name = ?', [username]);

        if (rows.length === 0) {
            return res.status(401).json({ error: 'Invalid username' });
        }
        // Return userId to frontend on successful verification
        res.json({ userId: rows[0].user_id });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Existing API Endpoints below (unchanged)...

app.get('/api/users', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT user_id, name, account_balance FROM Users');
        res.json(rows);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Get single user details
app.get('/api/users/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const [rows] = await pool.query('SELECT user_id, name, email, phone, account_balance FROM Users WHERE user_id = ?', [userId]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(rows[0]);
    } catch (error) {
        console.error('Error fetching user details:', error);
        res.status(500).json({ error: 'Failed to fetch user details' });
    }
});

// Create a new user account
app.post('/api/register', async (req, res) => {
    const { name, email, phone, accountBalance } = req.body;
    if (!name || !email) {
        return res.status(400).json({ error: 'Name and email are required' });
    }
    try {
        const [result] = await pool.query(
            'INSERT INTO Users (name, email, phone, account_balance) VALUES (?, ?, ?, ?)',
            [name, email, phone || null, accountBalance != null ? accountBalance : 0]
        );
        res.status(201).json({ userId: result.insertId });
    } catch (error) {
        // Duplicate email
        if (error && error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Email already exists' });
        }
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Failed to register user' });
    }
});

app.get('/api/stocks', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT stock_id, stock_symbol, stock_name, current_price FROM Stocks');
        res.json(rows);
    } catch (error) {
        console.error('Error fetching stocks:', error);
        res.status(500).json({ error: 'Failed to fetch stocks' });
    }
});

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

app.post('/api/transactions', async (req, res) => {
    const { userId, stockId, transactionType, quantity, pricePerUnit } = req.body;

    if (!userId || !stockId || !transactionType || !quantity || !pricePerUnit) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const totalAmount = quantity * pricePerUnit;
    let connection;

    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        if (transactionType === 'SELL') {
            const [result] = await connection.query(`
                SELECT COALESCE(SUM(
                    CASE WHEN transaction_type = 'BUY' THEN quantity ELSE -quantity END
                ), 0) AS holding FROM Transactions WHERE user_id = ? AND stock_id = ?;
            `, [userId, stockId]);

            const currentHolding = result[0].holding || 0;
            if (currentHolding <= 0) {
                await connection.rollback();
                return res.status(400).json({ error: 'You cannot sell this stock because you do not hold it currently.' });
            }
            if (quantity > currentHolding) {
                await connection.rollback();
                return res.status(400).json({ error: 'You cannot sell more than your current holdings.' });
            }
        }

        if (transactionType === 'BUY') {
            // Ensure the user has sufficient funds before allowing BUY
            const [userRows] = await connection.query('SELECT account_balance FROM Users WHERE user_id = ? FOR UPDATE', [userId]);
            if (!userRows.length) {
                await connection.rollback();
                return res.status(404).json({ error: 'User not found' });
            }
            const currentBalance = parseFloat(userRows[0].account_balance);
            if (currentBalance < totalAmount) {
                await connection.rollback();
                return res.status(400).json({ error: 'Insufficient funds for this purchase.' });
            }
        }

        const insertTransactionQuery = `
            INSERT INTO Transactions (user_id, stock_id, transaction_type, quantity, price_per_unit, total_amount)
            VALUES (?, ?, ?, ?, ?, ?);
        `;
        await connection.query(insertTransactionQuery, [userId, stockId, transactionType, quantity, pricePerUnit, totalAmount]);

        let updateUserQuery;
        if (transactionType === 'BUY') {
            updateUserQuery = `UPDATE Users SET account_balance = account_balance - ? WHERE user_id = ?;`;
        } else {
            updateUserQuery = `UPDATE Users SET account_balance = account_balance + ? WHERE user_id = ?;`;
        }
        await connection.query(updateUserQuery, [totalAmount, userId]);

        await connection.commit();

        res.status(201).json({ message: 'Transaction recorded successfully!' });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error recording transaction:', error);
        res.status(500).json({ error: 'Transaction failed. Rolled back changes.' });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

// Start the server and listen on the specified port
app.listen(port, () => {
    console.log(`ApexWave Solutions server running at http://localhost:${port}`);
    console.log('Connected to MySQL database "stock_portfolio_db".');
});
