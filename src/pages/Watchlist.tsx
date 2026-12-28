import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  ArrowUpRight,
  BellPlus,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { trpc } from "@/providers/trpc";
import {
  ALL_SYMBOLS,
  MARKETS,
  SUPPORTED_SYMBOLS,
  formatPrice,
  type MarketType,
} from "@/lib/trading";
import { useTradingStore } from "@/lib/trading-store";
import { Button } from "@/components/ui/button";

export default function Watchlist() {
  const navigate = useNavigate();
  const {
    watchlist,
    toggleWatchlist,
    removeWatchlist,
    alerts,
    addAlert,
    removeAlert,
    resetAlert,
    clearTriggeredAlerts,
    triggeredAlertCount,
  } = useTradingStore();

  const [marketFilter, setMarketFilter] = useState<"all" | MarketType>("all");
  const [addMarket, setAddMarket] = useState<MarketType>("crypto");
  const [addSymbol, setAddSymbol] = useState(SUPPORTED_SYMBOLS.crypto[0]);

  const [alertSymbol, setAlertSymbol] = useState("BTCUSDT");
  const [alertMarket, setAlertMarket] = useState<MarketType>("crypto");
  const [alertCondition, setAlertCondition] = useState<"above" | "below">("above");
  const [alertPrice, setAlertPrice] = useState("");
  const [alertNote, setAlertNote] = useState("");

  const filteredWatchlist = watchlist.filter(
    (item) => marketFilter === "all" || item.market === marketFilter,
  );

  const handleAddSymbol = () => {
    if (!watchlist.some((w) => w.symbol === addSymbol)) {
      toggleWatchlist(addSymbol, addMarket);
    }
  };

  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(alertPrice);
    if (!num || num <= 0) return;
    addAlert({
      symbol: alertSymbol,
      market: alertMarket,
      condition: alertCondition,
      targetPrice: num,
      note: alertNote.trim(),
    });
    setAlertPrice("");
    setAlertNote("");
  };

  const prefillAlert = (symbol: string, market: MarketType, current?: number) => {
    setAlertSymbol(symbol);
    setAlertMarket(market);
    if (current) {
      setAlertPrice(
        formatPrice(current * 1.02, market).replace(/,/g, ""),
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
            Watchlist & Price Alerts
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track pinned assets across markets and get notified when target levels hit.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={addMarket}
            onChange={(e) => {
              const m = e.target.value as MarketType;
              setAddMarket(m);
              setAddSymbol(SUPPORTED_SYMBOLS[m][0]);
            }}
            className="h-9 bg-[#0F1623] border border-slate-800 rounded-md px-3 text-sm text-slate-100 capitalize focus:outline-none focus:border-blue-500"
          >
            {MARKETS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={addSymbol}
            onChange={(e) => setAddSymbol(e.target.value)}
            className="h-9 bg-[#0F1623] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
          >
            {SUPPORTED_SYMBOLS[addMarket].map((sym) => (
              <option key={sym} value={sym}>
                {sym}
              </option>
            ))}
          </select>
          <Button
            onClick={handleAddSymbol}
            className="h-9 bg-blue-600 hover:bg-blue-500 text-white whitespace-nowrap"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Pin Symbol
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 p-1 bg-[#0F1623] border border-slate-800 rounded-lg w-fit">
        {(["all", ...MARKETS] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMarketFilter(m)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
              marketFilter === m
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Watchlist Table */}
      <section className="bg-[#0F1623] border border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="text-left font-medium px-5 py-3">Symbol</th>
                <th className="text-left font-medium px-4 py-3">Market</th>
                <th className="text-right font-medium px-4 py-3">Price</th>
                <th className="text-right font-medium px-4 py-3">24h Change</th>
                <th className="text-right font-medium px-4 py-3">Volume</th>
                <th className="text-right font-medium px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredWatchlist.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    No pinned symbols in this filter. Use Pin Symbol above to add one.
                  </td>
                </tr>
              ) : (
                filteredWatchlist.map((item) => (
                  <WatchlistRow
                    key={item.symbol}
                    symbol={item.symbol}
                    market={item.market}
                    onOpen={() =>
                      navigate(`/?symbol=${encodeURIComponent(item.symbol)}&market=${item.market}`)
                    }
                    onSetAlert={(current) =>
                      prefillAlert(item.symbol, item.market, current)
                    }
                    onRemove={() => removeWatchlist(item.symbol)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Price Alerts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleCreateAlert}
          className="bg-[#0F1623] border border-slate-800 rounded-lg p-5 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Create Price Alert
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Checked automatically whenever live prices refresh.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                Symbol
              </label>
              <select
                value={alertSymbol}
                onChange={(e) => {
                  const sym = e.target.value;
                  setAlertSymbol(sym);
                  const found = ALL_SYMBOLS.find((s) => s.symbol === sym);
                  if (found) setAlertMarket(found.market);
                }}
                className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {ALL_SYMBOLS.map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                Condition
              </label>
              <select
                value={alertCondition}
                onChange={(e) =>
                  setAlertCondition(e.target.value as "above" | "below")
                }
                className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="above">Crosses above</option>
                <option value="below">Crosses below</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Target Price ($)
            </label>
            <input
              type="number"
              step="any"
              required
              placeholder="e.g. 110000"
              value={alertPrice}
              onChange={(e) => setAlertPrice(e.target.value)}
              className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Note (optional)
            </label>
            <input
              type="text"
              placeholder="Breakout above resistance"
              value={alertNote}
              onChange={(e) => setAlertNote(e.target.value)}
              className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          <Button
            type="submit"
            className="w-full h-9 bg-blue-600 hover:bg-blue-500 text-white"
          >
            <BellPlus className="w-4 h-4 mr-1.5" />
            Add Alert
          </Button>
        </form>

        <section className="lg:col-span-2 bg-[#0F1623] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Active & Triggered Alerts
              </h2>
              <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                {alerts.length} total · {triggeredAlertCount} triggered
              </p>
            </div>
            {triggeredAlertCount > 0 && (
              <button
                type="button"
                onClick={clearTriggeredAlerts}
                className="text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Clear triggered
              </button>
            )}
          </div>

          {alerts.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-slate-400">
              No price alerts yet. Create one using the form or click the alert button on any watchlist row.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="text-left font-medium px-5 py-2.5">Symbol</th>
                    <th className="text-left font-medium px-4 py-2.5">Rule</th>
                    <th className="text-left font-medium px-4 py-2.5">Note</th>
                    <th className="text-left font-medium px-4 py-2.5">Status</th>
                    <th className="text-right font-medium px-5 py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {alerts.map((alert) => (
                    <tr key={alert.id} className="hover:bg-slate-800/30">
                      <td className="px-5 py-3 font-mono font-medium text-slate-100">
                        {alert.symbol}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300 tabular-nums whitespace-nowrap">
                        {alert.condition} ${formatPrice(alert.targetPrice, alert.market)}
                      </td>
                      <td className="px-4 py-3 text-slate-400 truncate max-w-[200px]">
                        {alert.note || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium">
                        {alert.triggered ? (
                          <span className="text-amber-400">Triggered</span>
                        ) : (
                          <span className="text-emerald-400">Active</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {alert.triggered && (
                            <button
                              type="button"
                              onClick={() => resetAlert(alert.id)}
                              title="Re-arm alert"
                              className="p-1.5 text-slate-400 hover:text-blue-400 rounded-md hover:bg-slate-800"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeAlert(alert.id)}
                            title="Delete alert"
                            className="p-1.5 text-slate-400 hover:text-rose-400 rounded-md hover:bg-slate-800"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function WatchlistRow({
  symbol,
  market,
  onOpen,
  onSetAlert,
  onRemove,
}: {
  symbol: string;
  market: MarketType;
  onOpen: () => void;
  onSetAlert: (currentPrice?: number) => void;
  onRemove: () => void;
}) {
  const { evaluatePriceAlerts } = useTradingStore();
  const priceQuery = trpc.market.price.useQuery(
    { symbol, market },
    { refetchInterval: 20000 },
  );
  const price = priceQuery.data;

  useEffect(() => {
    if (price?.price) {
      evaluatePriceAlerts(symbol, price.price);
    }
  }, [symbol, price?.price, evaluatePriceAlerts]);

  return (
    <tr className="hover:bg-slate-800/35 transition-colors">
      <td className="px-5 py-3">
        <button
          type="button"
          onClick={onOpen}
          className="font-mono font-semibold text-slate-100 hover:text-blue-400 transition-colors"
        >
          {symbol}
        </button>
      </td>
      <td className="px-4 py-3 text-slate-400 capitalize">{market}</td>
      <td className="px-4 py-3 text-right font-mono text-slate-100 tabular-nums">
        {price ? `$${formatPrice(price.price, market)}` : "—"}
      </td>
      <td className="px-4 py-3 text-right font-mono tabular-nums">
        {price ? (
          <span
            className={
              price.change24h >= 0 ? "text-emerald-400" : "text-rose-400"
            }
          >
            {price.change24h >= 0 ? "+" : ""}
            {price.change24h.toFixed(2)}%
          </span>
        ) : (
          <span className="text-slate-500">—</span>
        )}
      </td>
      <td className="px-4 py-3 text-right font-mono text-slate-400 tabular-nums">
        {price ? `${(price.volume24h / 1_000_000).toFixed(2)}M` : "—"}
      </td>
      <td className="px-5 py-3 text-right whitespace-nowrap">
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSetAlert(price?.price)}
            title="Create alert for symbol"
            className="p-1.5 text-slate-400 hover:text-amber-400 rounded-md hover:bg-slate-800"
          >
            <BellPlus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpen}
            title="Open chart on Dashboard"
            className="p-1.5 text-slate-400 hover:text-blue-400 rounded-md hover:bg-slate-800"
          >
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            title="Remove from watchlist"
            className="p-1.5 text-slate-400 hover:text-rose-400 rounded-md hover:bg-slate-800"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}
