import { useMemo } from 'react';
import {
  Sparkles,
  AlertOctagon,
  AlertTriangle,
  Info,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { generateSmartInsights, predictMonthlySpending } from '../utils/insights';
import { formatCurrency, formatMonthLabel } from '../utils/formatters';

const SEVERITY_STYLES = {
  critical: {
    container: 'bg-red-50 border-red-200/90 dark:bg-red-500/10 dark:border-red-500/30',
    iconWrap: 'bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400',
    title: 'text-red-900 dark:text-red-200',
    message: 'text-red-700 dark:text-red-300',
    Icon: AlertOctagon,
  },
  warning: {
    container: 'bg-amber-50 border-amber-200/90 dark:bg-amber-500/10 dark:border-amber-500/30',
    iconWrap: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400',
    title: 'text-amber-900 dark:text-amber-200',
    message: 'text-amber-800 dark:text-amber-300',
    Icon: AlertTriangle,
  },
  info: {
    container: 'bg-sky-50/70 border-sky-200/80 dark:bg-sky-500/10 dark:border-sky-500/25',
    iconWrap: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400',
    title: 'text-slate-900 dark:text-slate-100',
    message: 'text-slate-600 dark:text-slate-300',
    Icon: Info,
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200/90 dark:bg-emerald-500/10 dark:border-emerald-500/30',
    iconWrap: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
    title: 'text-emerald-900 dark:text-emerald-200',
    message: 'text-emerald-800 dark:text-emerald-300',
    Icon: CheckCircle2,
  },
};

function SmartInsights({ summary, expenses = [], selectedMonth }) {
  const monthLabel = formatMonthLabel(selectedMonth);

  const insights = useMemo(
    () => generateSmartInsights(summary, monthLabel),
    [summary, monthLabel]
  );

  const prediction = useMemo(
    () =>
      predictMonthlySpending(
        expenses,
        summary?.monthlyTrend,
        selectedMonth,
        summary?.monthlyBudget
      ),
    [expenses, summary?.monthlyTrend, selectedMonth, summary?.monthlyBudget]
  );

  const showForecast =
    (prediction.isCurrentMonth && prediction.totalSpent > 0) ||
    prediction.trendEstimate !== null;

  if (insights.length === 0 && !showForecast) return null;

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 sm:p-6 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Smart Insights &amp; Spending Alerts
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Automated analysis &amp; forecast for your {monthLabel} budget
            </p>
          </div>
        </div>

        <span className="self-start sm:self-center inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          Rule-based • ML-ready
        </span>
      </div>

      {/* End-of-Month & Trend Prediction Banner */}
      {showForecast && (
        <div
          className={`mb-4 rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            prediction.willExceedBudget
              ? 'bg-amber-50/90 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30'
              : 'bg-teal-50/70 border-teal-200/80 dark:bg-teal-500/10 dark:border-teal-500/25'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                prediction.willExceedBudget
                  ? 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400'
                  : 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              {prediction.isCurrentMonth && prediction.totalSpent > 0 ? (
                <>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Projected this month:{' '}
                    <span
                      className={
                        prediction.willExceedBudget
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-teal-700 dark:text-teal-300'
                      }
                    >
                      ~{formatCurrency(prediction.projectedSpend)}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Based on your daily run-rate of{' '}
                    <span className="font-medium">{formatCurrency(prediction.dailyAverage)}/day</span>{' '}
                    ({prediction.daysRemaining} day{prediction.daysRemaining === 1 ? '' : 's'} left)
                    {prediction.willExceedBudget && (
                      <span className="font-semibold text-amber-700 dark:text-amber-300">
                        {' '}
                        • On pace to exceed budget by ~{formatCurrency(prediction.projectedOverage)}
                      </span>
                    )}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Historical trend estimate:{' '}
                    <span className="text-teal-700 dark:text-teal-300">
                      ~{formatCurrency(prediction.trendEstimate)}/month
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Average across {prediction.trendMonthsCount} previous active month
                    {prediction.trendMonthsCount === 1 ? '' : 's'}.
                  </p>
                </>
              )}
            </div>
          </div>

          {prediction.isCurrentMonth &&
            prediction.totalSpent > 0 &&
            prediction.trendEstimate !== null && (
              <div className="shrink-0 sm:text-right rounded-lg bg-white/75 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-700/70 px-3 py-2">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Prev. Monthly Avg
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  ~{formatCurrency(prediction.trendEstimate)}
                </p>
              </div>
            )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {insights.map((insight) => {
          const style = SEVERITY_STYLES[insight.severity] || SEVERITY_STYLES.info;
          const IconComponent = style.Icon;

          return (
            <div
              key={insight.id}
              className={`rounded-xl border p-4 flex items-start gap-3 ${style.container}`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${style.iconWrap}`}
              >
                <IconComponent className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className={`text-sm font-semibold ${style.title}`}>{insight.title}</h3>
                <p className={`text-xs sm:text-[13px] leading-relaxed mt-0.5 ${style.message}`}>
                  {insight.message}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default SmartInsights;
