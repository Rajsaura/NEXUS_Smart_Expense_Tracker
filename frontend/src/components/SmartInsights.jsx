import { useMemo } from 'react';
import {
  Sparkles,
  AlertOctagon,
  AlertTriangle,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { generateSmartInsights } from '../utils/insights';
import { formatMonthLabel } from '../utils/formatters';

const SEVERITY_STYLES = {
  critical: {
    container: 'bg-red-50 border-red-200/90',
    iconWrap: 'bg-red-100 text-red-600',
    title: 'text-red-900',
    message: 'text-red-700',
    Icon: AlertOctagon,
  },
  warning: {
    container: 'bg-amber-50 border-amber-200/90',
    iconWrap: 'bg-amber-100 text-amber-600',
    title: 'text-amber-900',
    message: 'text-amber-800',
    Icon: AlertTriangle,
  },
  info: {
    container: 'bg-sky-50/70 border-sky-200/80',
    iconWrap: 'bg-sky-100 text-sky-600',
    title: 'text-slate-900',
    message: 'text-slate-600',
    Icon: Info,
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200/90',
    iconWrap: 'bg-emerald-100 text-emerald-600',
    title: 'text-emerald-900',
    message: 'text-emerald-800',
    Icon: CheckCircle2,
  },
};

function SmartInsights({ summary, selectedMonth }) {
  const monthLabel = formatMonthLabel(selectedMonth);

  const insights = useMemo(
    () => generateSmartInsights(summary, monthLabel),
    [summary, monthLabel]
  );

  if (insights.length === 0) return null;

  return (
    <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Smart Insights &amp; Spending Alerts
            </h2>
            <p className="text-xs text-slate-500">
              Automated analysis of your {monthLabel} budget and categories
            </p>
          </div>
        </div>

        <span className="self-start sm:self-center inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
          Rule-based • ML-ready
        </span>
      </div>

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
