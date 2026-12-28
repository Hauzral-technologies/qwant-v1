import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowUpRight } from "lucide-react";
import { trpc } from "@/providers/trpc";
import {
  MARKETS,
  SUPPORTED_SYMBOLS,
  formatCurrency,
  formatPrice,
  type MarketType,
} from "@/lib/trading";
import { useTradingStore } from "@/lib/trading-store";

export default function Tools() {
  const { settings } = useTradingStore();
  const navigate = useNavigate();

  const [balance, setBalance] = useState(settings.defaultBalance || 10000);
  const [riskPct, setRiskPct] = useState(settings.riskPerTrade || 2);
  const [side, setSide] = useState<"LONG" | "SHORT">("LONG");
  const [entry, setEntry] = useState(108450);
  const [stopLoss, setStopLoss] = useState(106200);
  const [takeProfit, setTakeProfit] = useState(113500);
  const [leverage, setLeverage] = useState(1);
  const [feePct, setFeePct] = useState(0.1);

  const [scanMarket, setScanMarket] = useState<MarketType>("crypto");

  const calc = useMemo(() => {
    const riskDollars = (balance * riskPct) / 100;
    const stopDist = Math.abs(entry - stopLoss);
    const targetDist = Math.abs(takeProfit - entry);
    const stopPct = entry > 0 ? (stopDist / entry) * 100 : 0;
    const targetPct = entry > 0 ? (targetDist / entry) * 100 : 0;

    const validDirection =
      side === "LONG"
        ? stopLoss < entry && takeProfit > entry
        : stopLoss > entry && takeProfit < entry;

    const units = stopDist > 0 ? riskDollars / stopDist : 0;
    const notional = units * entry;
    const marginRequired = leverage > 0 ? notional / leverage : notional;
    const estFees = (notional * (feePct / 100)) * 2;
    const grossReward = units * targetDist;
    const netReward = grossReward - estFees;
    const netRisk = riskDollars + estFees;
    const rr = stopDist > 0 ? targetDist / stopDist : 0;
    const breakevenWr = rr > 0 ? (1 / (1 + rr)) * 100 : 0;
    const estLiqPrice =
      leverage > 1
        ? side === "LONG"
          ? entry * (1 - 0.9 / leverage)
          : entry * (1 + 0.9 / leverage)
        : null;

    return {
      riskDollars,
      stopDist,
      targetDist,
      stopPct,
      targetPct,
      validDirection,
      units,
      notional,
      marginRequired,
      estFees,
      grossReward,
      netReward,
      netRisk,
      rr,
      breakevenWr,
      estLiqPrice,
    };
  }, [balance, riskPct, side, entry, stopLoss, takeProfit, leverage, feePct]);

  const totalBar = calc.stopPct + calc.targetPct || 1;
  const riskBarPct = Math.max(8, Math.min(92, (calc.stopPct / totalBar) * 100));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
          Risk Calculator & Market Scanner
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Size positions accurately before entering a trade and compare live technical regimes across a market.
        </p>
      </div>

      {/* Position Sizing Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-[#0F1623] border border-slate-800 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">
              Position Parameters
            </h2>
            <div className="flex p-0.5 bg-[#090D16] border border-slate-800 rounded-md">
              {(["LONG", "SHORT"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSide(s);
                    if (s === "SHORT" && stopLoss < entry) {
                      setStopLoss(Number((entry * 1.02).toFixed(4)));
                      setTakeProfit(Number((entry * 0.95).toFixed(4)));
                    } else if (s === "LONG" && stopLoss > entry) {
                      setStopLoss(Number((entry * 0.98).toFixed(4)));
                      setTakeProfit(Number((entry * 1.05).toFixed(4)));
                    }
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                    side === s
                      ? s === "LONG"
                        ? "bg-emerald-600/20 text-emerald-400"
                        : "bg-rose-600/20 text-rose-400"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Account Balance ($)">
              <input
                type="number"
                step="any"
                min="1"
                value={balance}
                onChange={(e) => setBalance(Math.max(0, Number(e.target.value)))}
                className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </Field>
            <Field label="Risk per Trade (%)">
              <input
                type="number"
                step="0.25"
                min="0.1"
                max="25"
                value={riskPct}
                onChange={(e) => setRiskPct(Math.max(0, Number(e.target.value)))}
                className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Field label="Entry Price">
              <input
                type="number"
                step="any"
                value={entry}
                onChange={(e) => setEntry(Number(e.target.value))}
                className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </Field>
            <Field label="Stop Loss">
              <input
                type="number"
                step="any"
                value={stopLoss}
                onChange={(e) => setStopLoss(Number(e.target.value))}
                className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-rose-400 focus:outline-none focus:border-rose-500"
              />
            </Field>
            <Field label="Take Profit">
              <input
                type="number"
                step="any"
                value={takeProfit}
                onChange={(e) => setTakeProfit(Number(e.target.value))}
                className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Leverage (x)">
              <input
                type="number"
                step="1"
                min="1"
                max="100"
                value={leverage}
                onChange={(e) => setLeverage(Math.max(1, Number(e.target.value)))}
                className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </Field>
            <Field label="Fee per side (%)">
              <input
                type="number"
                step="0.01"
                min="0"
                max="5"
                value={feePct}
                onChange={(e) => setFeePct(Math.max(0, Number(e.target.value)))}
                className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </Field>
          </div>

          {!calc.validDirection && (
            <p className="text-xs text-amber-400">
              For a {side} trade, stop loss should be{" "}
              {side === "LONG" ? "below" : "above"} entry and take profit{" "}
              {side === "LONG" ? "above" : "below"} entry.
            </p>
          )}
        </div>

        <div className="lg:col-span-7 bg-[#0F1623] border border-slate-800 rounded-lg p-5 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-100">
              Sizing Output
            </h2>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              R:R 1 : {calc.rr.toFixed(2)} · Breakeven {calc.breakevenWr.toFixed(1)}% win rate
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5 py-2 border-y border-slate-800/80">
            <Metric label="Position Size" value={`${calc.units.toFixed(4)} units`} />
            <Metric label="Notional Value" value={formatCurrency(calc.notional)} />
            <Metric label="Margin Required" value={formatCurrency(calc.marginRequired)} />
            <Metric
              label="Risk at Stop"
              value={`-${formatCurrency(calc.netRisk)}`}
              sub={`${calc.stopPct.toFixed(2)}% move · incl. fees`}
              tone="rose"
            />
            <Metric
              label="Net Target Profit"
              value={formatCurrency(calc.netReward, true)}
              sub={`${calc.targetPct.toFixed(2)}% move · incl. fees`}
              tone="emerald"
            />
            <Metric
              label="Est. Round-Trip Fees"
              value={formatCurrency(calc.estFees)}
              sub={calc.estLiqPrice ? `Est. Liq $${formatPrice(calc.estLiqPrice)}` : "Spot / 1x"}
            />
          </div>

          {/* Visual R:R Ratio Bar */}
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2 tabular-nums">
              <span>Risk ({calc.stopPct.toFixed(2)}%)</span>
              <span>Reward ({calc.targetPct.toFixed(2)}%)</span>
            </div>
            <div className="h-3 w-full rounded-sm overflow-hidden flex bg-slate-800">
              <div
                className="bg-rose-500/80 transition-all duration-200"
                style={{ width: `${riskBarPct}%` }}
              />
              <div
                className="bg-emerald-500/80 transition-all duration-200"
                style={{ width: `${100 - riskBarPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[0.5, 1, 2, 3].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRiskPct(preset)}
                className={`px-3 py-1.5 text-xs font-mono rounded-md border transition-colors ${
                  riskPct === preset
                    ? "border-blue-500 text-blue-400 bg-blue-500/10"
                    : "border-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                {preset}% risk
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Technical Market Scanner */}
      <section className="bg-[#0F1623] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Technical Snapshot Matrix
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live 1h indicator readings across top symbols.
            </p>
          </div>
          <div className="flex p-0.5 bg-[#090D16] border border-slate-800 rounded-md">
            {MARKETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setScanMarket(m)}
                className={`px-3 py-1 text-xs font-medium rounded capitalize transition-colors ${
                  scanMarket === m
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="text-left font-medium px-5 py-3">Symbol</th>
                <th className="text-right font-medium px-4 py-3">Price</th>
                <th className="text-right font-medium px-4 py-3">24h</th>
                <th className="text-left font-medium px-4 py-3">Trend</th>
                <th className="text-right font-medium px-4 py-3">RSI (14)</th>
                <th className="text-right font-medium px-4 py-3">Support</th>
                <th className="text-right font-medium px-4 py-3">Resistance</th>
                <th className="text-right font-medium px-5 py-3">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {SUPPORTED_SYMBOLS[scanMarket].slice(0, 6).map((symbol) => (
                <ScannerRow
                  key={`${scanMarket}-${symbol}`}
                  symbol={symbol}
                  market={scanMarket}
                  onOpen={() =>
                    navigate(`/?symbol=${encodeURIComponent(symbol)}&market=${scanMarket}`)
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs text-slate-400 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function Metric({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "emerald" | "rose";
}) {
  const color =
    tone === "emerald"
      ? "text-emerald-400"
      : tone === "rose"
        ? "text-rose-400"
        : "text-slate-100";
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`text-lg font-mono font-semibold mt-1 tabular-nums ${color}`}>
        {value}
      </p>
      {sub && <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{sub}</p>}
    </div>
  );
}

function ScannerRow({
  symbol,
  market,
  onOpen,
}: {
  symbol: string;
  market: MarketType;
  onOpen: () => void;
}) {
  const priceQuery = trpc.market.price.useQuery({ symbol, market });
  const indQuery = trpc.market.indicators.useQuery({ symbol, market, timeframe: "1h" });
  const price = priceQuery.data;
  const ind = indQuery.data;

  const rsi = ind?.rsi14;
  const rsiColor =
    rsi == null
      ? "text-slate-500"
      : rsi < 30
        ? "text-emerald-400"
        : rsi > 70
          ? "text-rose-400"
          : "text-slate-200";

  const trendColor =
    ind?.trend === "bullish"
      ? "text-emerald-400"
      : ind?.trend === "bearish"
        ? "text-rose-400"
        : "text-amber-400";

  return (
    <tr className="hover:bg-slate-800/35 transition-colors">
      <td className="px-5 py-3 font-mono font-semibold text-slate-100">
        {symbol}
      </td>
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
          "—"
        )}
      </td>
      <td className={`px-4 py-3 capitalize font-medium ${trendColor}`}>
        {ind?.trend ?? "—"}
      </td>
      <td className={`px-4 py-3 text-right font-mono tabular-nums ${rsiColor}`}>
        {rsi != null ? rsi.toFixed(1) : "—"}
      </td>
      <td className="px-4 py-3 text-right font-mono text-slate-300 tabular-nums">
        {ind?.support != null ? `$${formatPrice(ind.support, market)}` : "—"}
      </td>
      <td className="px-4 py-3 text-right font-mono text-slate-300 tabular-nums">
        {ind?.resistance != null ? `$${formatPrice(ind.resistance, market)}` : "—"}
      </td>
      <td className="px-5 py-3 text-right">
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
        >
          Chart
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </td>
    </tr>
  );
}
