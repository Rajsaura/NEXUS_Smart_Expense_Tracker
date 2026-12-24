import { useState } from 'react';
import {
  Repeat,
  Plus,
  Trash2,
  Check,
  X,
  CalendarClock,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  CATEGORY_BADGE_CLASSES,
  formatCurrency,
} from '../utils/formatters';
import { predictCategory } from '../utils/categorizer';

const DEFAULT_FORM = {
  title: '',
  amount: '',
  category: 'Bills',
  dayOfMonth: '1',
};

function RecurringExpenses({
  items,
  selectedMonth,
  onAddRecurring,
  onLogRecurring,
  onDeleteRecurring,
  isLoading,
}) {
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [showForm, setShowForm] = useState(false);
  const [autoSuggested, setAutoSuggested] = useState(false);
  const [userOverrode, setUserOverrode] = useState(false);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [loggingId, setLoggingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (error) setError('');

    if (name === 'category') {
      setUserOverrode(true);
      setAutoSuggested(false);
      setFormData((prev) => ({ ...prev, category: value }));
      return;
    }

    if (name === 'title' && !userOverrode) {
      const prediction = predictCategory(value);
      if (prediction) {
        setAutoSuggested(true);
        setFormData((prev) => ({
          ...prev,
          title: value,
          category: prediction.category,
        }));
        return;
      }
      setAutoSuggested(false);
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const title = formData.title.trim();
    const amount = Number(formData.amount);
    const dayOfMonth = Number(formData.dayOfMonth);

    if (!title) {
      setError('Please enter a bill or subscription name.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Amount must be greater than ₹0.');
      return;
    }
    if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 28) {
      setError('Day of month must be between 1 and 28.');
      return;
    }

    setIsSaving(true);
    try {
      await onAddRecurring({
        title,
        amount,
        category: formData.category,
        dayOfMonth,
      });
      setFormData(DEFAULT_FORM);
      setAutoSuggested(false);
      setUserOverrode(false);
      setShowForm(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save recurring bill.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogNow = async (item) => {
    setError('');
    setLoggingId(item._id);
    try {
      await onLogRecurring(item._id, selectedMonth);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not log recurring expense.');
    } finally {
      setLoggingId(null);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setDeletingId(id);
    try {
      await onDeleteRecurring(id);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete recurring expense.');
    } finally {
      setDeletingId(null);
    }
  };

  const monthlyFixedTotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 sm:p-6 transition-colors">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
            <Repeat className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recurring Monthly Bills
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fixed bills &amp; subscriptions — log them into {selectedMonth} with one click
              {items.length > 0 ? ` • Total: ${formatCurrency(monthlyFixedTotal)}/mo` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setError('');
          }}
          className="self-start sm:self-center inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition cursor-pointer"
        >
          {showForm ? (
            <>
              <X className="w-4 h-4" />
              Close
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Add Bill
            </>
          )}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Collapsible Add Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-800/50 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
          noValidate
        >
          <div className="sm:col-span-2 lg:col-span-4">
            <label htmlFor="rec-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Title
            </label>
            <input
              id="rec-title"
              name="title"
              type="text"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., WiFi Bill, Hostel Rent, Gym"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition focus:border-teal-600"
              required
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="rec-amount" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Amount (₹)
            </label>
            <div className="relative">
              <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="rec-amount"
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                value={formData.amount}
                onChange={handleChange}
                placeholder="799"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-7 pr-2.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 tabular-nums transition focus:border-teal-600"
                required
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="flex items-center justify-between gap-1 mb-1">
              <label htmlFor="rec-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Category
              </label>
              {autoSuggested && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-teal-600 dark:text-teal-400">
                  <Sparkles className="w-2.5 h-2.5" />
                  Auto
                </span>
              )}
            </div>
            <select
              id="rec-category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm text-slate-900 dark:text-slate-100 cursor-pointer focus:border-teal-600"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="rec-day" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Day (1–28)
            </label>
            <input
              id="rec-day"
              name="dayOfMonth"
              type="number"
              min="1"
              max="28"
              step="1"
              value={formData.dayOfMonth}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:border-teal-600"
              required
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white transition cursor-pointer disabled:opacity-60"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Save
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {isLoading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
          Loading recurring bills...
        </p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center">
          <CalendarClock className="w-7 h-7 text-slate-400 dark:text-slate-500 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No recurring bills saved yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Click <span className="font-semibold">Add Bill</span> to save Rent, WiFi, Gym, or Netflix for quick one-click logging.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {items.map((item) => {
            const badgeStyle =
              CATEGORY_BADGE_CLASSES[item.category] || CATEGORY_BADGE_CLASSES.Other;
            const isLoggedThisMonth = item.lastAddedMonth === selectedMonth;
            const isConfirming = confirmDeleteId === item._id;

            return (
              <div
                key={item._id}
                className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/40 p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${badgeStyle}`}
                      >
                        {item.category}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Day {item.dayOfMonth}
                      </span>
                      {isLoggedThisMonth && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" />
                          Logged
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="font-bold text-sm text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                    {formatCurrency(item.amount)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                  <button
                    type="button"
                    disabled={loggingId === item._id}
                    onClick={() => handleLogNow(item)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer disabled:opacity-60 ${
                      isLoggedThisMonth
                        ? 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-300/80 dark:hover:bg-slate-600'
                        : 'bg-teal-600 text-white hover:bg-teal-700'
                    }`}
                  >
                    {loggingId === item._id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    {isLoggedThisMonth ? 'Log Again' : 'Log Now'}
                  </button>

                  {isConfirming ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={deletingId === item._id}
                        onClick={() => handleDelete(item._id)}
                        className="rounded-lg bg-red-600 p-1.5 text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
                        title="Confirm delete"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                        title="Cancel"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item._id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15 transition cursor-pointer"
                      title="Delete recurring bill"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default RecurringExpenses;
