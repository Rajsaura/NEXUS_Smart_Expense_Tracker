# Smart Expense Tracker

> **Intelligent Personal Expense Management System** — a full-stack web application built with **React**, **Node.js**, **Express**, and **MongoDB Atlas**, enhanced with a rule-based smart auto-categorization & spending-insights layer architected for seamless future Machine Learning integration.

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0f172a)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express_4-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_/_Mongoose_9-47A248?style=flat-square&logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT_%2B_bcryptjs-0d9488?style=flat-square)

---

## Table of Contents

1. [Overview](#1-overview)
2. [Key Features](#2-key-features)
3. [Tech Stack](#3-tech-stack)
4. [Folder Structure](#4-folder-structure)
5. [Architecture & Data Flow](#5-architecture--data-flow)
6. [API Endpoints Reference](#6-api-endpoints-reference)
7. [Getting Started (Local Setup)](#7-getting-started-local-setup)
8. [Smart Layer Details](#8-smart-layer-details)
9. [Future Scope](#9-future-scope)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Overview

**Smart Expense Tracker** helps students and individuals log daily expenses in Indian Rupees (`₹`), set monthly budgets, visualize spending patterns, and receive automated alerts before overspending. It follows a clean separation of concerns across a RESTful Express backend, a MongoDB Atlas database, a responsive React + Tailwind dashboard, and modular smart utilities that can later be upgraded to a Python/Scikit-learn microservice without rewriting UI components.

---

## 2. Key Features

- **User Authentication & Security**
  - Register & login with **JWT (7-day expiry)** and **bcryptjs** password hashing (automatic Mongoose `pre('save')` hook).
  - Password field excluded by default (`select: false`) and never returned in API responses.
  - Protected backend routes (`authMiddleware.js`) and frontend route guard (`ProtectedRoute` in `App.jsx`).
  - Automatic Axios interceptor attaching `Authorization: Bearer <token>` and redirecting on expired `401` tokens.
- **Expense CRUD, Search & Filtering**
  - Add, edit, and delete expenses across 6 categories: `Food`, `Travel`, `Shopping`, `Education`, `Bills`, `Other`.
  - Month selector (`YYYY-MM`), live title search, category filter, and inline two-click delete confirmation.
  - Responsive layout: structured table on desktop/tablet and stacked cards on mobile.
- **Monthly Budget Management & Warnings**
  - Inline-editable **Monthly Budget** card (`PUT /api/auth/budget`, default `₹25,000`).
  - Live **Total Spent** progress bar and **Remaining Balance** card that highlights in red with an overspent alert banner when exceeded.
- **Interactive Data Visualizations (Recharts)**
  - **Category-wise Doughnut Chart** with percentage legend and custom `₹` tooltip.
  - **6-Month Spending Trend Bar Chart** powered by MongoDB aggregation pipelines.
- **Smart Auto-Categorization**
  - Suggests and selects the matching category in real time as the user types an expense title (e.g., `"Dominos Pizza"` → `Food`, `"Metro card recharge"` → `Travel`).
  - Displays a subtle **`Auto-suggested`** badge with matched-keyword tooltip while always respecting manual user overrides.
- **Smart Insights & Spending Alerts**
  - Analyzes monthly summary metrics to display prioritized alerts (`critical`, `warning`, `info`, `success`) — such as budget exceeded, 80% budget warning, single category > 40% of budget, top spending category, and positive reinforcement when spending is well under control.
- **Fail-Fast Database Diagnostics**
  - Actionable startup hints for missing/placeholder `MONGO_URI`, bad credentials, hostname errors, or IP-whitelist blocks.
  - Middleware returns **HTTP `503`** immediately when MongoDB is disconnected instead of hanging for 10 seconds.

---

## 3. Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), React Router 7, Axios, Recharts, Lucide React |
| **Backend** | Node.js, Express.js 4, CORS, dotenv, nodemon (dev) |
| **Database** | MongoDB Atlas, Mongoose 9 (schema validation, compound indexes, aggregation pipelines) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, scoped per-user CRUD queries |
| **Smart Layer** | Rule-based keyword categorizer & heuristic insights engine *(architected for future **Python / Scikit-learn** Random Forest microservice)* |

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
│   │   └── Expense.js                  # Expense schema, category enum & { user, date } index
│   ├── routes/
│   │   ├── authRoutes.js               # POST /register, POST /login, PUT /budget
│   │   └── expenseRoutes.js            # Expense CRUD + /summary MongoDB aggregation
│   ├── .env.example                    # Safe environment variable template
│   ├── package.json                    # Backend dependencies & start/dev scripts
│   └── server.js                       # Express app, DB guard (503), routes & error handler
└── frontend/
    ├── index.html                      # App shell & Inter Google Font
    ├── vite.config.js                  # Vite + React + Tailwind v4 configuration
    ├── package.json                    # Frontend dependencies & build/dev scripts
    └── src/
        ├── components/
        │   ├── Navbar.jsx              # Branding, greeting, month picker & logout
        │   ├── ExpenseForm.jsx         # Add/Edit form with smart auto-categorization badge
        │   ├── ExpenseList.jsx         # Searchable, filterable table & mobile cards
        │   ├── SummaryCharts.jsx       # Recharts Doughnut & 6-month Bar chart
        │   └── SmartInsights.jsx       # Prioritized Smart Insights & Spending Alerts card
        ├── pages/
        │   ├── Login.jsx               # Centered login card with validation & error states
        │   ├── Register.jsx            # Account registration card (with optional budget)
        │   └── Dashboard.jsx           # Main view tying summary cards, form, insights & charts
        ├── services/
        │   └── api.js                  # Axios client with JWT & 401 interceptors
        ├── utils/
        │   ├── categorizer.js          # Rule-based keyword engine + ML microservice adapter
        │   ├── insights.js             # Heuristic alert & feedback generator
        │   └── formatters.js           # INR (₹) formatters, category colors & date helpers
        ├── App.jsx                     # Router setup, auth state & ProtectedRoute wrapper
        ├── index.css                   # Tailwind import, theme font & focus styles
        └── main.jsx                    # React DOM entry point
```

---

## 5. Architecture & Data Flow

```text
+--------+      HTTPS / HTTP      +-------------------------+
|  User  | ---------------------> |  React + Vite Frontend  |
+--------+                        |   (localhost:5173)      |
                                  |                         |
                                  |  • ExpenseForm.jsx      |
                                  |    └─> categorizer.js --+---(optional VITE_ML_API_URL)---> [ Future Python / Scikit-learn ]
                                  |                         |                                  [   Flask/FastAPI Microservice ]
                                  |  • SmartInsights.jsx    |                                  [        POST /categorize      ]
                                  |    └─> insights.js      |
                                  |  • SummaryCharts.jsx    |
                                  |  • services/api.js      |
                                  +------------+------------+
                                               |
                                               | Axios REST + JWT Bearer Token
                                               v
                                  +-------------------------+
                                  |   Express.js Backend    |
                                  |   (localhost:5000)      |
                                  |                         |
                                  |  1. CORS & JSON Parser  |
                                  |  2. requireDbConnection |---> HTTP 503 if DB offline
                                  |  3. authMiddleware.js   |---> HTTP 401 if invalid JWT
                                  |  4. authRoutes.js       |
                                  |  5. expenseRoutes.js    |
                                  +------------+------------+
                                               |
                                               | Mongoose ODM
                                               v
                                  +-------------------------+
                                  |      MongoDB Atlas      |
                                  |  (users & expenses)     |
                                  +-------------------------+
```

---

## 6. API Endpoints Reference

Base URL: `http://localhost:5000`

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
3. Under **Security → Network Access**, click **Add IP Address** → **Allow Access From Anywhere (`0.0.0.0/0`)** → **Confirm** *(for local development)*.
4. Under **Clusters → Connect → Drivers (Node.js)**, copy your `mongodb+srv://...` connection string.

### Step 3: Configure `backend/.env`

Copy `.env.example` to `.env` inside `backend/`:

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

Verify the database connection at `http://localhost:5000/api/health`:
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

## 8. Smart Layer Details

### Auto-Categorization (`frontend/src/utils/categorizer.js`)
- Maps curated keyword sets for **`Food`**, **`Travel`**, **`Shopping`**, **`Education`**, and **`Bills`** (including everyday Indian student/lifestyle terms like `zomato`, `swiggy`, `chai`, `metro`, `irctc`, `rapido`, `myntra`, `xerox`, `hostel`, `jio`, etc.).
- **Word-boundary regex (`\bkeyword\b`):** Prevents false positives such as `"pen"` matching `"spent"` or `"bus"` matching `"business"`.
- **Multi-signal tie-breaking:**
  1. Highest number of matched keywords in a category (`hitCount`).
  2. Earliest keyword position in the title (e.g., `"Metro card recharge"` → `Travel` via `"metro"` instead of `Bills` via `"recharge"`).
  3. Longest matched keyword.
- **Human-in-the-loop UX:** Displays a subtle **`Auto-suggested`** badge with matched keyword & confidence tooltip. Selecting any category manually sets an override flag and clears the badge.
- **ML-ready contract:** Returns `{ category, confidence, matchedKeyword, source }` and provides `predictCategoryWithFallback(title)`:
  ```js
  // When VITE_ML_API_URL is set, calls POST ${VITE_ML_API_URL}/categorize
  // and safely falls back to local rule-based matching if offline.
  ```

### Smart Insights & Spending Alerts (`frontend/src/utils/insights.js`)
Analyzes `/api/expenses/summary` and sorts insights by priority (`critical` → `warning` → `info` → `success`):

| Priority | Rule | Example Trigger |
| --- | --- | --- |
| `critical` | Budget limit exceeded | `totalSpent > monthlyBudget` |
| `warning` | Approaching monthly limit | `percentUsed >= 80%` (and `<= 100%`) |
| `warning` | High single-category spend | Any category (e.g., Food) `> 40%` of monthly budget |
| `info` | Top category highlight | Shows highest spending category and transaction count |
| `info` | Uncategorized nudge / zero budget | `"Other"` `>= 30%` of total spent, or `monthlyBudget === 0` |
| `success` | Well under control | `percentUsed < 60%` and no single category `> 40%` |

---

## 9. Future Scope

- **ML Categorization Microservice:** Train a **Python / Scikit-learn Random Forest** (or TF-IDF + Logistic Regression) classifier on historical expense titles, serve via **FastAPI / Flask**, and connect through `VITE_ML_API_URL` in `categorizer.js`.
- **OCR Receipt Scanning:** Upload bill photos (Tesseract / Cloud Vision) to prefill title, amount, and date automatically.
- **Export & Reports:** One-click CSV and PDF monthly expense statements.
- **Recurring Expenses & Bill Reminders:** Auto-log monthly rent, WiFi, and subscriptions with due-date reminders.
- **Cloud Deployment:** Deploy backend to Render/Railway, frontend to Vercel/Netlify (setting `VITE_API_URL` and backend `CLIENT_URL`).

---

## 10. Troubleshooting

| Symptom / Error | Likely Cause | Fix |
| --- | --- | --- |
| `HTTP 503: Database is not connected. Please check MONGO_URI in backend/.env.` | Backend started without a valid MongoDB connection | Check `backend/.env` exists, contains your real `MONGO_URI`, and **restart** the backend (`nodemon` does not reload `.env` automatically). |
| `querySrv ENOTFOUND _mongodb._tcp....` | Placeholder hostname (e.g., `<cluster-url>` / `xxxxx`) or an IP address was pasted instead of the Atlas cluster host | Copy the real `mongodb+srv://...` string from **Atlas → Clusters → Connect → Drivers → Node.js**. |
| `bad auth : authentication failed` | Wrong DB username/password or unencoded special characters | Verify credentials under **Atlas → Database Access** and URL-encode symbols like `@`, `#`, `:`, `/`, `?`. |
| `MongooseServerSelectionError` / timeout | Client IP is blocked by Atlas firewall | In **Atlas → Security → Network Access**, add your IP or `0.0.0.0/0` (Wait ~1 min for it to apply). |
| `CORS error` in browser console | Frontend URL doesn't match backend `CLIENT_URL` | Set `CLIENT_URL=http://localhost:5173` in `backend/.env` and restart the backend. |
| `HTTP 401` on protected routes | Missing or expired JWT token | Log out and sign back in; ensure `JWT_SECRET` wasn't changed while old tokens were cached. |

---

## License

Built for educational and personal portfolio use. Feel free to fork and customize it!
