# My Expense Tracker

A responsive personal finance dashboard built with plain HTML, CSS, and vanilla JavaScript. Track income and expenses, review monthly spending, and keep your transaction history in your browser.

## Features

- Dashboard totals for balance, income, expenses, and transaction count
- Add, edit, and delete transactions, with confirmation before deletion
- Income and expense categories, including optional descriptions
- Filter transactions by type and month; sort by newest or oldest
- Monthly income and expense summaries, plus spending totals by category
- Form validation for required fields, positive amounts, valid dates, and future dates
- Indian Rupee currency formatting
- Responsive layout for desktop and mobile
- Local Storage persistence; no account, backend, or external library required

## Project files

- `index.html` — Dashboard, transaction form, history, and spending chart markup.
- `style.css` — Layout, visual styling, and responsive behavior.
- `script.js` — Validation, transaction management, calculations, rendering, and persistence.

## Run locally

1. Open `index.html` directly in a modern browser, or open this folder in VS Code.
2. To use a local development server, start one for this folder (for example, with the Live Server extension) and open the local address it provides.
3. Add a transaction using the form. Use the month selector to view a different month.

No build step, installation, deployment, or internet connection is required.

## Data and privacy

Transactions are stored in the browser's Local Storage under the key `my-expense-tracker.transactions.v1`. They remain available after refreshing or reopening the app in the same browser profile. Data is local to that browser and device; it is not synchronized or backed up. Clearing browser site data removes it.

Use **Clear history** to remove all saved transactions, or delete an individual transaction from its row. Both actions ask for confirmation.

## Quick test checklist

- Add an income and an expense; verify the dashboard totals and monthly summaries update.
- Edit a transaction and confirm its amount and details are reflected in the totals.
- Filter by income or expenses, switch the month, and change the sort order.
- Refresh the page and confirm the transactions remain.
- Delete one transaction or clear the history and confirm the dashboard updates.
