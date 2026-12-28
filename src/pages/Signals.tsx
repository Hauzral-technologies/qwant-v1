import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/providers/trpc";
import SignalCard from "@/components/SignalCard";
import { MARKETS, type MarketType } from "@/lib/trading";
import { useTradingStore } from "@/lib/trading-store";
import { Button } from "@/components/ui/button";

export default function Signals() {
  const navigate = useNavigate();
  const { settings } = useTradingStore();
  const utils = trpc.useUtils();

  const [selectedMarket, setSelectedMarket] = useState<MarketType>("crypto");
  const [minConfidence, setMinConfidence] = useState(
    settings.minConfidence || 70,
  );
  const [direction, setDirection] = useState<"ALL" | "BUY" | "SELL" | "HOLD">(
    "ALL",
  );
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"confidence" | "symbol">("confidence");

  const signalsQuery = trpc.signals.scan.useQuery(
    { market: selectedMarket, minConfidence },
    { refetchInterval: 30000 },
  );

  const aiQuery = trpc.ai.featureImportance.useQuery();

  const openTrade = trpc.trades.open.useMutation({
    onSuccess: (_d, vars) => {
      utils.trades.portfolio.invalidate();
      utils.trades.history.invalidate();
      toast.success(`Opened ${vars.signal} paper trade on ${vars.symbol}`);
    },
    onError: (err) => toast.error(err.message || "Failed to place trade"),
  });

  const filteredSignals = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (signalsQuery.data ?? []).filter((s) => {
      if (direction !== "ALL" && s.signal !== direction) return false;
      if (q && !s.symbol.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) =>
      sortBy === "confidence"
        ? b.confidence - a.confidence
        : a.symbol.localeCompare(b.symbol),
    );
  }, [signalsQuery.data, direction, search, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
            Trading Signals
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Filter ensemble BUY/SELL setups by market, confidence, and direction.
          </p>
        </div>
        <Button
          onClick={() => signalsQuery.refetch()}
          disabled={signalsQuery.isFetching}
          className="h-9 bg-blue-600 hover:bg-blue-500 text-white"
        >
          <RefreshCw
            className={`w-4 h-4 mr-1.5 ${signalsQuery.isFetching ? "animate-spin" : ""}`}
          />
          Refresh Scan
        </Button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-[#0F1623] border border-slate-800 rounded-lg p-4 flex flex-wrap items-center gap-4">
        <div className="flex p-0.5 bg-[#090D16] border border-slate-800 rounded-md">
          {MARKETS.map((market) => (
            <button
              key={market}
              type="button"
              onClick={() => setSelectedMarket(market)}
              className={`px-3 py-1.5 rounded text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                selectedMarket === market
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {market}
            </button>
          ))}
        </div>

        <div className="flex p-0.5 bg-[#090D16] border border-slate-800 rounded-md">
          {(["ALL", "BUY", "SELL", "HOLD"] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDirection(d)}
              className={`px-2.5 py-1.5 rounded text-xs font-mono font-medium transition-colors ${
                direction === d
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[160px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter symbol..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-8 bg-[#090D16] border border-slate-800 rounded-md pl-8 pr-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Min conf</span>
          <input
            type="range"
            min="40"
            max="95"
            value={minConfidence}
            onChange={(e) => setMinConfidence(parseInt(e.target.value, 10))}
            className="w-24 accent-blue-500"
          />
          <span className="font-mono text-slate-200 tabular-nums w-8">
            {minConfidence}%
          </span>
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "confidence" | "symbol")}
          className="h-8 bg-[#090D16] border border-slate-800 rounded-md px-2 text-xs text-slate-200"
        >
          <option value="confidence">Sort: Confidence</option>
          <option value="symbol">Sort: Symbol</option>
        </select>
      </div>

      {/* Signals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSignals.map((signal, index) => (
          <SignalCard
            key={`${signal.symbol}-${index}`}
            signal={{ ...signal, market: selectedMarket }}
            onOpenChart={() =>
              navigate(
                `/?symbol=${encodeURIComponent(signal.symbol)}&market=${selectedMarket}`,
              )
            }
            onPaperTrade={() => {
              if (signal.signal === "HOLD") return;
              openTrade.mutate({
                userId: "default",
                symbol: signal.symbol,
                signal: signal.signal,
                entryPrice: signal.entryPrice,
                stopLoss: signal.stopLoss,
                takeProfit: signal.takeProfit,
                riskPercent: settings.riskPerTrade || 2,
              });
            }}
          />
        ))}
        {filteredSignals.length === 0 && (
          <div className="col-span-full bg-[#0F1623] border border-slate-800 rounded-lg py-12 text-center">
            <p className="text-sm text-slate-300">
              No matching signals for {selectedMarket}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Lower the minimum confidence threshold or switch direction filter.
            </p>
          </div>
        )}
      </div>

      {/* Feature Importance */}
      {aiQuery.data && (
        <section className="bg-[#0F1623] rounded-lg border border-slate-800 p-5">
          <h3 className="text-base font-semibold text-slate-100 mb-4">
            Model Feature Weights
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
            {aiQuery.data.map((feature) => (
              <div key={feature.feature}>
                <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                  <span className="text-slate-300">{feature.feature}</span>
                  <span className="font-mono text-slate-400">
                    {(feature.importance * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${feature.importance * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
