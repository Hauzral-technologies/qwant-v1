import { useEffect, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/providers/trpc";
import { Button } from "@/components/ui/button";
import { useTradingStore } from "@/lib/trading-store";
import { formatCurrency, formatPrice, type MarketType } from "@/lib/trading";

interface QuickTradeProps {
  symbol: string;
  market: MarketType;
  price: number;
  prediction?: {
    signal: "BUY" | "SELL" | "HOLD";
    entryPrice: number;
    stopLoss: number;
    takeProfit: number;
  } | null;
}

export default function QuickTrade({
  symbol,
  market,
  price,
  prediction,
}: QuickTradeProps) {
  const { settings } = useTradingStore();
  const [riskPercent, setRiskPercent] = useState(settings.riskPerTrade || 2);
  const [stopLossInput, setStopLossInput] = useState("");
  const [takeProfitInput, setTakeProfitInput] = useState("");

  useEffect(() => {
    setStopLossInput("");
    setTakeProfitInput("");
  }, [symbol]);

  const utils = trpc.useUtils();
  const portfolioQuery = trpc.trades.portfolio.useQuery({
    userId: "default",
  });

  const openTrade = trpc.trades.open.useMutation({
    onSuccess: (_data, vars) => {
      utils.trades.portfolio.invalidate();
      utils.trades.history.invalidate();
      toast.success(
        `Opened ${vars.signal} paper position on ${vars.symbol} at $${formatPrice(vars.entryPrice, market)}`,
      );
    },
    onError: (err) => {
      toast.error(err.message || "Failed to place trade");
    },
  });

  const portfolio = portfolioQuery.data;
  const riskDollars = ((portfolio?.balance ?? 10000) * riskPercent) / 100;

  const applyAiLevels = () => {
    if (!prediction) return;
    setStopLossInput(String(prediction.stopLoss));
    setTakeProfitInput(String(prediction.takeProfit));
    toast("Applied AI suggested TP/SL levels");
  };

  const handleTrade = (signal: "BUY" | "SELL") => {
    if (!price) return;
    const defaultSL = signal === "BUY" ? price * 0.985 : price * 1.015;
    const defaultTP = signal === "BUY" ? price * 1.03 : price * 0.97;
    const sl = parseFloat(stopLossInput) || defaultSL;
    const tp = parseFloat(takeProfitInput) || defaultTP;

    openTrade.mutate({
      userId: "default",
      symbol,
      signal,
      entryPrice: price,
      stopLoss: sl,
      takeProfit: tp,
      riskPercent,
    });
  };

  const activeSL = parseFloat(stopLossInput);
  const estUnits =
    price > 0 && activeSL > 0 && Math.abs(price - activeSL) > 0
      ? riskDollars / Math.abs(price - activeSL)
      : price > 0
        ? riskDollars / (price * 0.015)
        : 0;

  return (
    <div className="bg-[#0F1623] rounded-lg border border-slate-800 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-slate-100">
          Paper Execution
        </h3>
        <span className="text-xs font-mono text-slate-400">{symbol}</span>
      </div>

      {portfolio && (
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 py-3 border-y border-slate-800/80 text-xs">
          <div>
            <p className="text-slate-400">Balance</p>
            <p className="font-mono text-sm font-semibold text-slate-100 tabular-nums mt-0.5">
              {formatCurrency(portfolio.balance)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Equity</p>
            <p className="font-mono text-sm font-semibold text-slate-100 tabular-nums mt-0.5">
              {formatCurrency(portfolio.equity)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Total P&L</p>
            <p
              className={`font-mono text-sm font-semibold tabular-nums mt-0.5 ${
                portfolio.totalProfit >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {formatCurrency(portfolio.totalProfit, true)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Open Positions</p>
            <p className="font-mono text-sm font-semibold text-slate-100 tabular-nums mt-0.5">
              {portfolio.openPositions.length}
            </p>
          </div>
        </div>
      )}

      {/* Risk Slider */}
      <div>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-slate-400">Risk per trade</span>
          <span className="font-mono text-slate-100 tabular-nums">
            {riskPercent}% · {formatCurrency(riskDollars)}
          </span>
        </div>
        <input
          type="range"
          min="0.5"
          max="10"
          step="0.5"
          value={riskPercent}
          onChange={(e) => setRiskPercent(parseFloat(e.target.value))}
          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
        />
      </div>

      {/* Optional Custom SL/TP */}
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">
            Stop Loss (optional)
          </label>
          <input
            type="number"
            step="any"
            placeholder={price ? formatPrice(price * 0.985, market) : "Auto"}
            value={stopLossInput}
            onChange={(e) => setStopLossInput(e.target.value)}
            className="w-full h-8 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-xs font-mono text-rose-400 placeholder-slate-600 focus:outline-none focus:border-rose-500"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">
            Take Profit (optional)
          </label>
          <input
            type="number"
            step="any"
            placeholder={price ? formatPrice(price * 1.03, market) : "Auto"}
            value={takeProfitInput}
            onChange={(e) => setTakeProfitInput(e.target.value)}
            className="w-full h-8 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-xs font-mono text-emerald-400 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
        <span>Est. size</span>
        <span className="font-mono text-slate-200">
          {estUnits > 0 ? `${estUnits.toFixed(4)} units` : "—"}
        </span>
      </div>

      {prediction && prediction.signal !== "HOLD" && (
        <button
          type="button"
          onClick={applyAiLevels}
          className="w-full py-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 border border-slate-800 hover:border-blue-500/40 rounded-md transition-colors"
        >
          Apply AI Levels (TP ${formatPrice(prediction.takeProfit, market)} / SL $
          {formatPrice(prediction.stopLoss, market)})
        </button>
      )}

      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <Button
          onClick={() => handleTrade("BUY")}
          disabled={!price || openTrade.isPending}
          className="h-10 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
        >
          Buy
        </Button>
        <Button
          onClick={() => handleTrade("SELL")}
          disabled={!price || openTrade.isPending}
          className="h-10 bg-rose-600 hover:bg-rose-500 text-white font-semibold"
        >
          Sell
        </Button>
      </div>
    </div>
  );
}
