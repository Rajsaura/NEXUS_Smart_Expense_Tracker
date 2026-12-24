import { useEffect, useRef, useState } from 'react';
import {
  PlusCircle,
  Save,
  X,
  AlertCircle,
  Loader2,
  IndianRupee,
  Sparkles,
  ScanLine,
  CheckCircle2,
} from 'lucide-react';
import { EXPENSE_CATEGORIES, formatDateInput, getTodayDateInput } from '../utils/formatters';
import { predictCategory } from '../utils/categorizer';
import { parseReceiptText } from '../utils/receiptParser';
import { scanReceiptImage } from '../utils/receiptScanner';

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

  // Receipt OCR scanner state
  const fileInputRef = useRef(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatus, setScanStatus] = useState('');
  const [scanNotice, setScanNotice] = useState('');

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
      setScanNotice('');
      setError('');
    } else {
      setFormData({
        ...DEFAULT_FORM,
        date: getTodayDateInput(),
      });
      setAutoSuggestion(null);
      setUserOverrodeCategory(false);
      setScanNotice('');
      setError('');
    }
  }, [editingExpense]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (error) setError('');
    if (scanNotice) setScanNotice('');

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

  // Client-side OCR receipt scanner with canvas preprocessing + Tesseract PSM 6
  const handleReceiptSelected = async (e) => {
    const file = e.target.files?.[0];
    // Reset input so re-selecting the same image triggers onChange again
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP, etc.).');
      return;
    }

    setError('');
    setScanNotice('');
    setIsScanning(true);
    setScanProgress(5);
    setScanStatus('Enhancing image contrast & sharpness...');

    try {
      const rawText = await scanReceiptImage(file, (pct, statusText) => {
        setScanProgress(pct);
        if (statusText) setScanStatus(statusText);
      });

      const parsed = parseReceiptText(rawText);

      // Run auto-categorizer against both extracted title and full OCR text fallback
      const categoryPrediction =
        predictCategory(parsed.title) || predictCategory(rawText.slice(0, 300));

      setUserOverrodeCategory(false);
      setAutoSuggestion(categoryPrediction);

      setFormData((prev) => ({
        title: parsed.title || prev.title || 'Scanned Receipt',
        amount: parsed.amount !== null ? String(parsed.amount) : prev.amount,
        category: categoryPrediction ? categoryPrediction.category : prev.category,
        date: parsed.date || prev.date || getTodayDateInput(),
      }));

      const foundParts = [];
      if (parsed.title) foundParts.push('title');
      if (parsed.amount !== null) foundParts.push(`amount (₹${parsed.amount})`);
      if (parsed.date) foundParts.push('date');
      if (categoryPrediction) foundParts.push(`category (${categoryPrediction.category})`);

      setScanNotice(
        foundParts.length > 0
          ? `Receipt scanned (found ${foundParts.join(', ')}) — please review before saving.`
          : 'Scan finished, but text was unclear. Please fill or adjust the details below.'
      );
    } catch {
      setError('Could not scan receipt image. Please try a clearer photo or enter details manually.');
    } finally {
      setIsScanning(false);
      setScanProgress(0);
      setScanStatus('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setScanNotice('');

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
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 sm:p-6 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {isEditing ? 'Edit Expense' : 'Add Expense'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {isEditing
              ? `Updating "${editingExpense.title}"`
              : 'Log a transaction manually or scan a receipt photo to auto-fill.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Hidden file input for OCR receipt scanning */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleReceiptSelected}
            className="hidden"
          />

          <button
            type="button"
            disabled={isScanning || isSubmitting}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50 dark:bg-teal-500/15 px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            title="Upload a receipt image to extract title, amount, and date automatically"
          >
            {isScanning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Scanning... {scanProgress}%
              </>
            ) : (
              <>
                <ScanLine className="w-3.5 h-3.5" />
                Scan Receipt
              </>
            )}
          </button>

          {isEditing && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Live OCR Progress Bar */}
      {isScanning && (
        <div className="mb-4 rounded-xl bg-teal-50/70 dark:bg-teal-500/10 border border-teal-200/80 dark:border-teal-500/25 px-3.5 py-2.5">
          <div className="flex items-center justify-between text-xs font-medium text-teal-800 dark:text-teal-300 mb-1.5">
            <span>{scanStatus || 'Reading receipt text locally with Tesseract OCR...'}</span>
            <span className="tabular-nums">{scanProgress}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-teal-200/60 dark:bg-teal-900/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-200"
              style={{ width: `${scanProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* OCR Review Notice */}
      {scanNotice && !isScanning && (
        <div className="mb-4 flex items-start gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 px-3 py-2.5 text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{scanNotice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-3 py-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end"
        noValidate
      >
        {/* Title */}
        <div className="sm:col-span-2 lg:col-span-3">
          <label
            htmlFor="expense-title"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Title
          </label>
          <input
            id="expense-title"
            name="title"
            type="text"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g., Lunch at canteen"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition focus:border-teal-600"
            required
          />
        </div>

        {/* Amount */}
        <div className="lg:col-span-2">
          <label
            htmlFor="expense-amount"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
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
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-8 pr-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition focus:border-teal-600 tabular-nums"
              required
            />
          </div>
        </div>

        {/* Category */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <label
              htmlFor="expense-category"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Category
            </label>
            {autoSuggestion && (
              <span
                title={`Matched keyword: "${autoSuggestion.matchedKeyword}" (${Math.round(
                  autoSuggestion.confidence * 100
                )}% confidence)`}
                className="inline-flex items-center gap-1 rounded-full bg-teal-50 dark:bg-teal-500/15 px-1.5 py-0.5 text-[10px] font-medium text-teal-700 dark:text-teal-300 ring-1 ring-inset ring-teal-600/20 dark:ring-teal-400/25 whitespace-nowrap"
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
            className={`w-full rounded-xl border bg-white dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 transition focus:border-teal-600 cursor-pointer ${
              autoSuggestion
                ? 'border-teal-400 dark:border-teal-500 ring-1 ring-teal-400/30'
                : 'border-slate-300 dark:border-slate-700'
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
          <label
            htmlFor="expense-date"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Date
          </label>
          <input
            id="expense-date"
            name="date"
            type="date"
            value={formData.date}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 transition focus:border-teal-600 cursor-pointer"
          />
        </div>

        {/* Submit Button */}
        <div className="sm:col-span-2 lg:col-span-2">
          <button
            type="submit"
            disabled={isSubmitting || isScanning}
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
