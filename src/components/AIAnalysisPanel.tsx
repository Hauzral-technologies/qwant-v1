interface AIAnalysisPanelProps {
  prediction: {
    signal: "BUY" | "SELL" | "HOLD";
    confidence: number;
    probability: {
      buy: number;
      sell: number;
      hold: number;
    };
    technicalScore: number;
    aiScore: number;
    sentimentScore: number;
    riskScore: number;
    reasons: string[];
    entryPrice: number;
    stopLoss: number;
    takeProfit: number;
    riskReward: string;
    llmAnalysis?: {
      reasoning: string;
      riskNotes: string[];
      marketRegime: string;
      keyLevels: { type: "support" | "resistance"; price: number }[];
    } | null;
  };
  symbol: string;
}

export default function AIAnalysisPanel({
  prediction,
  symbol,
}: AIAnalysisPanelProps) {
  const signalTone =
    prediction.signal === "BUY"
      ? "text-emerald-400"
      : prediction.signal === "SELL"
        ? "text-rose-400"
        : "text-amber-400";

  return (
    <div className="bg-[#0F1623] rounded-lg border border-slate-800 p-5 space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-800/80">
        <div>
          <h3 className="text-base font-semibold text-slate-100">
            Ensemble Signal Analysis — {symbol}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Technical, regression, sentiment, and risk weighting
          </p>
        </div>
        <div className="flex items-baseline gap-2 tabular-nums">
          <span className={`text-lg font-mono font-bold ${signalTone}`}>
            {prediction.signal}
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-sm font-mono text-slate-200">
            {prediction.confidence.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Probability Bars */}
      <div className="grid grid-cols-3 gap-4">
        <ProbBar label="Buy" value={prediction.probability.buy} color="bg-emerald-500" />
        <ProbBar label="Sell" value={prediction.probability.sell} color="bg-rose-500" />
        <ProbBar label="Hold" value={prediction.probability.hold} color="bg-amber-500" />
      </div>

      {/* Component Scores */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-800/80 tabular-nums">
        <Score label="Technical" value={prediction.technicalScore} />
        <Score label="Model" value={prediction.aiScore} />
        <Score label="Sentiment" value={prediction.sentimentScore} />
        <Score label="Risk" value={prediction.riskScore} invert />
      </div>

      {/* Levels */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm tabular-nums">
        <div>
          <p className="text-xs text-slate-400">Entry</p>
          <p className="font-mono font-semibold text-slate-100 mt-1">
            ${prediction.entryPrice.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Take Profit</p>
          <p className="font-mono font-semibold text-emerald-400 mt-1">
            ${prediction.takeProfit.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Stop Loss</p>
          <p className="font-mono font-semibold text-rose-400 mt-1">
            ${prediction.stopLoss.toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Risk / Reward</p>
          <p className="font-mono font-semibold text-slate-100 mt-1">
            {prediction.riskReward}
          </p>
        </div>
      </div>

      {prediction.llmAnalysis && (
        <div className="pt-4 border-t border-slate-800/80 space-y-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-200">Market Insight</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400 capitalize">
              Regime: {prediction.llmAnalysis.marketRegime}
            </span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            {prediction.llmAnalysis.reasoning}
          </p>
        </div>
      )}

      {/* Key Factors */}
      <div className="pt-4 border-t border-slate-800/80">
        <p className="text-xs font-medium text-slate-400 mb-2">Key Factors</p>
        <ul className="space-y-1.5 text-sm text-slate-300">
          {prediction.reasons.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="text-slate-600 select-none">–</span>
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ProbBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono text-slate-200">{value.toFixed(1)}%</span>
      </div>
      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-300`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

function Score({
  label,
  value,
  invert,
}: {
  label: string;
  value: number;
  invert?: boolean;
}) {
  const tone = invert
    ? value < 35
      ? "text-emerald-400"
      : value < 65
        ? "text-amber-400"
        : "text-rose-400"
    : value >= 65
      ? "text-emerald-400"
      : value >= 40
        ? "text-amber-400"
        : "text-rose-400";
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`text-base font-mono font-semibold mt-1 ${tone}`}>
        {value.toFixed(0)} / 100
      </p>
    </div>
  );
}
