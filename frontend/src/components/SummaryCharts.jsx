import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { PieChart as PieChartIcon, BarChart3 } from 'lucide-react';
import {
  CATEGORY_COLORS,
  formatCurrency,
  formatShortCurrency,
  formatMonthLabel,
} from '../utils/formatters';

function PieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 shadow-lg text-xs">
      <p className="font-semibold text-slate-900 dark:text-slate-100">{item.category}</p>
      <p className="text-teal-700 dark:text-teal-400 font-medium mt-0.5">
        {formatCurrency(item.total)}
      </p>
      <p className="text-slate-500 dark:text-slate-400">{item.percentOfSpent}% of spent</p>
    </div>
  );
}

function BarTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 shadow-lg text-xs">
      <p className="font-semibold text-slate-900 dark:text-slate-100">{label}</p>
      <p className="text-teal-700 dark:text-teal-400 font-medium mt-0.5">
        {formatCurrency(payload[0].value)}
      </p>
    </div>
  );
}

function SummaryCharts({ summary, selectedMonth, isDark }) {
  const categoryBreakdown = summary?.categoryBreakdown || [];
  const activeCategories = categoryBreakdown.filter((item) => item.total > 0);
  const monthlyTrend = summary?.monthlyTrend || [];
  const hasTrendData = monthlyTrend.some((item) => item.total > 0);

  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const cursorColor = isDark ? 'rgba(30, 41, 59, 0.7)' : '#f1f5f9';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Category-wise Doughnut Chart */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 sm:p-6 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Spending by Category
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {formatMonthLabel(selectedMonth)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <PieChartIcon className="w-4 h-4" />
          </div>
        </div>

        {activeCategories.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-3">
              <PieChartIcon className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No spending data yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Add an expense for {formatMonthLabel(selectedMonth)} to see your breakdown.
            </p>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full sm:w-52 h-56 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activeCategories}
                    dataKey="total"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={84}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {activeCategories.map((entry) => (
                      <Cell
                        key={entry.category}
                        fill={CATEGORY_COLORS[entry.category] || '#64748b'}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Category Legend */}
            <div className="w-full flex-1 space-y-2.5">
              {activeCategories
                .slice()
                .sort((a, b) => b.total - a.total)
                .map((item) => (
                  <div
                    key={item.category}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[item.category] || '#64748b' }}
                      />
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                        {item.category}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        {item.percentOfSpent}%
                      </span>
                    </div>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatCurrency(item.total)}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* 6-Month Spending Bar Chart */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 sm:p-6 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              6-Month Spending Trend
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Monthly totals ending {formatMonthLabel(selectedMonth)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <BarChart3 className="w-4 h-4" />
          </div>
        </div>

        {!hasTrendData ? (
          <div className="h-64 flex flex-col items-center justify-center text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-3">
              <BarChart3 className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No monthly history yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Your spending across the last 6 months will appear here.
            </p>
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyTrend}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: axisColor, fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatShortCurrency}
                  tick={{ fill: axisColor, fontSize: 12 }}
                  width={54}
                />
                <Tooltip content={<BarTooltip />} cursor={{ fill: cursorColor }} />
                <Bar
                  dataKey="total"
                  fill={isDark ? '#14b8a6' : '#0d9488'}
                  radius={[8, 8, 0, 0]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

export default SummaryCharts;
