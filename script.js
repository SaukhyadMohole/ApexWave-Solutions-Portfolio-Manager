document.addEventListener("DOMContentLoaded", () => {
    
    // --- Element References ---
    const userSelect = document.getElementById("user-select");
    const stockSelect = document.getElementById("stock-select");
    const toggleButton = document.getElementById("toggle-form-btn");
    const transactionForm = document.getElementById("transaction-form");
    
    const balanceSpan = document.getElementById("account-balance");
    const portfolioValueSpan = document.getElementById("portfolio-value");
    
    const portfolioTableBody = document.getElementById("portfolio-table").getElementsByTagName('tbody')[0];
    const historyTableBody = document.getElementById("history-table").getElementsByTagName('tbody')[0];
    const priceInput = document.getElementById("price");

    // --- API Configuration ---
    const API_URL = 'http://localhost:3000/api';
    
    // --- State ---
    let currentUserId = null;
    let stocksData = []; // To store stock prices
    let usersData = []; // To store user data

    // --- 1. Initialization ---
    
    // Fetch all users and populate the user dropdown
    async function populateUsers() {
        try {
            const response = await fetch(`${API_URL}/users`);
            usersData = await response.json();
            
            userSelect.innerHTML = '<option value="">-- Select a User --</option>'; // Clear loading
            usersData.forEach(user => {
                const option = new Option(user.name, user.user_id);
                userSelect.add(option);
            });
        } catch (error) {
            console.error('Error fetching users:', error);
            userSelect.innerHTML = '<option value="">Failed to load users</option>';
        }
    }

    // Fetch all stocks and populate the stock dropdown
    async function populateStocks() {
        try {
            const response = await fetch(`${API_URL}/stocks`);
            stocksData = await response.json();
            
            stockSelect.innerHTML = '<option value="">-- Select a Stock --</option>'; // Clear loading
            stocksData.forEach(stock => {
                const option = new Option(`${stock.stock_symbol} (${stock.stock_name})`, stock.stock_id);
                stockSelect.add(option);
            });
        } catch (error) {
            console.error('Error fetching stocks:', error);
            stockSelect.innerHTML = '<option value="">Failed to load stocks</option>';
        }
    }

    // --- 2. Event Listeners ---

    // When a user is selected, fetch their data
    userSelect.addEventListener("change", () => {
        currentUserId = userSelect.value;
        if (currentUserId) {
            loadPortfolio(currentUserId);
            loadTransactionHistory(currentUserId);
            updateAccountBalance(currentUserId);
        } else {
            // Clear tables if no user is selected
            portfolioTableBody.innerHTML = '<tr><td colspan="5">Please select a user.</td></tr>';
            historyTableBody.innerHTML = '<tr><td colspan="6">Please select a user.</td></tr>';
            balanceSpan.textContent = "N/A";
            portfolioValueSpan.textContent = "N/A";
        }
    });

    // When a stock is selected, fill in its current price
    stockSelect.addEventListener("change", () => {
        const selectedStockId = stockSelect.value;
        const stock = stocksData.find(s => s.stock_id == selectedStockId);
        if (stock) {
            priceInput.value = parseFloat(stock.current_price).toFixed(2);
        }
    });

    // Toggle the "Add Transaction" form
    toggleButton.addEventListener("click", () => {
        transactionForm.classList.toggle("hidden");
        toggleButton.textContent = transactionForm.classList.contains("hidden")
            ? "Add New Transaction"
            : "Hide Form";
    });

    // Handle the form submission
    transactionForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        if (!currentUserId) {
            alert("Please select a user first.");
            return;
        }

        const formData = {
            userId: parseInt(currentUserId, 10),
            stockId: parseInt(stockSelect.value, 10),
            transactionType: document.getElementById("type").value,
            quantity: parseInt(document.getElementById("quantity").value, 10),
            pricePerUnit: parseFloat(priceInput.value)
        };

        try {
            const response = await fetch(`${API_URL}/transactions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Network response was not ok');
            }

            // Success! Reset form and refresh all data
            transactionForm.reset();
            transactionForm.classList.add("hidden");
            toggleButton.textContent = "Add New Transaction";
            
            // Refresh all data for the current user
            loadPortfolio(currentUserId);
            loadTransactionHistory(currentUserId);
            updateAccountBalance(currentUserId, true); // Force refetch

        } catch (error) {
            console.error('Error submitting transaction:', error);
            alert(`Failed to add transaction: ${error.message}`);
        }
    });

    // --- 3. Data Loading Functions ---

    // Load and display the user's account balance
    function updateAccountBalance(userId, forceRefetch = false) {
        // Find user data locally
        let user = usersData.find(u => u.user_id == userId);
        
        if (user && !forceRefetch) {
             balanceSpan.textContent = `$${parseFloat(user.account_balance).toFixed(2)}`;
        } else {
            // If not found or forced, refetch all users (to get the updated balance)
            fetch(`${API_URL}/users`).then(res => res.json()).then(data => {
                usersData = data;
                user = usersData.find(u => u.user_id == userId);
                if (user) {
                    balanceSpan.textContent = `$${parseFloat(user.account_balance).toFixed(2)}`;
                }
            });
        }
    }

    // Load and display the portfolio
    async function loadPortfolio(userId) {
        portfolioTableBody.innerHTML = '<tr><td colspan="5">Loading portfolio...</td></tr>';
        try {
            const response = await fetch(`${API_URL}/users/${userId}/portfolio`);
            const portfolio = await response.json();

            portfolioTableBody.innerHTML = ''; // Clear loading
            let totalValue = 0;

            if (portfolio.length === 0) {
                portfolioTableBody.innerHTML = '<tr><td colspan="5">Portfolio is empty.</td></tr>';
            } else {
                portfolio.forEach(stock => {
                    const row = portfolioTableBody.insertRow();
                    const value = parseFloat(stock.current_total_value);
                    totalValue += value;
                    row.innerHTML = `
                        <td>${stock.stock_symbol}</td>
                        <td>${stock.stock_name}</td>
                        <td>${stock.current_quantity}</td>
                        <td>$${parseFloat(stock.current_price).toFixed(2)}</td>
                        <td>$${value.toFixed(2)}</td>
                    `;
                });
            }
            portfolioValueSpan.textContent = `$${totalValue.toFixed(2)}`;
        } catch (error) {
            console.error('Error loading portfolio:', error);
            portfolioTableBody.innerHTML = '<tr><td colspan="5">Failed to load portfolio.</td></tr>';
        }
    }

    // Load and display the transaction history
    async function loadTransactionHistory(userId) {
        historyTableBody.innerHTML = '<tr><td colspan="6">Loading history...</td></tr>';
        try {
            const response = await fetch(`${API_URL}/users/${userId}/transactions`);
            const transactions = await response.json();

            historyTableBody.innerHTML = ''; // Clear loading

            if (transactions.length === 0) {
                historyTableBody.innerHTML = '<tr><td colspan="6">No transactions yet.</td></tr>';
            } else {
                transactions.forEach(tx => {
                    const row = historyTableBody.insertRow();
                    row.innerHTML = `
                        <td>${tx.transaction_date}</td>
                        <td>${tx.stock_symbol}</td>
                        <td>${tx.transaction_type}</td>
                        <td>${tx.quantity}</td>
                        <td>$${parseFloat(tx.price_per_unit).toFixed(2)}</td>
                        <td>$${parseFloat(tx.total_amount).toFixed(2)}</td>
                    `;
                });
            }
        } catch (error) {
            console.error('Error loading history:', error);
            historyTableBody.innerHTML = '<tr><td colspan="6">Failed to load history.</td></tr>';
        }
    }
    
    // --- Initial Page Load ---
    populateUsers();
    populateStocks();
});