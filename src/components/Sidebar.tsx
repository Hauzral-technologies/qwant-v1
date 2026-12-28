import { Link, useLocation } from "react-router";
import {
  LayoutDashboard,
  Star,
  Activity,
  Wallet,
  LineChart,
  Calculator,
  Plug,
  CreditCard,
  Settings,
  X,
} from "lucide-react";

const primaryNav = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/watchlist", label: "Watchlist", icon: Star },
  { path: "/signals", label: "Signals", icon: Activity },
  { path: "/portfolio", label: "Portfolio", icon: Wallet },
  { path: "/backtest", label: "Backtest", icon: LineChart },
  { path: "/tools", label: "Risk Tools", icon: Calculator },
  { path: "/mt5", label: "MT5 Bridge", icon: Plug },
];

const accountNav = [
  { path: "/subscription", label: "Subscription", icon: CreditCard },
  { path: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const location = useLocation();

  const renderLinks = (items: typeof primaryNav) =>
    items.map((item) => {
      const isActive = location.pathname === item.path;
      const Icon = item.icon;
      return (
        <Link
          key={item.path}
          to={item.path}
          onClick={onCloseMobile}
          className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
            isActive
              ? "bg-blue-500/12 text-blue-400"
              : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
          }`}
        >
          <Icon className="w-4 h-4 shrink-0" />
          <span>{item.label}</span>
        </Link>
      );
    });

  const content = (
    <div className="flex flex-col h-full bg-[#0C121E] border-r border-slate-800/90">
      <div className="h-14 px-5 flex items-center justify-between border-b border-slate-800/90 shrink-0">
        <Link
          to="/"
          onClick={onCloseMobile}
          className="text-base font-bold tracking-tight text-slate-100 whitespace-nowrap"
        >
          Qwant Trading
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-100 rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-6">
        <div className="space-y-0.5">
          <p className="px-3 mb-2 text-xs font-medium text-slate-500">
            Workspace
          </p>
          {renderLinks(primaryNav)}
        </div>

        <div className="space-y-0.5">
          <p className="px-3 mb-2 text-xs font-medium text-slate-500">
            Account
          </p>
          {renderLinks(accountNav)}
        </div>
      </nav>

      <div className="p-4 border-t border-slate-800/90 shrink-0">
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
          <p className="text-xs font-semibold text-slate-200">Pro Trial</p>
          <p className="text-xs text-slate-400 mt-0.5">
            30 days remaining
          </p>
          <Link
            to="/subscription"
            onClick={onCloseMobile}
            className="mt-3 block text-center text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white py-1.5 px-3 rounded-md transition-colors whitespace-nowrap"
          >
            View Plans
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-60 shrink-0">{content}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
