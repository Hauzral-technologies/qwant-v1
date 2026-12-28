import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  Bell,
  Download,
  Menu,
  Search,
  Check,
  Trash2,
} from "lucide-react";
import { ALL_SYMBOLS, downloadCSV, formatPrice } from "@/lib/trading";
import { useTradingStore } from "@/lib/trading-store";
import { trpc } from "@/providers/trpc";
import { toast } from "sonner";

const ROUTE_TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/watchlist": "Watchlist & Alerts",
  "/signals": "Signals",
  "/portfolio": "Portfolio & Journal",
  "/backtest": "Quant Backtest",
  "/tools": "Risk Tools",
  "/mt5": "MT5 Bridge",
  "/subscription": "Subscription",
  "/settings": "Settings",
};

export default function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const alertsRef = useRef<HTMLDivElement>(null);

  const { alerts, triggeredAlertCount, clearTriggeredAlerts, removeAlert } =
    useTradingStore();
  const historyQuery = trpc.trades.history.useQuery({ userId: "default" });

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setAlertsOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const matches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_SYMBOLS.slice(0, 8);
    return ALL_SYMBOLS.filter(
      (item) =>
        item.symbol.toLowerCase().includes(q) ||
        item.market.toLowerCase().includes(q),
    ).slice(0, 10);
  }, [searchQuery]);

  const handleSelectSymbol = (symbol: string, market: string) => {
    setSearchOpen(false);
    setSearchQuery("");
    navigate(`/?symbol=${encodeURIComponent(symbol)}&market=${encodeURIComponent(market)}`);
  };

  const handleExport = () => {
    const rows = (historyQuery.data ?? []).map((t) => ({
      symbol: t.symbol,
      type: t.type,
      entryPrice: t.entryPrice,
      exitPrice: t.currentPrice,
      profit: t.profit.toFixed(2),
      profitPercent: t.profitPercent.toFixed(2),
      openedAt: new Date(t.openedAt).toISOString(),
      closedAt: t.closedAt ? new Date(t.closedAt).toISOString() : "",
    }));
    if (rows.length === 0) {
      toast("No closed trades to export yet");
      return;
    }
    downloadCSV(`qwant-trades-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    toast.success("Exported trade history CSV");
  };

  const pageTitle = ROUTE_TITLES[location.pathname] ?? "Workspace";

  return (
    <header className="h-14 shrink-0 bg-[#0C121E] border-b border-slate-800/90 flex items-center justify-between gap-4 px-4 md:px-6">
      {/* Left: Menu trigger + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation"
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-md"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:flex items-center gap-2 text-sm whitespace-nowrap shrink-0">
          <span className="text-slate-500">Workspace</span>
          <span className="text-slate-700">/</span>
          <span className="font-medium text-slate-100">{pageTitle}</span>
        </div>
      </div>

      {/* Center: Global Symbol Search */}
      <div ref={searchRef} className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
        <input
          type="text"
          placeholder="Search symbol or market (BTC, AAPL, EURUSD)..."
          value={searchQuery}
          onFocus={() => setSearchOpen(true)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setSearchOpen(true);
          }}
          className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
        />
        {searchOpen && (
          <div className="absolute left-0 right-0 top-11 z-40 bg-[#0F1623] border border-slate-800 rounded-lg shadow-xl overflow-hidden">
            {matches.length === 0 ? (
              <div className="px-4 py-3 text-sm text-slate-500">
                No matching symbols found
              </div>
            ) : (
              <ul className="max-h-72 overflow-y-auto divide-y divide-slate-800/60">
                {matches.map((item) => (
                  <li key={`${item.market}-${item.symbol}`}>
                    <button
                      type="button"
                      onClick={() => handleSelectSymbol(item.symbol, item.market)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-800/70 transition-colors"
                    >
                      <span className="text-sm font-mono font-medium text-slate-100">
                        {item.symbol}
                      </span>
                      <span className="text-xs text-slate-400 capitalize">
                        {item.market}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Right: Functional Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <div ref={alertsRef} className="relative">
          <button
            type="button"
            onClick={() => setAlertsOpen((v) => !v)}
            aria-label="Price alerts"
            className="relative h-9 px-2.5 flex items-center gap-1.5 text-slate-300 hover:text-white hover:bg-slate-800/70 rounded-md transition-colors text-xs font-medium whitespace-nowrap"
          >
            <Bell className="w-4 h-4" />
            <span className="hidden md:inline">Alerts</span>
            {triggeredAlertCount > 0 && (
              <span className="font-mono text-[11px] font-semibold text-amber-400 tabular-nums">
                ({triggeredAlertCount})
              </span>
            )}
          </button>

          {alertsOpen && (
            <div className="absolute right-0 top-11 z-40 w-80 bg-[#0F1623] border border-slate-800 rounded-lg shadow-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-100">
                  Price Alerts
                </span>
                {triggeredAlertCount > 0 && (
                  <button
                    type="button"
                    onClick={clearTriggeredAlerts}
                    className="text-xs text-blue-400 hover:text-blue-300 whitespace-nowrap"
                  >
                    Clear triggered
                  </button>
                )}
              </div>
              {alerts.length === 0 ? (
                <div className="px-4 py-6 text-center">
                  <p className="text-sm text-slate-400">No alerts configured</p>
                  <button
                    type="button"
                    onClick={() => {
                      setAlertsOpen(false);
                      navigate("/watchlist");
                    }}
                    className="mt-2 text-xs text-blue-400 hover:text-blue-300"
                  >
                    Manage alerts in Watchlist
                  </button>
                </div>
              ) : (
                <ul className="max-h-72 overflow-y-auto divide-y divide-slate-800/60">
                  {alerts.slice(0, 8).map((alert) => (
                    <li
                      key={alert.id}
                      className="px-4 py-2.5 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="font-mono font-semibold text-slate-100">
                            {alert.symbol}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-400">
                            {alert.condition} ${formatPrice(alert.targetPrice, alert.market)}
                          </span>
                        </div>
                        <p className="text-xs mt-0.5 flex items-center gap-1 text-slate-500">
                          {alert.triggered ? (
                            <>
                              <Check className="w-3 h-3 text-amber-400" />
                              <span className="text-amber-400">Triggered</span>
                            </>
                          ) : (
                            <span>Active</span>
                          )}
                          {alert.note && <span>· {alert.note}</span>}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAlert(alert.id)}
                        aria-label="Delete alert"
                        className="p-1 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="px-4 py-2.5 border-t border-slate-800 bg-[#0C121E]">
                <button
                  type="button"
                  onClick={() => {
                    setAlertsOpen(false);
                    navigate("/watchlist");
                  }}
                  className="text-xs font-medium text-blue-400 hover:text-blue-300"
                >
                  Open Watchlist & Alerts
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="h-9 px-3 flex items-center gap-1.5 border border-slate-800 bg-slate-900/70 hover:bg-slate-800 text-slate-200 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export CSV</span>
        </button>
      </div>
    </header>
  );
}
