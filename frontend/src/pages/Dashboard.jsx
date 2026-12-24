import { useCallback, useEffect, useState } from 'react';
import {
  TrendingDown,
  Target,
  Wallet,
  Pencil,
  Check,
  X,
  AlertTriangle,
  AlertCircle,
} from 'lucide-react';
import api from '../services/api';
import Navbar from '../components/Navbar';
import ExpenseForm from '../components/ExpenseForm';
import SmartInsights from '../components/SmartInsights';
import SummaryCharts from '../components/SummaryCharts';
import RecurringExpenses from '../components/RecurringExpenses';
import ExpenseList from '../components/ExpenseList';
import {
  formatCurrency,
  formatMonthLabel,
  getCurrentMonth,
} from '../utils/formatters';

function Dashboard({ user, onUserUpdate, onLogout, isDark, onToggleTheme }) {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [recurringItems, setRecurringItems] = useState([]);
  const [isLoadingRecurring, setIsLoadingRecurring] = useState(true);
  const [editingExpense, setEditingExpense] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Inline budget edit state
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(user?.monthlyBudget ?? 25000));
  const [isSavingBudget, setIsSavingBudget] = useState(false);

  const fetchDashboardData = useCallback(async (month) => {
    setIsLoading(true);
    setError('');
    try {
      const [expensesRes, summaryRes] = await Promise.all([
        api.get('/expenses', { params: { month } }),
        api.get('/expenses/summary', { params: { month } }),
      ]);
      setExpenses(expensesRes.data);
      setSummary(summaryRes.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to load dashboard data. Please ensure the backend is running.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchRecurring = useCallback(async () => {
    setIsLoadingRecurring(true);
    try {
      const { data } = await api.get('/recurring');
      setRecurringItems(data);
    } catch {
      // Non-fatal: keep main dashboard usable even if recurring fetch fails briefly
    } finally {
      setIsLoadingRecurring(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData(selectedMonth);
  }, [selectedMonth, fetchDashboardData]);

  useEffect(() => {
    fetchRecurring();
  }, [fetchRecurring]);

  // Add or update an expense, then refresh both list and summary
  const handleSubmitExpense = async (payload, editingId) => {
    setError('');
    if (editingId) {
      await api.put(`/expenses/${editingId}`, payload);
      setEditingExpense(null);
    } else {
      await api.post('/expenses', payload);
    }

    // If the logged expense belongs to a different month, switch to it so the user sees it immediately
    const expenseMonth = payload.date?.slice(0, 7);
    if (expenseMonth && expenseMonth !== selectedMonth) {
      setSelectedMonth(expenseMonth);
    } else {
      await fetchDashboardData(selectedMonth);
    }
  };

  // Delete an expense and refresh totals
  const handleDeleteExpense = async (id) => {
    setError('');
    await api.delete(`/expenses/${id}`);
    if (editingExpense?._id === id) {
      setEditingExpense(null);
    }
    await fetchDashboardData(selectedMonth);
  };

  // Recurring expense handlers
  const handleAddRecurring = async (payload) => {
    const { data } = await api.post('/recurring', payload);
    setRecurringItems((prev) =>
      [...prev, data].sort((a, b) => a.dayOfMonth - b.dayOfMonth)
    );
  };

  const handleLogRecurring = async (id, month) => {
    const { data } = await api.post(`/recurring/${id}/log-now`, { month });
    setRecurringItems((prev) =>
      prev.map((item) => (item._id === id ? data.recurring : item))
    );
    await fetchDashboardData(selectedMonth);
  };

  const handleDeleteRecurring = async (id) => {
    await api.delete(`/recurring/${id}`);
    setRecurringItems((prev) => prev.filter((item) => item._id !== id));
  };

  // Save updated monthly budget
  const handleSaveBudget = async (e) => {
    e.preventDefault();
    const parsedBudget = Number(budgetInput);
    if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
      setError('Monthly budget must be a non-negative number.');
      return;
    }

    setIsSavingBudget(true);
    setError('');
    try {
      const { data } = await api.put('/auth/budget', { monthlyBudget: parsedBudget });
      onUserUpdate(data.user);
      setIsEditingBudget(false);
      await fetchDashboardData(selectedMonth);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update monthly budget.');
    } finally {
      setIsSavingBudget(false);
    }
  };

  const handleCancelBudgetEdit = () => {
    setBudgetInput(String(summary?.monthlyBudget ?? user?.monthlyBudget ?? 25000));
    setIsEditingBudget(false);
  };

  const totalSpent = summary?.totalSpent ?? 0;
  const monthlyBudget = summary?.monthlyBudget ?? user?.monthlyBudget ?? 0;
  const remainingBudget = summary?.remainingBudget ?? monthlyBudget - totalSpent;
  const isOverBudget = summary?.isOverBudget ?? totalSpent > monthlyBudget;
  const percentUsed = summary?.percentUsed ?? 0;
  const progressWidth = Math.min(100, Math.max(0, percentUsed));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b1120] flex flex-col transition-colors">
      <Navbar
        user={user}
        selectedMonth={selectedMonth}
        onMonthChange={(m) => {
          setEditingExpense(null);
          setSelectedMonth(m);
        }}
        onLogout={onLogout}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Global Error Banner */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-4 py-3 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Overspent Alert Banner */}
        {isOverBudget && (
          <div className="flex items-start gap-3 rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 px-4 py-3.5 text-sm text-red-800 dark:text-red-200 shadow-sm">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Monthly budget exceeded</p>
              <p className="text-red-700 dark:text-red-300 mt-0.5">
                You have spent{' '}
                <span className="font-semibold">{formatCurrency(Math.abs(remainingBudget))}</span>{' '}
                over your budget for {formatMonthLabel(selectedMonth)}.
              </p>
            </div>
          </div>
        )}

        {/* Top 3 Summary Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: Total Spent */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 sm:p-6 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Total Spent
              </span>
              <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                <TrendingDown className="w-5 h-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
              {formatCurrency(totalSpent)}
            </p>
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                <span>{formatMonthLabel(selectedMonth)}</span>
                <span
                  className={
                    isOverBudget
                      ? 'font-semibold text-red-600 dark:text-red-400'
                      : 'font-medium text-teal-700 dark:text-teal-400'
                  }
                >
                  {percentUsed}% used
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isOverBudget ? 'bg-red-500' : 'bg-gradient-to-r from-teal-600 to-emerald-500'
                  }`}
                  style={{ width: `${progressWidth}%` }}
                />
              </div>
            </div>
          </div>

          {/* Card 2: Monthly Budget (Editable) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 sm:p-6 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Monthly Budget
              </span>
              <div className="flex items-center gap-2">
                {!isEditingBudget && (
                  <button
                    type="button"
                    onClick={() => {
                      setBudgetInput(String(monthlyBudget));
                      setIsEditingBudget(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/15 transition cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                )}
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Target className="w-5 h-5" />
                </div>
              </div>
            </div>

            {isEditingBudget ? (
              <form onSubmit={handleSaveBudget} className="mt-3 flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    autoFocus
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    className="w-full rounded-xl border border-teal-500 bg-white dark:bg-slate-800 pl-7 pr-3 py-2 text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSavingBudget}
                  className="inline-flex items-center justify-center rounded-xl bg-teal-600 p-2.5 text-white hover:bg-teal-700 transition cursor-pointer disabled:opacity-50"
                  title="Save budget"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCancelBudgetEdit}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
                  title="Cancel"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <p className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
                {formatCurrency(monthlyBudget)}
              </p>
            )}

            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Click <span className="font-medium text-slate-700 dark:text-slate-200">Edit</span>{' '}
              anytime to adjust your target limit.
            </p>
          </div>

          {/* Card 3: Remaining Balance */}
          <div
            className={`rounded-2xl border shadow-sm p-5 sm:p-6 transition-colors ${
              isOverBudget
                ? 'bg-red-50/70 dark:bg-red-500/10 border-red-200 dark:border-red-500/30'
                : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-sm font-medium ${
                  isOverBudget
                    ? 'text-red-700 dark:text-red-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {isOverBudget ? 'Over Budget By' : 'Remaining Balance'}
              </span>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  isOverBudget
                    ? 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {isOverBudget ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <Wallet className="w-5 h-5" />
                )}
              </div>
            </div>
            <p
              className={`mt-3 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${
                isOverBudget
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {isOverBudget
                ? formatCurrency(Math.abs(remainingBudget))
                : formatCurrency(remainingBudget)}
            </p>
            <p
              className={`mt-4 text-xs font-medium ${
                isOverBudget
                  ? 'text-red-700 dark:text-red-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {isOverBudget
                ? 'Consider trimming optional categories this month.'
                : 'Safe to spend within your monthly limit.'}
            </p>
          </div>
        </section>

        {/* Add / Edit Expense Form */}
        <ExpenseForm
          editingExpense={editingExpense}
          onSubmitExpense={handleSubmitExpense}
          onCancelEdit={() => setEditingExpense(null)}
        />

        {/* Smart Insights & Spending Alerts */}
        {!isLoading && summary && (
          <SmartInsights
            summary={summary}
            expenses={expenses}
            selectedMonth={selectedMonth}
          />
        )}

        {/* Charts Section */}
        <SummaryCharts summary={summary} selectedMonth={selectedMonth} isDark={isDark} />

        {/* Recurring Monthly Bills */}
        <RecurringExpenses
          items={recurringItems}
          selectedMonth={selectedMonth}
          onAddRecurring={handleAddRecurring}
          onLogRecurring={handleLogRecurring}
          onDeleteRecurring={handleDeleteRecurring}
          isLoading={isLoadingRecurring}
        />

        {/* Expense History Table */}
        <ExpenseList
          expenses={expenses}
          summary={summary}
          userName={user?.name}
          selectedMonth={selectedMonth}
          onEditExpense={(expense) => {
            setEditingExpense(expense);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onDeleteExpense={handleDeleteExpense}
          isLoading={isLoading}
        />
      </main>
    </div>
  );
}

export default Dashboard;
