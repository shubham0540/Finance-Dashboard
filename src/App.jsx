import { useEffect, useMemo, useState } from 'react';
import { AreaChart, Area, PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { initialTransactions } from './data';

const roleOptions = ['viewer', 'admin'];
const themeKey = 'finance-dashboard-theme';
const txKey = 'finance-dashboard-tx';

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);

const groupByMonth = (transactions) => {
  const totals = {};
  transactions.forEach((tx) => {
    const month = tx.date.slice(0, 7);
    totals[month] = (totals[month] || 0) + tx.amount;
  });
  return Object.entries(totals)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, value]) => ({ month, value }));
};

const categoryBreakdown = (transactions) => {
  const totals = {};
  transactions.forEach((tx) => {
    if (tx.amount < 0) {
      totals[tx.category] = (totals[tx.category] || 0) + -tx.amount;
    }
  });
  return Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .map(([category, value]) => ({ category, value }));
};

const COLORS = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#6b7280'];

function App() {
  const [role, setRole] = useState('viewer');
  const [transactions, setTransactions] = useState([]);
  const [sortField, setSortField] = useState('date');
  const [sortDirection, setSortDirection] = useState('desc');
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [newTx, setNewTx] = useState({ date: '', description: '', category: '', amount: '', type: 'expense' });
  const [editingId, setEditingId] = useState(null);
  const [editingFields, setEditingFields] = useState({ date: '', description: '', category: '', amount: '', type: 'expense' });
  const [darkMode, setDarkMode] = useState(false);
  const [status, setStatus] = useState('Ready.');

  useEffect(() => {
    const storedTx = localStorage.getItem(txKey);
    if (storedTx) {
      try {
        setTransactions(JSON.parse(storedTx));
      } catch {
        setTransactions(initialTransactions);
      }
    } else {
      setTransactions(initialTransactions);
    }

    const storedTheme = localStorage.getItem(themeKey);
    if (storedTheme === 'dark') {
      setDarkMode(true);
      document.body.classList.add('dark-mode');
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(txKey, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(themeKey, darkMode ? 'dark' : 'light');
    document.body.classList.toggle('dark-mode', darkMode);
  }, [darkMode]);

  const fetchMockData = async () => {
    setStatus('Loading mock transactions...');
    try {
      const response = await fetch('https://mocki.io/v1/0a73d1f6-32d4-4f88-a135-c6d8b3b8b37c');
      const data = await response.json();
      if (Array.isArray(data)) {
        setTransactions(data);
        setStatus('Mock data loaded successfully.');
      } else {
        setStatus('Mock data format unexpected.');
      }
    } catch (err) {
      setStatus('Failed to fetch mock data.');
    }
  };

  const summary = useMemo(() => {
    const income = transactions.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expenses = transactions.filter((t) => t.type === 'expense').reduce((sum, t) => sum + -t.amount, 0);
    const balance = income - expenses;
    return { income, expenses, balance };
  }, [transactions]);

  const filtered = useMemo(() => {
    const searchMatched = transactions.filter((tx) => {
      const matchType = filterType === 'all' || tx.type === filterType;
      const matchQuery = [tx.description, tx.category, tx.date].some((field) =>
        field.toLowerCase().includes(query.toLowerCase())
      );
      return matchType && matchQuery;
    });

    const sorted = [...searchMatched].sort((a, b) => {
      if (sortField === 'amount') {
        return sortDirection === 'asc' ? a.amount - b.amount : b.amount - a.amount;
      }
      if (sortField === 'date') {
        return sortDirection === 'asc'
          ? new Date(a.date) - new Date(b.date)
          : new Date(b.date) - new Date(a.date);
      }
      return 0;
    });

    return sorted;
  }, [transactions, filterType, query, sortField, sortDirection]);

  const monthSeries = useMemo(() => groupByMonth(transactions), [transactions]);
  const breakdown = useMemo(() => categoryBreakdown(transactions), [transactions]);
  const highestCategory = breakdown[0];
  const monthlyCompared = monthSeries.length > 1 ? monthSeries[monthSeries.length - 1].value - monthSeries[monthSeries.length - 2].value : 0;

  const handleAdd = (e) => {
    e.preventDefault();
    const amount = Number(newTx.amount);
    if (!newTx.date || !newTx.description || isNaN(amount) || !newTx.category) return;
    const tx = {
      id: transactions.length ? Math.max(...transactions.map((t) => t.id)) + 1 : 1,
      date: newTx.date,
      description: newTx.description,
      category: newTx.category,
      amount: newTx.type === 'expense' ? -Math.abs(amount) : Math.abs(amount),
      type: newTx.type,
    };
    setTransactions((prev) => [tx, ...prev]);
    setNewTx({ date: '', description: '', category: '', amount: '', type: 'expense' });
  };

  const handleDelete = (id) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const handleStartEdit = (tx) => {
    setEditingId(tx.id);
    setEditingFields({
      date: tx.date,
      description: tx.description,
      category: tx.category,
      amount: String(Math.abs(tx.amount)),
      type: tx.type,
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingFields({ date: '', description: '', category: '', amount: '', type: 'expense' });
  };

  const handleSaveEdit = (id) => {
    const amount = Number(editingFields.amount);
    if (!editingFields.date || !editingFields.description || isNaN(amount) || !editingFields.category) return;

    setTransactions((prev) =>
      prev.map((tx) => {
        if (tx.id !== id) return tx;
        return {
          ...tx,
          date: editingFields.date,
          description: editingFields.description,
          category: editingFields.category,
          type: editingFields.type,
          amount: editingFields.type === 'expense' ? -Math.abs(amount) : Math.abs(amount),
        };
      })
    );
    setEditingId(null);
  };

  const exportCSV = () => {
    const rows = [['Date', 'Description', 'Category', 'Type', 'Amount'], ...transactions.map((t) => [t.date, t.description, t.category, t.type, t.amount.toString()])];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(href);
  };

  const trendData = monthSeries.map((m) => ({ month: m.month, Adjustment: Number(m.value.toFixed(2)) }));

  return (
    <div className={`app-container ${darkMode ? 'dark' : 'light'}`}>
      <header>
        <h1>Finance Dashboard</h1>
        <div className="role-switcher">
          <label>Role:</label>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {roleOptions.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <span className={role === 'admin' ? 'badge admin' : 'badge viewer'}>{role.toUpperCase()}</span>
          <button className="secondary" onClick={() => setDarkMode((m) => !m)}>
            {darkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </header>

      <section className="summary-grid">
        <article className="card animated-card">
          <h3>Total Balance</h3>
          <p>{formatCurrency(summary.balance)}</p>
        </article>
        <article className="card animated-card">
          <h3>Total Income</h3>
          <p className="income">{formatCurrency(summary.income)}</p>
        </article>
        <article className="card animated-card">
          <h3>Total Expenses</h3>
          <p className="expense">{formatCurrency(summary.expenses)}</p>
        </article>
      </section>

      <section className="visualizations">
        <div className="viz-card">
          <h3>Monthly Trend</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trendData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorAdj" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.7} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Area type="monotone" dataKey="Adjustment" stroke="#2563eb" fillOpacity={1} fill="url(#colorAdj)" isAnimationActive={true} animationDuration={1200} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="viz-card">
          <h3>Spending Breakdown</h3>
          {breakdown.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Pie data={breakdown} dataKey="value" nameKey="category" cx="50%" cy="50%" outerRadius={80} label>
                  {breakdown.map((entry, index) => (
                    <Cell key={`cell-${entry.category}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p>No expense data to show.</p>
          )}
        </div>
      </section>

      <section className="insights">
        <h2>Insights</h2>
        <div className="insight-grid">
          <div className="insight-card">
            <h4>Highest Spending Category</h4>
            <p>{highestCategory ? `${highestCategory.category} (${formatCurrency(highestCategory.value)})` : 'No data'}</p>
          </div>
          <div className="insight-card">
            <h4>Monthly Comparison</h4>
            <p>{monthlyCompared >= 0 ? '+' : ''}{formatCurrency(monthlyCompared)} vs previous</p>
          </div>
          <div className="insight-card">
            <h4>Transactions</h4>
            <p>{transactions.length} records</p>
          </div>
        </div>
      </section>

      <section className="transactions">
        <h2>Transactions</h2>

        <div className="transactions-controls">
          <div className="filter-row">
            <label>Search:</label>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="description, category or date"
            />
            <label>Type:</label>
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
              <option value="all">All</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <label>Sort:</label>
            <select value={sortField} onChange={(e) => setSortField(e.target.value)}>
              <option value="date">Date</option>
              <option value="amount">Amount</option>
            </select>
            <button onClick={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))} className="secondary">
              {sortDirection === 'asc' ? 'Asc' : 'Desc'}
            </button>
            <button onClick={fetchMockData} className="secondary">Fetch Mock API</button>
            <button onClick={exportCSV} className="secondary">Export CSV</button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">No transactions found.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Type</th>
                <th>Amount</th>
                {role === 'admin' && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id} className="fade-row">
                  {editingId === t.id ? (
                    <>
                      <td>
                        <input type="date" value={editingFields.date} onChange={(e) => setEditingFields((prev) => ({ ...prev, date: e.target.value }))} />
                      </td>
                      <td>
                        <input value={editingFields.description} onChange={(e) => setEditingFields((prev) => ({ ...prev, description: e.target.value }))} />
                      </td>
                      <td>
                        <input value={editingFields.category} onChange={(e) => setEditingFields((prev) => ({ ...prev, category: e.target.value }))} />
                      </td>
                      <td>
                        <select value={editingFields.type} onChange={(e) => setEditingFields((prev) => ({ ...prev, type: e.target.value }))}>
                          <option value="expense">Expense</option>
                          <option value="income">Income</option>
                        </select>
                      </td>
                      <td>
                        <input type="number" value={editingFields.amount} onChange={(e) => setEditingFields((prev) => ({ ...prev, amount: e.target.value }))} />
                      </td>
                      <td>
                        <button className="secondary" onClick={() => handleSaveEdit(t.id)}>Save</button>
                        <button className="secondary" onClick={handleCancelEdit}>Cancel</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{t.date}</td>
                      <td>{t.description}</td>
                      <td>{t.category}</td>
                      <td>{t.type}</td>
                      <td className={t.amount >= 0 ? 'income' : 'expense'}>{formatCurrency(t.amount)}</td>
                      {role === 'admin' && (
                        <td>
                          <button className="secondary" onClick={() => handleStartEdit(t)}>Edit</button> 
                          <button className="delete" onClick={() => handleDelete(t.id)}>Delete</button>
                        </td>
                      )}
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {role === 'admin' && (
          <form className="add-form" onSubmit={handleAdd}>
            <h3>Add Transaction</h3>
            <div className="form-grid">
              <input
                type="date"
                value={newTx.date}
                onChange={(e) => setNewTx((prev) => ({ ...prev, date: e.target.value }))}
                required
              />
              <input
                placeholder="Description"
                value={newTx.description}
                onChange={(e) => setNewTx((prev) => ({ ...prev, description: e.target.value }))}
                required
              />
              <input
                placeholder="Category"
                value={newTx.category}
                onChange={(e) => setNewTx((prev) => ({ ...prev, category: e.target.value }))}
                required
              />
              <input
                type="number"
                placeholder="Amount"
                value={newTx.amount}
                onChange={(e) => setNewTx((prev) => ({ ...prev, amount: e.target.value }))}
                required
              />
              <select
                value={newTx.type}
                onChange={(e) => setNewTx((prev) => ({ ...prev, type: e.target.value }))}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <button type="submit">Add Transaction</button>
          </form>
        )}

        <p className="status">{status}</p>
      </section>

      <footer>
        <small>Built as a demonstration finance dashboard with role-based view and admin actions.</small>
      </footer>
    </div>
  );
}

export default App;
