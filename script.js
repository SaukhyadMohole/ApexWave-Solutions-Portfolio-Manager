document.addEventListener("DOMContentLoaded", () => { // Run after the document is ready
    
    // --- Element References ---
    const welcomeUser = document.getElementById("welcome-user"); // Welcome label
    const logoutBtn = document.getElementById("logout-btn"); // Logout button
    const stockSelect = document.getElementById("stock-select"); // Stock selector in form
    const toggleButton = document.getElementById("toggle-form-btn"); // Button to open/close form
    const transactionForm = document.getElementById("transaction-form"); // The transaction form element
    
    const balanceSpan = document.getElementById("account-balance"); // Shows user balance
    const portfolioValueSpan = document.getElementById("portfolio-value"); // Shows total portfolio value
    
    const portfolioTableBody = document.getElementById("portfolio-table").getElementsByTagName('tbody')[0]; // Portfolio table body
    const historyTableBody = document.getElementById("history-table").getElementsByTagName('tbody')[0]; // History table body
    const priceInput = document.getElementById("price"); // Price input in the form

    // --- API Configuration ---
    const API_URL = '/api'; // Backend base URL (relative to current origin)
    
    // --- State ---
    let currentUserId = localStorage.getItem('spm_userId'); // Logged-in user id
    let stocksData = []; // Cached list of stocks for selects and pricing
    let usersData = []; // Cached list of users for balance lookups

    // --- 1. Initialization ---
    
    // Fetch all users and populate dropdown
    // No user selection list; we rely on login storing userId in localStorage

    // Fetch all stocks and populate the stock dropdown
    async function populateStocks() { // Fill the stock select with all stocks (BUY mode)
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
    // Logout clears session and returns to login
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('spm_userId');
        localStorage.removeItem('spm_username');
        window.location.href = '/?logout=1';
    });

    // When a stock is selected, fill in its current price
    stockSelect.addEventListener("change", () => { // Set price when stock changes
        const selectedStockId = stockSelect.value;
        const stock = stocksData.find(s => s.stock_id == selectedStockId);
        if (stock) {
            priceInput.value = parseFloat(stock.current_price).toFixed(2);
        }
    });

    // Toggle the "Add Transaction" form
    toggleButton.addEventListener("click", () => { // Toggle show/hide transaction form
        transactionForm.classList.toggle("hidden");
        toggleButton.textContent = transactionForm.classList.contains("hidden")
            ? "Add New Transaction"
            : "Hide Form";
    });

    // Handle the form submission
    transactionForm.addEventListener("submit", async (event) => { // Submit BUY/SELL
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

        // Client-side validations
        if (!formData.stockId || !formData.quantity || !formData.pricePerUnit) {
            alert('Please complete all fields.');
            return;
        }
        if (formData.quantity <= 0 || formData.pricePerUnit <= 0) {
            alert('Quantity and price must be greater than zero.');
            return;
        }

        if (formData.transactionType === 'SELL') {
            // Ensure selected stock is in current holdings and quantity is valid
            const holdingRow = Array.from(document.querySelectorAll('#portfolio-table tbody tr'))
                .find(tr => tr.children[0] && tr.dataset && tr.dataset.stockId == formData.stockId);
            // Backend validation will enforce holdings; UI restricts SELL list to holdings.
        }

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
    function updateAccountBalance(userId, forceRefetch = false) { // Update balance from cache or refetch
        let user = usersData.find(u => u.user_id == userId);
        if (user && !forceRefetch) {
            balanceSpan.textContent = `$${parseFloat(user.account_balance).toFixed(2)}`;
        } else {
            fetch(`${API_URL}/users/${userId}`).then(res => res.json()).then(userData => {
                if (userData && userData.user_id) {
                    usersData = [userData];
                    balanceSpan.textContent = `$${parseFloat(userData.account_balance).toFixed(2)}`;
                }
            });
        }
    }

    // Load and display the portfolio
    async function loadPortfolio(userId) { // Load current holdings for a user
        portfolioTableBody.innerHTML = '<tr><td colspan="5">Loading portfolio...</td></tr>';
        try {
            const response = await fetch(`${API_URL}/users/${userId}/portfolio`);
            const portfolio = await response.json();

            portfolioTableBody.innerHTML = ''; // Clear loading
            let totalValue = 0;

            if (portfolio.length === 0) {
                portfolioTableBody.innerHTML = '<tr><td colspan="5">Portfolio is empty.</td></tr>';
                // Also adjust SELL options to none
                refreshSellStockOptions([]);
            } else {
                const holdingsForSell = [];
                portfolio.forEach(stock => {
                    const row = portfolioTableBody.insertRow();
                    row.dataset.stockId = stock.stock_id || '';
                    const value = parseFloat(stock.current_total_value);
                    totalValue += value;
                    row.innerHTML = `
                        <td>${stock.stock_symbol}</td>
                        <td>${stock.stock_name}</td>
                        <td>${stock.current_quantity}</td>
                        <td>$${parseFloat(stock.current_price).toFixed(2)}</td>
                        <td>$${value.toFixed(2)}</td>
                    `;
                    // Keep for SELL filtering
                    holdingsForSell.push({
                        stock_id: stock.stock_id,
                        stock_symbol: stock.stock_symbol,
                        stock_name: stock.stock_name,
                    });
                });
                refreshSellStockOptions(holdingsForSell);
            }
            portfolioValueSpan.textContent = `$${totalValue.toFixed(2)}`;
        } catch (error) {
            console.error('Error loading portfolio:', error);
            portfolioTableBody.innerHTML = '<tr><td colspan="5">Failed to load portfolio.</td></tr>';
            refreshSellStockOptions([]);
        }
    }

    // Restrict SELL dropdown to currently held stocks
    function refreshSellStockOptions(holdings) { // Only allow selling held stocks
        const typeSelect = document.getElementById('type');
        const isSell = typeSelect && typeSelect.value === 'SELL';
        if (!stockSelect) return;

        // Always populate all stocks for BUY; restrict for SELL
        if (!isSell) {
            // populate all stocks from stocksData
            stockSelect.innerHTML = '<option value="">-- Select a Stock --</option>';
            stocksData.forEach(stock => {
                const option = new Option(`${stock.stock_symbol} (${stock.stock_name})`, stock.stock_id);
                stockSelect.add(option);
            });
            return;
        }

        stockSelect.innerHTML = '<option value="">-- Select a Stock to Sell --</option>';
        holdings.forEach(h => {
            const option = new Option(`${h.stock_symbol} (${h.stock_name})`, h.stock_id);
            stockSelect.add(option);
        });
        if (holdings.length === 0) {
            const opt = new Option('No holdings available', '');
            stockSelect.add(opt);
        }
    }

    // Toggle BUY/SELL affects stock options
    document.getElementById('type').addEventListener('change', () => { // Rebuild stock list when switching BUY/SELL
        // Re-render stock options based on current holdings in table
        const rows = Array.from(document.querySelectorAll('#portfolio-table tbody tr'));
        const holdings = rows
            .map(tr => {
                const symbol = tr.children[0]?.textContent;
                const name = tr.children[1]?.textContent;
                const qty = parseFloat(tr.children[2]?.textContent || '0');
                if (!symbol || qty <= 0) return null;
                const stock = stocksData.find(s => s.stock_symbol === symbol);
                return stock ? { stock_id: stock.stock_id, stock_symbol: stock.stock_symbol, stock_name: stock.stock_name } : null;
            })
            .filter(Boolean);
        refreshSellStockOptions(holdings);
    });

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
    if (!currentUserId) {
        window.location.href = '/';
        return;
    }
    // Show welcome name if available
    const username = localStorage.getItem('spm_username');
    if (username && welcomeUser) welcomeUser.textContent = `Welcome, ${username}`;
    populateStocks();
    loadPortfolio(currentUserId);
    loadTransactionHistory(currentUserId);
    updateAccountBalance(currentUserId, true);
}); // DOMContentLoaded end