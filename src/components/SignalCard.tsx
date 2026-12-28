import { ArrowUpRight } from "lucide-react";
import { formatPrice, type MarketType } from "@/lib/trading";

interface SignalCardProps {
  signal: {
    symbol: string;
    market?: MarketType;
    signal: "BUY" | "SELL" | "HOLD";
    confidence: number;
    entryPrice: number;
    stopLoss: number;
    takeProfit: number;
    riskReward: string;
    reasons: string[];
  };
  onOpenChart?: () => void;
  onPaperTrade?: () => void;
}

export default function SignalCard({
  signal,
  onOpenChart,
  onPaperTrade,
}: SignalCardProps) {
  const tone =
    signal.signal === "BUY"
      ? "text-emerald-400"
      : signal.signal === "SELL"
        ? "text-rose-400"
        : "text-amber-400";

  return (
    <div className="bg-[#0F1623] rounded-lg border border-slate-800 p-4 hover:border-slate-700 transition-colors">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-sm font-semibold text-slate-100 truncate">
            {signal.symbol}
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className={`font-mono text-xs font-semibold ${tone}`}>
            {signal.signal}
          </span>
        </div>
        <span className="font-mono text-xs text-slate-300 tabular-nums shrink-0">
          {signal.confidence.toFixed(1)}%
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-800/70 text-xs tabular-nums">
        <div>
          <p className="text-slate-500">Entry</p>
          <p className="font-mono text-slate-200 mt-0.5">
            ${formatPrice(signal.entryPrice, signal.market)}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Target</p>
          <p className="font-mono text-emerald-400 mt-0.5">
            ${formatPrice(signal.takeProfit, signal.market)}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Stop</p>
          <p className="font-mono text-rose-400 mt-0.5">
            ${formatPrice(signal.stopLoss, signal.market)}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 tabular-nums">
        <span>R:R {signal.riskReward}</span>
        {signal.reasons[0] && (
          <span className="truncate ml-3 max-w-[65%] text-right">
            {signal.reasons[0]}
          </span>
        )}
      </div>

      {(onOpenChart || onPaperTrade) && (
        <div className="mt-3 pt-3 border-t border-slate-800/70 flex items-center justify-between gap-2">
          {onOpenChart ? (
            <button
              type="button"
              onClick={onOpenChart}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-white transition-colors"
            >
              Open chart
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span />
          )}
          {onPaperTrade && signal.signal !== "HOLD" && (
            <button
              type="button"
              onClick={onPaperTrade}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                signal.signal === "BUY"
                  ? "bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30"
                  : "bg-rose-600/20 text-rose-400 hover:bg-rose-600/30"
              }`}
            >
              Paper {signal.signal}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
