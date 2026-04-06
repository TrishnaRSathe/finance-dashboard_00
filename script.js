let transactions = JSON.parse(localStorage.getItem("data")) || [
    { date: "2026-04-01", amount: 5000, category: "Salary", type: "income" },
    { date: "2026-04-02", amount: 1000, category: "Food", type: "expense" }
];

const roleSelect = document.getElementById("role");
const tableBody = document.getElementById("tableBody");
let chart;

// Update UI
function updateUI() {
    let income = 0, expense = 0;

    transactions.forEach(t => {
        if (t.type === "income") income += t.amount;
        else expense += t.amount;
    });

    document.getElementById("income").innerText = "Income: ₹" + income;
    document.getElementById("expense").innerText = "Expense: ₹" + expense;
    document.getElementById("balance").innerText = "Balance: ₹" + (income - expense);

    renderTable();
    showInsights();
    updateChart();
}

// Table
function renderTable() {
    tableBody.innerHTML = "";

    // 1. Capture all current filter/search/sort values
    const search = document.getElementById("search").value.toLowerCase().trim();
    const filterType = document.getElementById("filterType").value; // Gets "income", "expense", or ""
    const sort = document.getElementById("sort").value;
    const isAdmin = roleSelect.value === "admin";

    // 2. Combined Filter Logic: Matches Category AND Type
    let filtered = transactions.filter(t => {
        const matchesSearch = t.category.toLowerCase().includes(search);
        const matchesType = filterType === "" || t.type === filterType;
        return matchesSearch && matchesType;
    });

    // 3. Sort Logic
    if (sort === "amount") {
        filtered.sort((a, b) => b.amount - a.amount);
    } else if (sort === "date") {
        filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    // 4. Handle Empty State (Assignment Requirement #6)
    if (filtered.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No transactions found</td></tr>`;
        return;
    }

    // 5. Render Rows with Dynamic Action Column 
    filtered.forEach((t) => {
        const realIndex = transactions.indexOf(t);
        tableBody.innerHTML += `
        <tr>
            <td>${t.date}</td>
            <td style="color: ${t.type === 'income' ? '#4ade80' : '#fb7185'}; font-weight: bold;">
                ${t.type === 'income' ? '+' : '-'} ₹${t.amount}
            </td>
            <td style="text-transform: capitalize;">${t.category}</td>
            <td style="text-transform: capitalize;">${t.type}</td>
            <td>
            ${isAdmin ? `
            <button onclick="deleteTransaction(${realIndex})">Delete</button>
            ` : ""}
            </td>
        </tr>
        
        `;
    });
}
// Add Transaction
function addTransaction() {
    if (roleSelect.value !== "admin") {
        alert("Only admin can add transactions");
        return;
    }

    const amount = Number(document.getElementById("amount").value);
    const category = document.getElementById("category").value.toLowerCase();
    const type = document.getElementById("type").value;

    if (!amount || !category) {
        alert("Please fill all fields");
        return;
    }

    transactions.push({
        date: new Date().toISOString().split("T")[0],
        amount,
        category,
        type
    });

    localStorage.setItem("data", JSON.stringify(transactions));

    // Clear inputs
    document.getElementById("amount").value = "";
    document.getElementById("category").value = "";

    updateUI();
}
function deleteTransaction(index) {
    transactions.splice(index, 1);
    localStorage.setItem("data", JSON.stringify(transactions));
    updateUI();
}

function editTransaction(index) {
    const t = transactions[index];

    document.getElementById("amount").value = t.amount;
    document.getElementById("category").value = t.category;
    document.getElementById("type").value = t.type;

    deleteTransaction(index); // remove old
}

// Insights
function showInsights() {
    let categories = {};

    transactions.forEach(t => {
        if (t.type === "expense") {
            categories[t.category] =
                (categories[t.category] || 0) + t.amount;
        }
    });

    let maxCategory = "None";
    let maxValue = 0;

    for (let cat in categories) {
        if (categories[cat] > maxValue) {
            maxValue = categories[cat];
            maxCategory = cat;
        }
    }

    const totalExpense = Object.values(categories).reduce((a, b) => a + b, 0);
    const percentage = totalExpense
        ? ((maxValue / totalExpense) * 100).toFixed(1)
        : 0;

    document.getElementById("insights").innerHTML = `
        <h3>Insights</h3>
        <p>Highest spending category: <b>${maxCategory}</b></p>
        <p>You spent ${percentage}% on it</p>
    `;
}

// Chart
let lineChart; 

function updateChart() {
    
    let categoryData = {};
    transactions.forEach(t => {
        if (t.type === "expense") {
            categoryData[t.category] = (categoryData[t.category] || 0) + t.amount;
        }
    });

    if (chart) chart.destroy();
    chart = new Chart(document.getElementById("chart"), {
        type: "pie",
        data: {
            labels: Object.keys(categoryData),
            datasets: [{ 
                data: Object.values(categoryData),
                backgroundColor: ['#6366f1', '#f43f5e', '#ec4899', '#f59e0b', '#10b981'] 
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: 'white' } } } // Better for Dark Mode
        }
    });

// LINE CHART
    updateLineChart();
}

function updateLineChart() {

    const sortedTransactions = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    let runningBalance = 0;
    const labels = sortedTransactions.map(t => t.date);
    const balanceData = sortedTransactions.map(t => {
        if (t.type === "income") runningBalance += t.amount;
        else runningBalance -= t.amount;
        return runningBalance;
    });

    const ctxLine = document.getElementById("lineChart").getContext("2d");
    if (lineChart) lineChart.destroy();

    lineChart = new Chart(ctxLine, {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: "Balance Trend (₹)",
                data: balanceData,
                borderColor: "#60a5fa",
                backgroundColor: "rgba(96, 165, 250, 0.2)",
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { ticks: { color: 'white' } },
                y: { ticks: { color: 'white' }, beginAtZero: false }
            },
            plugins: { legend: { labels: { color: 'white' } } }
        }
    });
}

// Events
document.getElementById("search").addEventListener("input", renderTable);
document.getElementById("sort").addEventListener("change", renderTable);

roleSelect.addEventListener("change", () => {
    document.getElementById("formSection").style.display =
        roleSelect.value === "admin" ? "block" : "none";
});

// Init
updateUI();