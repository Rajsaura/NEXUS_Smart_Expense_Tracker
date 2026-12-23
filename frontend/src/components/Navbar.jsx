import { Wallet, Calendar, LogOut } from 'lucide-react';

function Navbar({ user, selectedMonth, onMonthChange, onLogout }) {
  const firstName = user?.name?.trim()?.split(' ')[0] || 'there';

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 flex items-center justify-center shadow-sm shadow-teal-600/20 shrink-0">
            <Wallet className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
              Smart Expense Tracker
            </h1>
            <p className="hidden sm:block text-xs text-slate-500 truncate">
              Hi, <span className="font-medium text-slate-700">{firstName}</span> — welcome back
            </p>
          </div>
        </div>

        {/* Right: Month Selector & Logout */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <label className="relative flex items-center">
            <span className="sr-only">Select month</span>
            <Calendar className="w-4 h-4 text-teal-600 absolute left-3 pointer-events-none" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => e.target.value && onMonthChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-2.5 py-2 text-xs sm:text-sm font-medium text-slate-800 hover:border-slate-300 transition cursor-pointer"
            />
          </label>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-red-600 hover:border-red-200 transition cursor-pointer"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
