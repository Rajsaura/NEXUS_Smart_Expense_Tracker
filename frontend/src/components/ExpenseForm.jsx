import { useEffect, useState } from 'react';
import {
  PlusCircle,
  Save,
  X,
  AlertCircle,
  Loader2,
  IndianRupee,
  Sparkles,
} from 'lucide-react';
import { EXPENSE_CATEGORIES, formatDateInput, getTodayDateInput } from '../utils/formatters';
import { predictCategory } from '../utils/categorizer';

const DEFAULT_FORM = {
  title: '',
  amount: '',
  category: 'Food',
  date: getTodayDateInput(),
};

function ExpenseForm({ editingExpense, onSubmitExpense, onCancelEdit }) {
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Smart auto-categorization state
  const [autoSuggestion, setAutoSuggestion] = useState(null);
  const [userOverrodeCategory, setUserOverrodeCategory] = useState(false);

  const isEditing = Boolean(editingExpense);

  // Sync form fields when the user clicks Edit on an expense row
  useEffect(() => {
    if (editingExpense) {
      setFormData({
        title: editingExpense.title || '',
        amount: String(editingExpense.amount ?? ''),
        category: editingExpense.category || 'Food',
        date: formatDateInput(editingExpense.date),
      });
      setAutoSuggestion(null);
      setUserOverrodeCategory(false);
      setError('');
    } else {
      setFormData({
        ...DEFAULT_FORM,
        date: getTodayDateInput(),
      });
      setAutoSuggestion(null);
      setUserOverrodeCategory(false);
      setError('');
    }
  }, [editingExpense]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (error) setError('');

    // If user manually selects a category, respect their override
    if (name === 'category') {
      setUserOverrodeCategory(true);
      setAutoSuggestion(null);
      setFormData((prev) => ({ ...prev, category: value }));
      return;
    }

    // When typing a title on a NEW expense, run the keyword-based categorizer
    if (name === 'title' && !isEditing) {
      const prediction = predictCategory(value);

      if (prediction && !userOverrodeCategory) {
        setAutoSuggestion(prediction);
        setFormData((prev) => ({
          ...prev,
          title: value,
          category: prediction.category,
        }));
        return;
      }

      if (!prediction) {
        setAutoSuggestion(null);
      }
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedTitle = formData.title.trim();
    const parsedAmount = Number(formData.amount);

    if (!trimmedTitle) {
      setError('Please enter a title for the expense.');
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter an amount greater than ₹0.');
      return;
    }

    if (!formData.category) {
      setError('Please choose a category.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitExpense(
        {
          title: trimmedTitle,
          amount: parsedAmount,
          category: formData.category,
          date: formData.date || getTodayDateInput(),
        },
        editingExpense?._id
      );

      // Reset form cleanly after adding a new expense
      if (!isEditing) {
        setFormData({
          ...DEFAULT_FORM,
          date: getTodayDateInput(),
        });
        setAutoSuggestion(null);
        setUserOverrodeCategory(false);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save expense. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {isEditing ? 'Edit Expense' : 'Add Expense'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isEditing
              ? `Updating "${editingExpense.title}"`
              : 'Log a new transaction to update your totals and charts.'}
          </p>
        </div>

        {isEditing && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Cancel
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 text-xs sm:text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end" noValidate>
        {/* Title */}
        <div className="sm:col-span-2 lg:col-span-3">
          <label htmlFor="expense-title" className="block text-xs font-medium text-slate-700 mb-1.5">
            Title
          </label>
          <input
            id="expense-title"
            name="title"
            type="text"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g., Lunch at canteen"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-teal-600"
            required
          />
        </div>

        {/* Amount */}
        <div className="lg:col-span-2">
          <label htmlFor="expense-amount" className="block text-xs font-medium text-slate-700 mb-1.5">
            Amount (₹)
          </label>
          <div className="relative">
            <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="expense-amount"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              value={formData.amount}
              onChange={handleChange}
              placeholder="250"
              className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-teal-600 tabular-nums"
              required
            />
          </div>
        </div>

        {/* Category */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <label htmlFor="expense-category" className="block text-xs font-medium text-slate-700">
              Category
            </label>
            {autoSuggestion && (
              <span
                title={`Matched keyword: "${autoSuggestion.matchedKeyword}" (${Math.round(
                  autoSuggestion.confidence * 100
                )}% confidence)`}
                className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-700 ring-1 ring-inset ring-teal-600/20 whitespace-nowrap"
              >
                <Sparkles className="w-2.5 h-2.5" />
                Auto-suggested
              </span>
            )}
          </div>
          <select
            id="expense-category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            className={`w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900 transition focus:border-teal-600 cursor-pointer ${
              autoSuggestion ? 'border-teal-400 ring-1 ring-teal-400/30' : 'border-slate-300'
            }`}
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Date */}
        <div className="lg:col-span-2">
          <label htmlFor="expense-date" className="block text-xs font-medium text-slate-700 mb-1.5">
            Date
          </label>
          <input
            id="expense-date"
            name="date"
            type="date"
            value={formData.date}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 transition focus:border-teal-600 cursor-pointer"
          />
        </div>

        {/* Submit Button */}
        <div className="sm:col-span-2 lg:col-span-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
              isEditing
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-teal-600 hover:bg-teal-700'
            }`}
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isEditing ? (
              <>
                <Save className="w-4 h-4" />
                Save
              </>
            ) : (
              <>
                <PlusCircle className="w-4 h-4" />
                Add
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ExpenseForm;
