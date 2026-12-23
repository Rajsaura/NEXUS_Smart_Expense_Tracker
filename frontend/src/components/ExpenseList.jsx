import { useMemo, useState } from 'react';
import { Search, Pencil, Trash2, Receipt, Check, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  CATEGORY_BADGE_CLASSES,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
} from '../utils/formatters';

function ExpenseList({ expenses, selectedMonth, onEditExpense, onDeleteExpense, isLoading }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Filter client-side for instant search & category switching
  const filteredExpenses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return expenses.filter((expense) => {
      const matchesCategory = categoryFilter === 'All' || expense.category === categoryFilter;
      const matchesSearch = !query || expense.title.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [expenses, searchQuery, categoryFilter]);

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
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      {/* Header + Filters */}
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Expense History</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Showing {filteredExpenses.length} of {expenses.length} transaction
            {expenses.length === 1 ? '' : 's'} for {formatMonthLabel(selectedMonth)}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title..."
              className="w-full sm:w-52 rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-teal-600"
            />
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 transition focus:border-teal-600 cursor-pointer"
          >
            <option value="All">All Categories</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="p-10 text-center text-sm text-slate-500">Loading expenses...</div>
      ) : filteredExpenses.length === 0 ? (
        <div className="p-12 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
            <Receipt className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-slate-700">
            {expenses.length === 0 ? 'No expenses recorded this month' : 'No matching expenses'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {expenses.length === 0
              ? 'Use the Add Expense form above to log your first expense.'
              : 'Try adjusting your search query or category filter.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop / Tablet Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pl-6 pr-4">Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredExpenses.map((expense) => {
                  const badgeStyle =
                    CATEGORY_BADGE_CLASSES[expense.category] || CATEGORY_BADGE_CLASSES.Other;
                  const isConfirming = confirmDeleteId === expense._id;

                  return (
                    <tr key={expense._id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 pl-6 pr-4 font-medium text-slate-900">
                        {expense.title}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeStyle}`}
                        >
                          {expense.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {formatDisplayDate(expense.date)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(expense.amount)}
                      </td>
                      <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="text-xs text-slate-500 mr-1">Delete?</span>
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
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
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
                              className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 transition cursor-pointer"
                              title="Edit expense"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(expense._id)}
                              className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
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
          <div className="md:hidden divide-y divide-slate-100">
            {filteredExpenses.map((expense) => {
              const badgeStyle =
                CATEGORY_BADGE_CLASSES[expense.category] || CATEGORY_BADGE_CLASSES.Other;
              const isConfirming = confirmDeleteId === expense._id;

              return (
                <div key={expense._id} className="p-4 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 text-sm truncate">
                        {expense.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${badgeStyle}`}
                        >
                          {expense.category}
                        </span>
                        <span className="text-xs text-slate-500">
                          {formatDisplayDate(expense.date)}
                        </span>
                      </div>
                    </div>
                    <span className="font-bold text-slate-900 text-sm tabular-nums shrink-0">
                      {formatCurrency(expense.amount)}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    {isConfirming ? (
                      <>
                        <span className="text-xs text-slate-500">Confirm delete?</span>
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
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          No
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditExpense(expense)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 transition cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(expense._id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition cursor-pointer"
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
