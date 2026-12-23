// Shared categories (must match backend/models/Expense.js)
export const EXPENSE_CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Education',
  'Bills',
  'Other',
];

// Harmonious palette for Recharts Doughnut slices & legend indicators
export const CATEGORY_COLORS = {
  Food: '#0d9488',      // teal-600
  Travel: '#0284c7',    // sky-600
  Shopping: '#6366f1',  // indigo-500
  Education: '#10b981', // emerald-500
  Bills: '#f59e0b',     // amber-500
  Other: '#64748b',     // slate-500
};

// Soft badge classes for category pills in the ExpenseList table
export const CATEGORY_BADGE_CLASSES = {
  Food: 'bg-teal-50 text-teal-700 ring-teal-600/20',
  Travel: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  Shopping: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  Education: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Bills: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Other: 'bg-slate-100 text-slate-700 ring-slate-500/20',
};

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const inrCompactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/**
 * Format a number as Indian Rupees (e.g., ₹25,000 or ₹1,250.50).
 */
export const formatCurrency = (amount) => {
  const num = Number(amount) || 0;
  return Number.isInteger(num) ? inrCompactFormatter.format(num) : inrFormatter.format(num);
};

/**
 * Short INR format for chart Y-axis ticks (e.g., ₹5k, ₹25k).
 */
export const formatShortCurrency = (amount) => {
  const num = Number(amount) || 0;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
  return `₹${num}`;
};

/**
 * Returns the current month formatted as "YYYY-MM".
 */
export const getCurrentMonth = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

/**
 * Returns today's local date formatted as "YYYY-MM-DD" for <input type="date">.
 */
export const getTodayDateInput = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Converts an ISO date string into "YYYY-MM-DD" for <input type="date">.
 */
export const formatDateInput = (dateVal) => {
  if (!dateVal) return getTodayDateInput();
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return getTodayDateInput();
  return d.toISOString().slice(0, 10);
};

/**
 * Formats an ISO date string for display (e.g., "23 Dec 2026").
 */
export const formatDisplayDate = (dateVal) => {
  if (!dateVal) return '-';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

/**
 * Converts "YYYY-MM" into a readable label (e.g., "December 2026").
 */
export const formatMonthLabel = (monthStr) => {
  if (!monthStr) return '';
  const [year, month] = monthStr.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, 1));
  return d.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
};
