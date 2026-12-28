import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { BellPlus, Star } from "lucide-react";
import { trpc } from "@/providers/trpc";
import {
  MARKETS,
  SUPPORTED_SYMBOLS,
  formatPrice,
  type MarketType,
} from "@/lib/trading";
import { useTradingStore } from "@/lib/trading-store";
import MarketCard from "@/components/MarketCard";
import SignalCard from "@/components/SignalCard";
import AIAnalysisPanel from "@/components/AIAnalysisPanel";
import PriceChart from "@/components/PriceChart";
import IndicatorPanel from "@/components/IndicatorPanel";
import QuickTrade from "@/components/QuickTrade";

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isWatchlisted, toggleWatchlist, addAlert, evaluatePriceAlerts } =
    useTradingStore();

  const paramMarket = searchParams.get("market") as MarketType | null;
  const paramSymbol = searchParams.get("symbol");

  const [selectedMarket, setSelectedMarket] = useState<MarketType>(
    paramMarket && MARKETS.includes(paramMarket) ? paramMarket : "crypto",
  );
  const [selectedSymbol, setSelectedSymbol] = useState(
    paramSymbol || SUPPORTED_SYMBOLS.crypto[0],
  );
  const [timeframe, setTimeframe] = useState("1h");
  const [showAlertInput, setShowAlertInput] = useState(false);
  const [quickAlertTarget, setQuickAlertTarget] = useState("");

  useEffect(() => {
    const m = searchParams.get("market") as MarketType | null;
    const s = searchParams.get("symbol");
    if (m && MARKETS.includes(m)) setSelectedMarket(m);
    if (s) setSelectedSymbol(s.toUpperCase());
  }, [searchParams]);

  const selectAsset = (market: MarketType, symbol: string) => {
    setSelectedMarket(market);
    setSelectedSymbol(symbol);
    setSearchParams({ market, symbol }, { replace: true });
  };

  const priceQuery = trpc.market.price.useQuery(
    { symbol: selectedSymbol, market: selectedMarket },
    { refetchInterval: 20000 },
  );

  const aiQuery = trpc.ai.predict.useQuery({
    symbol: selectedSymbol,
    market: selectedMarket,
    timeframe,
  });

  const indicatorsQuery = trpc.market.indicators.useQuery({
    symbol: selectedSymbol,
    market: selectedMarket,
    timeframe,
  });

  const signalsQuery = trpc.signals.scan.useQuery(
    { market: selectedMarket, minConfidence: 70 },
    { refetchInterval: 30000 },
  );

  const price = priceQuery.data;
  const prediction = aiQuery.data;
  const indicators = indicatorsQuery.data;
  const signals = signalsQuery.data || [];
  const pinned = isWatchlisted(selectedSymbol);

  useEffect(() => {
    if (price?.price) {
      evaluatePriceAlerts(selectedSymbol, price.price);
    }
  }, [selectedSymbol, price?.price, evaluatePriceAlerts]);

  const handleQuickAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(quickAlertTarget);
    if (!target || !price) return;
    addAlert({
      symbol: selectedSymbol,
      market: selectedMarket,
      condition: target >= price.price ? "above" : "below",
      targetPrice: target,
      note: "Added from Dashboard",
    });
    setQuickAlertTarget("");
    setShowAlertInput(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight font-mono text-slate-100">
                {selectedSymbol}
              </h1>
              <span className="text-xs text-slate-500 capitalize">
                {selectedMarket} · {timeframe}
              </span>
            </div>
            <p className="text-sm text-slate-400 mt-0.5">
              Live price action, technical indicators, and ensemble signal analysis.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-0.5 bg-[#0F1623] border border-slate-800 rounded-md">
            {MARKETS.map((market) => (
              <button
                key={market}
                type="button"
                onClick={() => selectAsset(market, SUPPORTED_SYMBOLS[market][0])}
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

          <select
            value={selectedSymbol}
            onChange={(e) => selectAsset(selectedMarket, e.target.value)}
            className="h-9 bg-[#0F1623] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
          >
            {SUPPORTED_SYMBOLS[selectedMarket].map((symbol) => (
              <option key={symbol} value={symbol}>
                {symbol}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => toggleWatchlist(selectedSymbol, selectedMarket)}
            className={`h-9 px-3 flex items-center gap-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
              pinned
                ? "border-amber-500/40 bg-amber-500/10 text-amber-400"
                : "border-slate-800 bg-[#0F1623] text-slate-300 hover:text-white"
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${pinned ? "fill-current" : ""}`} />
            {pinned ? "Pinned" : "Pin"}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowAlertInput((v) => !v);
              if (price && !quickAlertTarget) {
                setQuickAlertTarget(
                  formatPrice(price.price * 1.02, selectedMarket).replace(/,/g, ""),
                );
              }
            }}
            className="h-9 px-3 flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#0F1623] text-slate-300 hover:text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            <BellPlus className="w-3.5 h-3.5" />
            Alert
          </button>
        </div>
      </div>

      {/* Inline Quick Alert Bar */}
      {showAlertInput && (
        <form
          onSubmit={handleQuickAlert}
          className="flex flex-wrap items-center gap-3 bg-[#0F1623] border border-slate-800 rounded-lg px-4 py-3"
        >
          <span className="text-xs text-slate-300">
            Notify when <strong className="font-mono">{selectedSymbol}</strong> crosses:
          </span>
          <input
            type="number"
            step="any"
            required
            value={quickAlertTarget}
            onChange={(e) => setQuickAlertTarget(e.target.value)}
            className="h-8 w-36 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="h-8 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-md text-xs font-medium"
          >
            Save Alert
          </button>
          <button
            type="button"
            onClick={() => setShowAlertInput(false)}
            className="h-8 px-2 text-xs text-slate-400 hover:text-slate-200"
          >
            Cancel
          </button>
        </form>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Spot Price"
          value={price ? `$${formatPrice(price.price, selectedMarket)}` : "—"}
          meta={
            price
              ? `${price.change24h >= 0 ? "+" : ""}${price.change24h.toFixed(2)}% (24h)`
              : "Fetching..."
          }
          tone={
            price
              ? price.change24h >= 0
                ? "emerald"
                : "rose"
              : "default"
          }
        />
        <StatCard
          label="AI Signal"
          value={prediction?.signal ?? "—"}
          meta={
            prediction
              ? `${prediction.confidence.toFixed(1)}% confidence · R:R ${prediction.riskReward}`
              : "Analyzing..."
          }
          tone={
            prediction?.signal === "BUY"
              ? "emerald"
              : prediction?.signal === "SELL"
                ? "rose"
                : "amber"
          }
        />
        <StatCard
          label="24h Volume"
          value={price ? `${(price.volume24h / 1_000_000).toFixed(2)}M` : "—"}
          meta={`Trend: ${indicators?.trend ?? "—"}`}
        />
        <StatCard
          label="Market Signals"
          value={String(signals.length)}
          meta={`${selectedMarket} · >=70% confidence`}
        />
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <PriceChart
            symbol={selectedSymbol}
            market={selectedMarket}
            signal={prediction?.signal}
            timeframe={timeframe}
            onTimeframeChange={setTimeframe}
            levels={{
              entry: prediction?.entryPrice,
              stopLoss: prediction?.stopLoss,
              takeProfit: prediction?.takeProfit,
              support: indicators?.support,
              resistance: indicators?.resistance,
            }}
          />

          {indicators && <IndicatorPanel indicators={indicators} />}

          {prediction && (
            <AIAnalysisPanel prediction={prediction} symbol={selectedSymbol} />
          )}
        </div>

        <div className="space-y-6">
          <QuickTrade
            symbol={selectedSymbol}
            market={selectedMarket}
            price={price?.price || 0}
            prediction={prediction}
          />

          <div className="bg-[#0F1623] rounded-lg border border-slate-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-slate-100">
                Top Signals
              </h3>
              <button
                type="button"
                onClick={() => navigate("/signals")}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                View all
              </button>
            </div>
            <div className="space-y-3">
              {signals.slice(0, 4).map((signal, index) => (
                <SignalCard
                  key={`${signal.symbol}-${index}`}
                  signal={{ ...signal, market: selectedMarket }}
                  onOpenChart={() => selectAsset(selectedMarket, signal.symbol)}
                />
              ))}
              {signals.length === 0 && (
                <p className="text-sm text-slate-500 text-center py-6">
                  No signals meet the 70% threshold right now.
                </p>
              )}
            </div>
          </div>

          <div className="bg-[#0F1623] rounded-lg border border-slate-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-slate-100 capitalize">
                {selectedMarket} Overview
              </h3>
              <button
                type="button"
                onClick={() => navigate("/watchlist")}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Watchlist
              </button>
            </div>
            <div className="space-y-1.5">
              {SUPPORTED_SYMBOLS[selectedMarket].slice(0, 6).map((symbol) => (
                <MarketCard
                  key={symbol}
                  symbol={symbol}
                  market={selectedMarket}
                  isActive={symbol === selectedSymbol}
                  onClick={() => selectAsset(selectedMarket, symbol)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  meta,
  tone = "default",
}: {
  label: string;
  value: string;
  meta: string;
  tone?: "default" | "emerald" | "rose" | "amber";
}) {
  const valueTone =
    tone === "emerald"
      ? "text-emerald-400"
      : tone === "rose"
        ? "text-rose-400"
        : tone === "amber"
          ? "text-amber-400"
          : "text-slate-100";
  return (
    <div className="bg-[#0F1623] rounded-lg border border-slate-800 p-4">
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`text-xl font-mono font-semibold mt-1.5 tabular-nums ${valueTone}`}>
        {value}
      </p>
      <p className="text-xs text-slate-500 mt-1 tabular-nums">{meta}</p>
    </div>
  );
}
