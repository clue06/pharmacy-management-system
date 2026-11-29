# PharmaCare — Pharmacy Management System

A web-based **Pharmacy Management System** built purely with **HTML5, CSS3, and Vanilla JavaScript**. Designed to streamline day-to-day pharmacy workflows—including medicine inventory tracking, expiry alerts, Point of Sale (POS) billing, downloadable HTML receipts, prescription logging, supplier restocking, and CSV financial reporting—without requiring any backend server or external database. https://clue06.github.io/pharmacy-management-system/

---

## Key Features

- **Role-Based Authentication & Session Management:** Staff registration and login portal with **Admin** and **Pharmacist** demo access powered by `localStorage`.
  - **Admin** has full access: Dashboard, Medicine Inventory (including delete), Billing & POS, Prescriptions, Suppliers & Restock, Sales Reports & CSV export, and sample data reset.
  - **Pharmacist** focuses on counter operations: Dashboard, Medicine Inventory (add/edit, no delete), Billing & POS, and Prescriptions.
- **Real-Time Admin Dashboard:** Live KPI cards (Total Medicines, Low Stock Alerts, Expiring/Expired Items, Total Revenue), category stock distribution bar chart, priority alert feed, and recent invoice logs.
- **Medicine Inventory & Expiry Control:** Add, edit, delete (Admin), search, and filter medicines by category or health status with RegExp batch validation. Automatically flags low-stock items (`< 15 units`), near-expiry batches (`≤ 30 days`), and expired medicines.
- **Point of Sale (POS) & Downloadable Receipts:** Filterable medicine picker, cart `−`/`+` quantity steppers, automatic stock validation, expired-item blocking, clamped Discount & GST calculation, automatic inventory deduction, and downloadable HTML receipts.
- **Prescription & Customer Records:** Digital logbook linking patients, prescribing doctors, diagnoses, and prescribed medications.
- **Supplier Directory & Quick Restock:** Manage pharmaceutical distributors and restock existing inventory in a single click.
- **Sales Reports & CSV Export:** Searchable invoice archive with one-click `.csv` export for accounting or spreadsheet analysis.

---

## Project Structure

```text
pharmacy-management-system/
│
├── index.html          # Main application layout (Auth, Sidebar, Views & Modals)
├── README.md           # Project documentation
│
├── css/
│   └── style.css       # Responsive layout, CSS variables, status tags & transitions
│
└── js/
    ├── data.js         # localStorage state helpers & pre-loaded sample data
    ├── auth.js         # Login, staff registration, demo roles & view routing
    ├── inventory.js    # Medicine CRUD operations, search/filters & expiry logic
    ├── billing.js      # POS cart management, tax/discount math, stock deduction & receipts
    └── reports.js      # Dashboard KPIs, prescriptions, suppliers, restocking & CSV export
```

---

## How to Run Locally

1. Download or clone this repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/pharmacy-management-system.git
   ```
2. Navigate into the project folder:
   ```bash
   cd pharmacy-management-system
   ```
3. Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, Safari) — or use the **Live Server** extension in VS Code.
4. Click **Sign in as Admin** or **Sign in as Pharmacist** on the login screen to explore pre-loaded medicines, invoices, and alerts immediately.

---

## Deploying to GitHub Pages

1. Push this repository to GitHub (`main` branch).
2. Open your repository on GitHub and go to **Settings** → **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select the `main` branch and `/ (root)` folder, then click **Save**.
5. Your live site will be published within 1–2 minutes at `https://YOUR_USERNAME.github.io/pharmacy-management-system/`.

---

## Tech Stack

- **Frontend:** HTML5, CSS3 (Flexbox, Grid, Custom Properties, Responsive Media Queries)
- **Logic & State:** Vanilla JavaScript (`addEventListener`, RegExp Form Validation, Higher-Order Array Methods, `try/catch`)
- **Storage:** Browser `localStorage` API with JSON serialization (zero backend dependencies)

---

## Design & Persistence Notes

- All records (inventory, invoices, prescriptions, suppliers, and staff accounts) are stored locally in the browser's `localStorage` under `pms_*` keys, making this ideal for offline/single-terminal demos without a backend server.
- Because there is no server database, passwords are stored in plain `localStorage` for demonstration purposes rather than production authentication.
