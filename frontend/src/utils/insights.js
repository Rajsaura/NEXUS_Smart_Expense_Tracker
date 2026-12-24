import { formatCurrency } from './formatters.js';

const SEVERITY_PRIORITY = {
  critical: 0,
  warning: 1,
  info: 2,
  success: 3,
};

/**
 * Analyzes `/api/expenses/summary` data and returns prioritized smart alerts
 * and positive spending feedback.
 *
 * Each insight has:
 *   { id, severity: 'critical' | 'warning' | 'info' | 'success', title, message }
 */
export function generateSmartInsights(summary, monthLabel = 'this month') {
  if (!summary) return [];

  const totalSpent = Number(summary.totalSpent) || 0;
  const monthlyBudget = Number(summary.monthlyBudget) || 0;
  const remainingBudget = Number(summary.remainingBudget) || 0;
  const percentUsed = Number(summary.percentUsed) || 0;
  const categoryBreakdown = Array.isArray(summary.categoryBreakdown)
    ? summary.categoryBreakdown
    : [];

  const insights = [];

  // 1. No spending logged yet for the selected month
  if (totalSpent <= 0) {
    return [
      {
        id: 'no-data',
        severity: 'info',
        title: 'Ready to track your spending',
        message: `Add your first expense for ${monthLabel} to unlock smart budget alerts and category insights.`,
      },
    ];
  }

  // 2. Budget not set (or set to ₹0)
  if (monthlyBudget <= 0) {
    insights.push({
      id: 'no-budget',
      severity: 'info',
      title: 'Set a monthly budget',
      message:
        'Your monthly budget is currently ₹0. Click Edit on the Monthly Budget card to enable overspending alerts.',
    });
  } else {
    // 3. Overall budget status
    if (totalSpent > monthlyBudget) {
      insights.push({
        id: 'budget-exceeded',
        severity: 'critical',
        title: 'Budget limit exceeded',
        message: `You are ${formatCurrency(Math.abs(remainingBudget))} over your ${formatCurrency(
          monthlyBudget
        )} budget (${percentUsed}% used) for ${monthLabel}.`,
      });
    } else if (percentUsed >= 80) {
      insights.push({
        id: 'budget-warning',
        severity: 'warning',
        title: 'Approaching monthly limit',
        message: `You've used ${percentUsed}% of your budget. Only ${formatCurrency(
          remainingBudget
        )} remains for the rest of ${monthLabel}.`,
      });
    }

    // 4. Category concentration alert (any single category > 40% of monthly budget)
    const heavyCategories = categoryBreakdown
      .filter((item) => item.percentOfBudget > 40)
      .sort((a, b) => b.percentOfBudget - a.percentOfBudget);

    heavyCategories.forEach((item) => {
      insights.push({
        id: `category-high-${item.category}`,
        severity: 'warning',
        title: `High ${item.category} spending`,
        message: `${item.category} has reached ${item.percentOfBudget}% of your monthly budget (${formatCurrency(
          item.total
        )}). Consider setting a tighter limit for ${item.category.toLowerCase()}.`,
      });
    });

    // 5. Positive feedback when spending is well under control
    if (percentUsed < 60 && heavyCategories.length === 0) {
      insights.push({
        id: 'on-track',
        severity: 'success',
        title: 'Spending is well under control',
        message: `Great job! You've only used ${percentUsed}% of your budget with ${formatCurrency(
          remainingBudget
        )} left to spare in ${monthLabel}.`,
      });
    } else if (percentUsed >= 60 && percentUsed < 80 && heavyCategories.length === 0) {
      insights.push({
        id: 'moderate-pace',
        severity: 'info',
        title: 'Steady budget pace',
        message: `You've used ${percentUsed}% of your budget (${formatCurrency(
          remainingBudget
        )} remaining). Keep an eye on optional purchases to stay under target.`,
      });
    }
  }

  // 6. Highlight top spending category (useful when there are no major alerts or for extra context)
  const sortedCategories = categoryBreakdown
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total);

  if (sortedCategories.length > 0) {
    const top = sortedCategories[0];
    const alreadyFlagged = insights.some((ins) => ins.id === `category-high-${top.category}`);

    if (!alreadyFlagged) {
      insights.push({
        id: 'top-category',
        severity: 'info',
        title: `Top category: ${top.category}`,
        message: `${top.category} accounts for ${top.percentOfSpent}% of your spending (${formatCurrency(
          top.total
        )} across ${top.count} transaction${top.count === 1 ? '' : 's'}).`,
      });
    }
  }

  // 7. Gentle nudge if "Other" is taking up a big chunk of spending
  const otherCategory = categoryBreakdown.find((item) => item.category === 'Other');
  if (otherCategory && otherCategory.percentOfSpent >= 30) {
    insights.push({
      id: 'other-high',
      severity: 'info',
      title: 'Many expenses marked as "Other"',
      message: `${otherCategory.percentOfSpent}% of your total is in "Other". Adding clearer titles lets auto-categorization organize them for better insights.`,
    });
  }

  return insights.sort(
    (a, b) => (SEVERITY_PRIORITY[a.severity] ?? 9) - (SEVERITY_PRIORITY[b.severity] ?? 9)
  );
}

/**
 * Predicts end-of-month spending (daily run-rate) for the current month and
 * computes a historical trend estimate from previous months in `monthlyTrend`.
 */
export function predictMonthlySpending(
  expenses = [],
  monthlyTrend = [],
  selectedMonth,
  monthlyBudget = 0
) {
  const safeExpenses = Array.isArray(expenses) ? expenses : [];
  const safeTrend = Array.isArray(monthlyTrend) ? monthlyTrend : [];

  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const isCurrentMonth = selectedMonth === currentMonthStr;

  const [year, month] = (selectedMonth || currentMonthStr).split('-').map(Number);
  const totalDaysInMonth = new Date(year, month, 0).getDate() || 30;
  const daysElapsed = isCurrentMonth ? Math.max(1, now.getDate()) : totalDaysInMonth;
  const daysRemaining = isCurrentMonth ? Math.max(0, totalDaysInMonth - now.getDate()) : 0;

  const totalSpent = Number(
    safeExpenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0).toFixed(2)
  );

  const dailyAverage = totalSpent > 0 ? totalSpent / daysElapsed : 0;
  const projectedSpend = isCurrentMonth
    ? Math.round(dailyAverage * totalDaysInMonth)
    : Math.round(totalSpent);

  // Historical trend estimate from non-zero PREVIOUS months in monthlyTrend
  const previousMonths = safeTrend.filter(
    (item) => item.month !== selectedMonth && (Number(item.total) || 0) > 0
  );
  const trendMonthsCount = previousMonths.length;
  const trendEstimate =
    trendMonthsCount > 0
      ? Math.round(
          previousMonths.reduce((sum, item) => sum + Number(item.total), 0) /
            trendMonthsCount
        )
      : null;

  const budget = Number(monthlyBudget) || 0;
  const willExceedBudget = budget > 0 && isCurrentMonth && projectedSpend > budget;
  const projectedOverage = willExceedBudget ? Math.round(projectedSpend - budget) : 0;

  return {
    isCurrentMonth,
    totalSpent,
    daysElapsed,
    totalDaysInMonth,
    daysRemaining,
    dailyAverage: Math.round(dailyAverage),
    projectedSpend,
    trendEstimate,
    trendMonthsCount,
    willExceedBudget,
    projectedOverage,
  };
}
