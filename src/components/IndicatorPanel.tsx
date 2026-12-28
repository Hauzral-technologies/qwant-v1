interface IndicatorPanelProps {
  indicators: {
    rsi14: number | null;
    macd: number | null;
    macdSignal: number | null;
    macdHistogram: number | null;
    ema20: number | null;
    ema50: number | null;
    sma20: number | null;
    sma50: number | null;
    bbUpper: number | null;
    bbMiddle: number | null;
    bbLower: number | null;
    atr14: number | null;
    vwap: number | null;
    trend: "bullish" | "bearish" | "neutral";
    support: number | null;
    resistance: number | null;
  };
}

export default function IndicatorPanel({ indicators }: IndicatorPanelProps) {
  const trendTone =
    indicators.trend === "bullish"
      ? "text-emerald-400"
      : indicators.trend === "bearish"
        ? "text-rose-400"
        : "text-amber-400";

  const rsiTone =
    indicators.rsi14 == null
      ? "text-slate-400"
      : indicators.rsi14 < 30
        ? "text-emerald-400"
        : indicators.rsi14 > 70
          ? "text-rose-400"
          : "text-slate-100";

  return (
    <div className="bg-[#0F1623] rounded-lg border border-slate-800 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-slate-100">
          Technical Indicators
        </h3>
        <span className={`text-xs font-mono font-semibold capitalize ${trendTone}`}>
          {indicators.trend} trend
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 pb-4 border-b border-slate-800/80">
        <Cell label="RSI (14)" value={indicators.rsi14?.toFixed(2) ?? "—"} className={rsiTone} />
        <Cell
          label="MACD"
          value={indicators.macd?.toFixed(4) ?? "—"}
          className={
            indicators.macd != null && indicators.macd >= 0
              ? "text-emerald-400"
              : "text-rose-400"
          }
        />
        <Cell
          label="MACD Histogram"
          value={indicators.macdHistogram?.toFixed(4) ?? "—"}
          className={
            indicators.macdHistogram != null && indicators.macdHistogram >= 0
              ? "text-emerald-400"
              : "text-rose-400"
          }
        />
        <Cell label="ATR (14)" value={indicators.atr14?.toFixed(2) ?? "—"} />
        <Cell label="EMA 20" value={indicators.ema20?.toFixed(2) ?? "—"} />
        <Cell label="EMA 50" value={indicators.ema50?.toFixed(2) ?? "—"} />
        <Cell label="SMA 20" value={indicators.sma20?.toFixed(2) ?? "—"} />
        <Cell label="VWAP" value={indicators.vwap?.toFixed(2) ?? "—"} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 pt-4">
        <Cell
          label="Support"
          value={indicators.support?.toFixed(2) ?? "—"}
          className="text-emerald-400"
        />
        <Cell
          label="Resistance"
          value={indicators.resistance?.toFixed(2) ?? "—"}
          className="text-rose-400"
        />
        <Cell label="BB Upper" value={indicators.bbUpper?.toFixed(2) ?? "—"} />
        <Cell label="BB Lower" value={indicators.bbLower?.toFixed(2) ?? "—"} />
      </div>
    </div>
  );
}

function Cell({
  label,
  value,
  className = "text-slate-100",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`text-sm font-mono font-semibold mt-1 tabular-nums ${className}`}>
        {value}
      </p>
    </div>
  );
}
