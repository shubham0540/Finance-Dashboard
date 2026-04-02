# Finance Dashboard UI

A simple React finance dashboard implementing the assignment requirements. Built with Vite + React using local mock data and frontend state management.

## Features

- Dashboard overview cards: Total Balance, Income, Expenses
- Trend visualization by month (simple column representation)
- Categorical visualization of spending breakdown
- Transactions table with filtering, sorting, and search
- Role simulation:
  - `viewer`: read-only
  - `admin`: add and delete transactions
- Insights section (highest spend category, monthly comparison, transaction count)
- Handles empty results gracefully
- Responsive CSS layout with clean modern style

## Optional enhancements included

- Dark mode / light mode toggle
- LocalStorage persistence for transactions and theme
- CSV export of transaction history
- Mock API integration (button to fetch from a JSON endpoint)
- Animations for cards and table rows
- Recharts visualizations (Area chart + Pie chart)

## Setup

```bash
cd c:\Users\shubh\OneDrive\Desktop\zorvyn
npm install
npm run dev
```

Open the displayed local URL in a browser.

## State management

Uses React `useState` and `useMemo` for derived state:
- transactions array state
- role state
- filters (`query`, `filterType`, `sortField`, `sortDirection`)
- computed summaries for dashboard and charts

## Code structure

- `index.html`: basic entry point
- `src/main.jsx`: React entry
- `src/App.jsx`: main dashboard UI
- `src/data.js`: mock transactions
- `src/styles.css`: component and layout styles

## Notes

- You can try viewer/admin switching in the top-right role dropdown.
- Viewer: read-only mode.
- Admin: add, edit, and delete transactions; edited data is saved to localStorage.
- Sort amount asc/desc and category/type filtering are fully supported.
- Mock API endpoint fetch and CSV export are available.
- The app does not require backend.
