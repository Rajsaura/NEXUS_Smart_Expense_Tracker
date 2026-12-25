# Smart Expense Tracker

> **Intelligent Personal Expense Management System** — a full-stack web application built with **React**, **Node.js**, **Express**, and **MongoDB Atlas**, featuring **OCR receipt scanning**, **smart auto-categorization**, **end-of-month spending prediction**, **recurring bills**, **dark mode**, and **CSV / PDF monthly reports** — architected for seamless future Machine Learning integration. 

DEMO:- https://nexus-smart-expense-tracker.pages.dev/

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0f172a)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_4-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_/_Mongoose_9-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Tesseract.js](https://img.shields.io/badge/OCR-Tesseract.js_7-0d9488?style=flat-square)
![jsPDF](https://img.shields.io/badge/Reports-CSV_%2B_jsPDF-0f172a?style=flat-square)
![JWT](https://img.shields.io/badge/Auth-JWT_%2B_bcryptjs-10b981?style=flat-square)

---

## Table of Contents

1. [Overview](#1-overview)
2. [Key Features](#2-key-features)
3. [Tech Stack](#3-tech-stack)
4. [Folder Structure](#4-folder-structure)
5. [Architecture & Data Flow](#5-architecture--data-flow)
6. [API Endpoints Reference](#6-api-endpoints-reference)
7. [Getting Started (Local Setup)](#7-getting-started-local-setup)
8. [Deployment](#8-deployment)
9. [Smart Layer & OCR Details](#9-smart-layer--ocr-details)
10. [Future Scope](#10-future-scope)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. Overview

**Smart Expense Tracker** helps students and individuals log daily expenses in Indian Rupees (`₹`), scan paper receipts directly in the browser, manage fixed monthly bills, visualize spending patterns, forecast end-of-month expenses, and export clean CSV/PDF reports. It follows a clean separation of concerns across a RESTful Express backend, MongoDB Atlas database, responsive light/dark React dashboard, and modular smart utilities ready for a future Python/Scikit-learn microservice.

---

## 2. Key Features

- **User Authentication & Security**
  - Register & login with **JWT (7-day expiry)** and **bcryptjs** password hashing (automatic Mongoose `pre('save')` hook).
  - Password field excluded by default (`select: false`) and never returned in API responses.
  - Protected backend routes (`authMiddleware.js`) and frontend route guard (`ProtectedRoute` in `App.jsx`).
  - Axios interceptor attaching `Authorization: Bearer <token>` and redirecting on expired `401` tokens.
- **Expense CRUD, Search, Date Range & Sorting**
  - Add, edit, and delete expenses across 6 categories: `Food`, `Travel`, `Shopping`, `Education`, `Bills`, `Other`.
  - Month selector (`YYYY-MM`), live title search, category filter, **From Date / To Date** filters, **Sort by** (`Newest First`, `Oldest First`, `Highest Amount`, `Lowest Amount`), and **Reset Filters**.
  - Inline two-click delete confirmation; responsive desktop table and mobile stacked cards.
- **Recurring Monthly Bills**
  - Save fixed monthly expenses (Rent, WiFi, Gym, Netflix, etc.) with day-of-month (`1–28`).
  - Log any recurring bill into the active month with **one click (`Log Now`)**, showing a **`Logged`** status badge and total fixed-bill sum.
- **Monthly Budget Management & Warnings**
  - Inline-editable **Monthly Budget** card (`PUT /api/auth/budget`, default `₹25,000`).
  - Live **Total Spent** progress bar and **Remaining Balance** card highlighting in red with an overspent alert banner when exceeded.
- **Interactive Data Visualizations (Recharts)**
  - **Category-wise Doughnut Chart** with percentage legend and custom `₹` tooltip.
  - **6-Month Spending Trend Bar Chart** powered by MongoDB aggregation pipelines.
  - Adapts dynamically between Light and Dark modes.
- **Receipt Scanner (Client-Side OCR)**
  - Upload any receipt photo (`image/*`) directly inside **Add Expense**.
  - Runs an **HTML5 Canvas preprocessing pipeline** (upscaling, grayscale, contrast stretch, 3×3 blur, adaptive local thresholding, white quiet-zone padding) before **Tesseract.js (`PSM 6`)**.
  - Automatically extracts **merchant title**, **`TOTAL` amount**, **date**, and **category suggestion**, always letting the user review/edit before saving.
  - Lazy-loaded via dynamic `import()` so initial page load stays fast.
- **Smart Auto-Categorization**
  - Suggests and selects the matching category in real time as you type (e.g., `"Dominos Pizza"` → `Food`, `"Metro card recharge"` → `Travel`).
  - Displays a subtle **`Auto-suggested`** badge with matched-keyword tooltip while respecting manual user overrides.
- **Smart Insights, Spending Alerts & Prediction**
  - Prioritized alerts (`critical`, `warning`, `info`, `success`): budget exceeded, 80% warning, any single category > 40% of monthly budget, top category summary, and positive feedback when spending is under control.
  - **End-of-Month Projection** using daily run-rate (`totalSpent / daysElapsed * totalDaysInMonth`) with over-budget warning, plus **Historical Trend Estimate** from previous active months.
- **CSV & Styled PDF Reports**
  - **Export CSV:** downloads currently filtered/sorted expenses as `expenses-YYYY-MM.csv` with RFC-4180 escaping, formula-injection safety, and UTF-8 BOM for clean `₹` rendering in Excel/Google Sheets.
  - **Export PDF:** generates a dark-navy & teal styled **`expense-report-YYYY-MM.pdf`** with a 4-card summary box, category breakdown table, itemized expenses table, and page-numbered footer (lazy-loaded `jspdf` + `jspdf-autotable`).
- **Light / Dark Mode**
  - `Sun` / `Moon` toggle in the Navbar and auth pages, persisted in `localStorage` with zero white-flash reload script in `index.html`.
- **Fail-Fast Database Diagnostics**
  - Actionable startup hints for missing/placeholder `MONGO_URI`, bad credentials, hostname errors, or Atlas IP-whitelist blocks.
  - Returns **HTTP `503`** immediately when MongoDB is disconnected instead of hanging for 10 seconds.

---

## 3. Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), React Router 7, Axios, Recharts, Lucide React |
| **Backend** | Node.js, Express.js 4, CORS, dotenv, nodemon (dev) |
| **Database** | MongoDB Atlas, Mongoose 9 (schema validation, compound indexes, aggregation pipelines) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, scoped per-user CRUD queries |
| **Smart & OCR Layer** | `tesseract.js` v7 + HTML5 Canvas preprocessing, rule-based keyword categorizer, heuristic insights & run-rate forecaster *(ready for future **Python / Scikit-learn** microservice)* |
| **Reports** | RFC-4180 CSV exporter, `jspdf` + `jspdf-autotable` |
| **Hosting** | MongoDB Atlas (DB) • Render (Backend API) • Cloudflare Pages (Frontend) |

---

## 4. Folder Structure

```text
smart-expense-tracker/
├── .gitignore                          # Excludes node_modules, .env secrets, build outputs
├── README.md                           # Project documentation (this file)
├── backend/
│   ├── config/
│   │   └── db.js                       # Mongoose connection helper with Atlas error hints
│   ├── middleware/
│   │   └── authMiddleware.js           # Verifies JWT Bearer token & attaches req.user
│   ├── models/
│   │   ├── User.js                     # User schema, bcrypt pre-save hook & matchPassword()
│   │   ├── Expense.js                  # Expense schema, category enum & { user, date } index
│   │   └── RecurringExpense.js         # Fixed monthly bill schema (dayOfMonth 1–28)
│   ├── routes/
│   │   ├── authRoutes.js               # POST /register, POST /login, PUT /budget
│   │   ├── expenseRoutes.js            # Expense CRUD + /summary MongoDB aggregation
│   │   └── recurringRoutes.js          # Recurring bills CRUD + POST /:id/log-now
│   ├── .env.example                    # Safe environment variable template
│   ├── package.json                    # Backend dependencies & start/dev scripts
│   └── server.js                       # Express app, DB guard (503), routes & error handler
└── frontend/
    ├── index.html                      # App shell, Inter font & no-flash dark mode script
    ├── vite.config.js                  # Vite + React + Tailwind v4 configuration
    ├── package.json                    # Frontend dependencies & build/dev scripts
    └── src/
        ├── components/
        │   ├── Navbar.jsx              # Branding, greeting, month picker, theme toggle & logout
        │   ├── ExpenseForm.jsx         # Add/Edit form, auto-categorizer badge & Scan Receipt OCR
        │   ├── ExpenseList.jsx         # Search, category/date filters, sort, CSV & PDF export
        │   ├── SummaryCharts.jsx       # Theme-aware Recharts Doughnut & 6-month Bar chart
        │   ├── SmartInsights.jsx       # Spending forecast banner & prioritized alerts card
        │   └── RecurringExpenses.jsx   # Fixed monthly bills manager with one-click Log Now
        ├── pages/
        │   ├── Login.jsx               # Centered login card with theme toggle & validation
        │   ├── Register.jsx            # Account registration card (with optional budget)
        │   └── Dashboard.jsx           # Main view connecting cards, form, insights, charts & bills
        ├── services/
        │   └── api.js                  # Axios client with JWT & 401 interceptors
        ├── utils/
        │   ├── categorizer.js          # Word-boundary keyword engine + ML microservice adapter
        │   ├── insights.js             # Alert generator & predictMonthlySpending() forecaster
        │   ├── receiptScanner.js       # Canvas preprocessing + Tesseract.js worker (PSM 6)
        │   ├── receiptParser.js        # Title, TOTAL decimal amount & date parser for OCR text
        │   ├── pdfReport.js            # Dark-navy & teal styled PDF generator (jsPDF)
        │   └── formatters.js           # INR (₹) formatters, light/dark badges & date helpers
        ├── App.jsx                     # Router setup, auth/theme state & ProtectedRoute
        ├── index.css                   # Tailwind v4 import, class dark variant & focus styles
        └── main.jsx                    # React DOM entry point
```

---

## 5. Architecture & Data Flow

```text
+--------+      HTTPS / HTTP      +------------------------------+
|  User  | ---------------------> |    React + Vite Frontend     |
+--------+                        |  (Cloudflare Pages / :5173)  |
                                  |                              |
                                  |  • ExpenseForm.jsx           |
                                  |    ├─> receiptScanner.js     |  (Canvas + Tesseract.js, local)
                                  |    ├─> receiptParser.js      |
                                  |    └─> categorizer.js -------+--(optional VITE_ML_API_URL)--> [ Future Python / Scikit-learn ]
                                  |  • SmartInsights.jsx         |                                [   Flask/FastAPI Microservice ]
                                  |    └─> insights.js           |                                [        POST /categorize      ]
                                  |  • ExpenseList.jsx           |
                                  |    └─> CSV / pdfReport.js    |  (Client-side export)
                                  |  • SummaryCharts.jsx         |
                                  |  • RecurringExpenses.jsx     |
                                  |  • services/api.js           |
                                  +--------------+---------------+
                                                 |
                                                 | Axios REST + JWT Bearer Token
                                                 v
                                  +------------------------------+
                                  |      Express.js Backend      |
                                  |       (Render / :5000)       |
                                  |                              |
                                  |  1. CORS & JSON Parser       |
                                  |  2. requireDbConnection      |---> HTTP 503 if DB offline
                                  |  3. authMiddleware.js        |---> HTTP 401 if invalid JWT
                                  |  4. authRoutes.js            |
                                  |  5. expenseRoutes.js         |
                                  |  6. recurringRoutes.js       |
                                  +--------------+---------------+
                                                 |
                                                 | Mongoose ODM
                                                 v
                                  +------------------------------+
                                  |        MongoDB Atlas         |
                                  | (users, expenses, recurring) |
                                  +------------------------------+
```

---

## 6. API Endpoints Reference

Base URL: `http://localhost:5000` *(or your deployed Render URL)*

### Health & Root

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Basic API welcome and running status |
| `GET` | `/api/health` | Public | Returns server status, live DB state (`connected` / `disconnected`), and timestamp |

### Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Registers a new user (`name`, `email`, `password`, optional `monthlyBudget`), hashes password, returns `{ token, user }` |
| `POST` | `/api/auth/login` | Public | Validates credentials and returns `{ token, user }` |
| `PUT` | `/api/auth/budget` | JWT Required | Updates the logged-in user's `monthlyBudget` |

### Expenses (`/api/expenses`) — All Protected

Pass header: `Authorization: Bearer <your_jwt_token>`

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/expenses` | JWT Required | Lists user's expenses (newest first). Supports optional `?month=YYYY-MM`, `?category=Food`, `?search=text` |
| `POST` | `/api/expenses` | JWT Required | Creates a new expense (`title`, `amount`, `category`, optional `date`) owned by the authenticated user |
| `PUT` | `/api/expenses/:id` | JWT Required | Updates an existing expense (strictly scoped to the owning user) |
| `DELETE` | `/api/expenses/:id` | JWT Required | Deletes an expense (strictly scoped to the owning user) |
| `GET` | `/api/expenses/summary` | JWT Required | Returns monthly `totalSpent`, `monthlyBudget`, `remainingBudget`, `isOverBudget`, `percentUsed`, `categoryBreakdown`, and `monthlyTrend` (last 6 months). Optional `?month=YYYY-MM` |

> **Route-ordering note:** `GET /api/expenses/summary` is registered **before** `/:id` inside `expenseRoutes.js` so Express never treats `"summary"` as a MongoDB ObjectId.

### Recurring Expenses (`/api/recurring`) — All Protected

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/recurring` | JWT Required | Lists all recurring bill templates sorted by `dayOfMonth` |
| `POST` | `/api/recurring` | JWT Required | Creates a recurring bill (`title`, `amount`, `category`, `dayOfMonth` `1–28`) |
| `POST` | `/api/recurring/:id/log-now` | JWT Required | Creates a real `Expense` for `{ month: "YYYY-MM" }` (defaults to current month) and updates `lastAddedMonth` |
| `DELETE` | `/api/recurring/:id` | JWT Required | Deletes a recurring bill template (strictly scoped to the owning user) |

---

## 7. Getting Started (Local Setup)

### Prerequisites
- **Node.js** (v18+ recommended; tested on v24)
- **npm**
- A free **[MongoDB Atlas](https://cloud.mongodb.com/)** cluster

### Step 1: Clone & Install Dependencies

```bash
git clone <your-repo-url>
cd smart-expense-tracker

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Step 2: Set Up MongoDB Atlas

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com/) and create a free cluster.
2. Under **Security → Database Access**, create a database user with **Read and write to any database** permission and note its username and password.
3. Under **Security → Network Access**, click **Add IP Address** → **Allow Access From Anywhere (`0.0.0.0/0`)** → **Confirm** *(for local dev / Render)*.
4. Under **Clusters → Connect → Drivers (Node.js)**, copy your `mongodb+srv://...` connection string.

### Step 3: Configure `backend/.env`

```powershell
# PowerShell (Windows)
cd smart-expense-tracker\backend
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cd smart-expense-tracker/backend
cp .env.example .env
```

Edit `backend/.env` with your real values *(never commit `.env` to Git)*:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/smart-expense-tracker?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_string
CLIENT_URL=http://localhost:5173
```

> If your database password contains special characters (`@`, `#`, `:`, `/`, `?`, `%`), **URL-encode** them in `MONGO_URI` (e.g., `@` → `%40`).

### Step 4: Run Both Servers

Open **two terminals**:

**Terminal 1 — Backend (`http://localhost:5000`):**
```bash
cd smart-expense-tracker/backend
npm run dev
```

Verify database status at `http://localhost:5000/api/health`:
```json
{
  "status": "ok",
  "database": "connected"
}
```

**Terminal 2 — Frontend (`http://localhost:5173`):**
```bash
cd smart-expense-tracker/frontend
npm run dev
```

Open **`http://localhost:5173`**, register an account, and start logging expenses!

### Production Frontend Build
```bash
cd smart-expense-tracker/frontend
npm run build
```

---

## 8. Deployment

This project is deployed using a free-tier cloud stack:

| Service | Component | Required Env Variables |
| --- | --- | --- |
| **MongoDB Atlas** | Managed database | Network Access: `0.0.0.0/0` (or Render outbound IPs) |
| **Render** | Node.js / Express backend (`backend/`) | `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your Cloudflare Pages URL) |
| **Cloudflare Pages** | Vite React frontend (`frontend/` → `dist/`) | `VITE_API_URL` (`https://<your-render-app>.onrender.com/api`) |

Pushing to GitHub automatically redeploys both Render and Cloudflare Pages.

---

## 9. Smart Layer & OCR Details

### Auto-Categorization (`frontend/src/utils/categorizer.js`)
- Maps curated keyword sets for **`Food`**, **`Travel`**, **`Shopping`**, **`Education`**, and **`Bills`** (including everyday Indian student/lifestyle terms like `zomato`, `swiggy`, `chai`, `metro`, `irctc`, `rapido`, `myntra`, `xerox`, `hostel`, `jio`, etc.).
- **Word-boundary regex (`\bkeyword\b`):** Prevents false positives such as `"pen"` matching `"spent"` or `"bus"` matching `"business"`.
- **Multi-signal tie-breaking:** (1) Highest keyword hit count → (2) Earliest keyword position (e.g., `"Metro card recharge"` → `Travel` via `"metro"`) → (3) Longest keyword.
- **ML-ready contract:** Returns `{ category, confidence, matchedKeyword, source }` and provides `predictCategoryWithFallback(title)` for plugging in a Flask/FastAPI model via `VITE_ML_API_URL`.

### Receipt OCR Pipeline (`receiptScanner.js` + `receiptParser.js`)
1. **Upscaling:** Scales small images `2x–3x` (width `< 1200px`, capped at `2600px`) to thicken pixelated/dot-matrix strokes.
2. **Grayscale + Contrast Stretch:** 2nd–98th percentile stretch turns faded thermal paper bright white.
3. **3×3 Weighted Blur:** Gently merges disconnected pin gaps in dot-matrix fonts.
4. **Adaptive Local Thresholding (Bradley–Roth integral image):** Binarizes ink cleanly even under uneven phone-camera shadows.
5. **Quiet White Margin (`16px`) + Tesseract `PSM 6` (`SINGLE_BLOCK`):** Ideal for receipt layouts; worker is always terminated in `finally`.
6. **Parser (`receiptParser.js`):** Strips noise/metadata lines (`TRANS`, `MCC`, `PAYMENT`, `SUBTOTAL`, `TAX`, `THANK YOU`, dates/times) for **title**, and strictly prioritizes decimal amounts on the **`TOTAL`** line (handling OCR quirks like `2898,08` → `2898.08`).

### Smart Insights & Spending Prediction (`frontend/src/utils/insights.js`)
Analyzes `/api/expenses/summary` and sorts insights by priority (`critical` → `warning` → `info` → `success`):

| Priority | Rule | Example Trigger |
| --- | --- | --- |
| `critical` | Budget limit exceeded | `totalSpent > monthlyBudget` |
| `warning` | Approaching monthly limit | `percentUsed >= 80%` (and `<= 100%`) |
| `warning` | High single-category spend | Any category (e.g., Food) `> 40%` of monthly budget |
| `info` | Top category highlight | Shows highest spending category and transaction count |
| `info` | Uncategorized nudge / zero budget | `"Other"` `>= 30%` of total spent, or `monthlyBudget === 0` |
| `success` | Well under control | `percentUsed < 60%` and no single category `> 40%` |

**Prediction (`predictMonthlySpending`):**
- For the current month: `projectedSpend = (totalSpent / daysElapsed) * totalDaysInMonth`, flagging a warning if on pace to exceed the monthly budget.
- For trend context: averages all non-zero **previous** months from `monthlyTrend`.

---

## 10. Future Scope

- **ML Categorization Microservice:** Train a **Python / Scikit-learn Random Forest** (or TF-IDF + Logistic Regression) classifier on historical expense titles, serve via **FastAPI / Flask**, and connect through `VITE_ML_API_URL` in `categorizer.js`.
- **Automated Recurring Bill Cron:** Automatically log due recurring bills on their scheduled `dayOfMonth` via a scheduled backend job (with email/push reminders).
- **Multi-Currency & Split Expenses:** Support additional currencies and shared group/roommate expense splitting.
- **Enhanced OCR (Cloud Vision Fallback):** Optional server-side AI vision fallback for heavily crumpled or handwritten receipts.
- **Category-Wise Monthly Budgets:** Let users set custom percentage or `₹` caps per category (e.g., Food ≤ ₹6,000).

---

## 11. Troubleshooting

| Symptom / Error | Likely Cause | Fix |
| --- | --- | --- |
| `HTTP 503: Database is not connected. Please check MONGO_URI in backend/.env.` | Backend started without a valid MongoDB connection | Check `backend/.env` contains your real `MONGO_URI`, and **restart** the backend (`nodemon` does not reload `.env` automatically). |
| `querySrv ENOTFOUND _mongodb._tcp....` | Placeholder hostname (e.g., `<cluster-url>` / `xxxxx`) or an IP address was pasted instead of the Atlas cluster host | Copy the real `mongodb+srv://...` string from **Atlas → Clusters → Connect → Drivers → Node.js**. |
| `bad auth : authentication failed` | Wrong DB username/password or unencoded special characters | Verify credentials under **Atlas → Database Access** and URL-encode symbols like `@`, `#`, `:`, `/`, `?`. |
| `MongooseServerSelectionError` / timeout | Client IP is blocked by Atlas firewall | In **Atlas → Security → Network Access**, add your IP or `0.0.0.0/0` (wait ~1 min for it to apply). |
| `CORS error` in browser console | Frontend URL doesn't match backend `CLIENT_URL` | Set `CLIENT_URL` to your exact frontend origin (`http://localhost:5173` locally or your Cloudflare Pages URL in Render) and restart. |
| `HTTP 401` on protected routes | Missing or expired JWT token | Log out and sign back in; ensure `JWT_SECRET` wasn't changed while old tokens were cached. |
| OCR misreads blurry thermal receipt | Low resolution, glare, or skewed photo | Crop tightly around the receipt text, avoid flash glare, and review auto-filled values before clicking **Add**. |

---

## License

Built for educational and personal portfolio use. Feel free to fork and customize it!
