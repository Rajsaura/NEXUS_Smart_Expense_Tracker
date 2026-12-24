import { useMemo, useState } from 'react';
import {
  Search,
  Pencil,
  Trash2,
  Receipt,
  Check,
  X,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  ArrowUpDown,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  CATEGORY_BADGE_CLASSES,
  formatCurrency,
  formatDateInput,
  formatDisplayDate,
  formatMonthLabel,
} from '../utils/formatters';
import { exportMonthlyReportPdf } from '../utils/pdfReport';

/**
 * Safely escape a value for RFC-4180 CSV format (Excel / Google Sheets compatible).
 * Also neutralizes formula injection on text fields starting with =, +, -, or @.
 */
const escapeCsvCell = (value, { isNumeric = false } = {}) => {
  let str = value === null || value === undefined ? '' : String(value);
  if (!isNumeric && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

function ExpenseList({
  expenses,
  summary,
  userName,
  selectedMonth,
  onEditExpense,
  onDeleteExpense,
  isLoading,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'All' ||
    fromDate !== '' ||
    toDate !== '' ||
    sortBy !== 'newest';

  const handleResetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All');
    setFromDate('');
    setToDate('');
    setSortBy('newest');
  };

  // Filter & sort client-side for instant responsiveness
  const filteredExpenses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = expenses.filter((expense) => {
      const matchesCategory = categoryFilter === 'All' || expense.category === categoryFilter;
      const matchesSearch = !query || expense.title.toLowerCase().includes(query);

      const expenseDateKey = formatDateInput(expense.date);
      const matchesFrom = !fromDate || expenseDateKey >= fromDate;
      const matchesTo = !toDate || expenseDateKey <= toDate;

      return matchesCategory && matchesSearch && matchesFrom && matchesTo;
    });

    const sorted = filtered.slice();
    sorted.sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.date) - new Date(b.date);
      }
      if (sortBy === 'amount_desc') {
        return (Number(b.amount) || 0) - (Number(a.amount) || 0);
      }
      if (sortBy === 'amount_asc') {
        return (Number(a.amount) || 0) - (Number(b.amount) || 0);
      }
      // Default: newest first
      const dateDiff = new Date(b.date) - new Date(a.date);
      if (dateDiff !== 0) return dateDiff;
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

    return sorted;
  }, [expenses, searchQuery, categoryFilter, fromDate, toDate, sortBy]);

  // Export the currently visible/filtered expenses as CSV
  const handleExportCsv = () => {
    if (filteredExpenses.length === 0) return;

    const headers = ['Date', 'Title', 'Category', 'Amount (₹)'];
    const rows = filteredExpenses.map((expense) => [
      escapeCsvCell(formatDateInput(expense.date)),
      escapeCsvCell(expense.title),
      escapeCsvCell(expense.category),
      escapeCsvCell(Number(expense.amount).toFixed(2), { isNumeric: true }),
    ]);

    // Prepend UTF-8 BOM (\uFEFF) so Excel renders the ₹ symbol cleanly
    const csvContent =
      '\uFEFF' + [headers.map((h) => escapeCsvCell(h)).join(','), ...rows.map((r) => r.join(','))].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `expenses-${selectedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Export styled monthly report as PDF using jsPDF + jspdf-autotable
  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    try {
      await exportMonthlyReportPdf({
        summary,
        expenses: filteredExpenses,
        selectedMonth,
        userName,
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleConfirmDelete = async (id) => {
    setDeletingId(id);
    try {
      await onDeleteExpense(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
      {/* Header + Actions */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Expense History
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Showing {filteredExpenses.length} of {expenses.length} transaction
              {expenses.length === 1 ? '' : 's'} for {formatMonthLabel(selectedMonth)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredExpenses.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              title="Export visible expenses to CSV"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExportingPdf || expenses.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              title="Download styled monthly PDF report"
            >
              {isExportingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              Export PDF
            </button>
          </div>
        </div>

        {/* Filter & Sort Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          {/* Search Input */}
          <div className="relative sm:col-span-2 lg:col-span-3">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition focus:border-teal-600"
            />
          </div>

          {/* Category Filter */}
          <div className="lg:col-span-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 transition focus:border-teal-600 cursor-pointer"
            >
              <option value="All">All Categories</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* From Date */}
          <div className="lg:col-span-2 flex items-center gap-1.5">
            <label htmlFor="filter-from" className="sr-only">
              From Date
            </label>
            <input
              id="filter-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              title="From date"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 transition focus:border-teal-600 cursor-pointer"
            />
          </div>

          {/* To Date */}
          <div className="lg:col-span-2 flex items-center gap-1.5">
            <label htmlFor="filter-to" className="sr-only">
              To Date
            </label>
            <input
              id="filter-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              title="To date"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 transition focus:border-teal-600 cursor-pointer"
            />
          </div>

          {/* Sort By */}
          <div className="relative sm:col-span-2 lg:col-span-3">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort expenses"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-8 pr-3 py-2 text-sm text-slate-800 dark:text-slate-100 transition focus:border-teal-600 cursor-pointer"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="amount_desc">Sort: Highest Amount</option>
              <option value="amount_asc">Sort: Lowest Amount</option>
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading expenses...
        </div>
      ) : filteredExpenses.length === 0 ? (
        <div className="p-12 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-3">
            <Receipt className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {expenses.length === 0 ? 'No expenses recorded this month' : 'No matching expenses'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {expenses.length === 0
              ? 'Use the Add Expense form above to log your first expense.'
              : 'Try adjusting your search query, date range, or category filter.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop / Tablet Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200/70 dark:border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-6 pr-4">Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredExpenses.map((expense) => {
                  const badgeStyle =
                    CATEGORY_BADGE_CLASSES[expense.category] || CATEGORY_BADGE_CLASSES.Other;
                  const isConfirming = confirmDeleteId === expense._id;

                  return (
                    <tr
                      key={expense._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3.5 pl-6 pr-4 font-medium text-slate-900 dark:text-slate-100">
                        {expense.title}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeStyle}`}
                        >
                          {expense.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDisplayDate(expense.date)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                        {formatCurrency(expense.amount)}
                      </td>
                      <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
                              Delete?
                            </span>
                            <button
                              type="button"
                              disabled={deletingId === expense._id}
                              onClick={() => handleConfirmDelete(expense._id)}
                              className="inline-flex items-center justify-center rounded-lg bg-red-600 p-1.5 text-white hover:bg-red-700 transition cursor-pointer disabled:opacity-50"
                              title="Confirm delete"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
                              title="Cancel delete"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onEditExpense(expense)}
                              className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/15 transition cursor-pointer"
                              title="Edit expense"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(expense._id)}
                              className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 transition cursor-pointer"
                              title="Delete expense"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Layout */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {filteredExpenses.map((expense) => {
              const badgeStyle =
                CATEGORY_BADGE_CLASSES[expense.category] || CATEGORY_BADGE_CLASSES.Other;
              const isConfirming = confirmDeleteId === expense._id;

              return (
                <div key={expense._id} className="p-4 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-slate-100 text-sm truncate">
                        {expense.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${badgeStyle}`}
                        >
                          {expense.category}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDisplayDate(expense.date)}
                        </span>
                      </div>
                    </div>
                    <span className="font-bold text-slate-900 dark:text-slate-100 text-sm tabular-nums shrink-0">
                      {formatCurrency(expense.amount)}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    {isConfirming ? (
                      <>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Confirm delete?
                        </span>
                        <button
                          type="button"
                          disabled={deletingId === expense._id}
                          onClick={() => handleConfirmDelete(expense._id)}
                          className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          No
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditExpense(expense)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-500/15 hover:bg-teal-100 dark:hover:bg-teal-500/25 transition cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(expense._id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-500/15 hover:bg-red-100 dark:hover:bg-red-500/25 transition cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default ExpenseList;
