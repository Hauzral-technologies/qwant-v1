import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Download, Loader2, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/providers/trpc";
import { Button } from "@/components/ui/button";
import { useTradingStore } from "@/lib/trading-store";
import { downloadCSV, formatCurrency, type MarketType } from "@/lib/trading";

const QUANT_MARKETS = [
  { id: "crypto", name: "Crypto" },
  { id: "stocks", name: "Stocks" },
  { id: "commodities", name: "Commodities" },
  { id: "forex", name: "Forex" },
] as const;

const QUANT_TIMEFRAMES = [
  { id: "1d", name: "1 Day" },
  { id: "4h", name: "4 Hours" },
  { id: "1h", name: "1 Hour" },
  { id: "1w", name: "1 Week" },
] as const;

const STRATEGIES = [
  {
    id: "fib_retrace",
    name: "Fibonacci Retracement",
    description: "Pullback into 0.382/0.5/0.618 with market structure",
  },
  {
    id: "fib_extension",
    name: "Fibonacci Extension",
    description: "Momentum breakout targeting 1.272–1.618 extensions",
  },
  {
    id: "breakout",
    name: "Breakout",
    description: "N-bar range breakout with ATR stop",
  },
  {
    id: "trend_follow",
    name: "EMA Trend",
    description: "EMA 20/50 crossover baseline",
  },
] as const;

export default function Backtest() {
  const { backtestRuns, addBacktestRun, clearBacktestRuns, settings } =
    useTradingStore();

  const [symbol, setSymbol] = useState("BTCUSDT");
  const [market, setMarket] = useState<MarketType>("crypto");
  const [timeframe, setTimeframe] = useState<"1d" | "4h" | "1h" | "1w">("1d");
  const [strategy, setStrategy] = useState<
    "fib_retrace" | "fib_extension" | "breakout" | "trend_follow"
  >("fib_retrace");
  const [initialBalance, setInitialBalance] = useState(
    settings.defaultBalance || 10000,
  );
  const [riskPerTrade, setRiskPerTrade] = useState(1);

  const backtestQuery = trpc.quant.run.useQuery(
    { symbol, market, timeframe, strategy, initialBalance, riskPerTrade },
    { enabled: false },
  );

  const compareQuery = trpc.quant.compare.useQuery(
    { symbol, market, timeframe },
    { enabled: false },
  );

  const [reportMarket, setReportMarket] = useState<"all" | MarketType>("all");
  const reportQuery = trpc.quant.report.useQuery(
    { market: reportMarket },
    { enabled: false },
  );

  const result = backtestQuery.data;
  const metrics = result?.metrics;

  useEffect(() => {
    if (!metrics) return;
    addBacktestRun({
      symbol,
      market,
      timeframe,
      strategy,
      totalReturnPct: metrics.totalReturnPct,
      winRate: metrics.winRate,
      sharpe: metrics.sharpe,
      maxDrawdownPct: metrics.maxDrawdownPct,
      totalTrades: metrics.totalTrades,
      profitFactor: Number.isFinite(metrics.profitFactor)
        ? metrics.profitFactor
        : 0,
      initialBalance: metrics.initialBalance,
      finalEquity: metrics.finalEquity,
    });
    // Save only when a fresh backtest result arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backtestQuery.dataUpdatedAt]);

  const actionable = reportQuery.data?.filter(
    (r) => r.signal && r.signal.dir !== "HOLD" && r.error == null,
  );

  const runBacktest = () => {
    backtestQuery.refetch();
    compareQuery.refetch();
  };

  const handleExportReport = () => {
    if (!actionable || actionable.length === 0) {
      toast("Load today's report first to export");
      return;
    }
    downloadCSV(
      `qwant-quant-report-${new Date().toISOString().slice(0, 10)}.csv`,
      actionable.map((r) => ({
        market: r.market,
        symbol: r.symbol,
        signal: r.signal!.dir,
        confidence: r.signal!.confidence,
        entry: r.signal!.entry ?? "",
        stopLoss: r.signal!.stopLoss ?? "",
        takeProfit: r.signal!.takeProfit ?? "",
        trend: r.structure?.trend ?? "",
      })),
    );
    toast.success("Exported daily quant report CSV");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
          Quant Backtest Engine
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Test market-structure and Fibonacci strategies with customizable capital and risk rules.
        </p>
      </div>

      {/* Config */}
      <div className="bg-[#0F1623] rounded-lg border border-slate-800 p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Symbol</label>
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Market</label>
            <select
              value={market}
              onChange={(e) => setMarket(e.target.value as MarketType)}
              className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {QUANT_MARKETS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Timeframe</label>
            <select
              value={timeframe}
              onChange={(e) =>
                setTimeframe(e.target.value as "1d" | "4h" | "1h" | "1w")
              }
              className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {QUANT_TIMEFRAMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Starting Capital ($)
            </label>
            <input
              type="number"
              min="100"
              step="100"
              value={initialBalance}
              onChange={(e) =>
                setInitialBalance(Math.max(100, Number(e.target.value)))
              }
              className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Risk / Trade (%)
            </label>
            <input
              type="number"
              min="0.1"
              max="10"
              step="0.25"
              value={riskPerTrade}
              onChange={(e) =>
                setRiskPerTrade(Math.max(0.1, Number(e.target.value)))
              }
              className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex items-end">
            <Button
              onClick={runBacktest}
              disabled={backtestQuery.isFetching}
              className="w-full h-9 bg-blue-600 hover:bg-blue-500 text-white"
            >
              {backtestQuery.isFetching ? (
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
              ) : (
                <Play className="w-4 h-4 mr-1.5" />
              )}
              {backtestQuery.isFetching ? "Running..." : "Run Backtest"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {STRATEGIES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStrategy(s.id)}
              className={`p-3.5 rounded-md border text-left transition-colors ${
                strategy === s.id
                  ? "border-blue-500/70 bg-blue-500/10"
                  : "border-slate-800 bg-[#090D16] hover:border-slate-700"
              }`}
            >
              <p className="text-sm font-medium text-slate-100">{s.name}</p>
              <p className="text-xs text-slate-400 mt-1">{s.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {result && metrics && (
        <>
          <div className="bg-[#0F1623] rounded-lg border border-slate-800 p-5 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-800/80">
              <h2 className="text-base font-semibold text-slate-100">
                {symbol} — {STRATEGIES.find((s) => s.id === strategy)?.name}
              </h2>
              <p className="text-xs font-mono text-slate-400 tabular-nums">
                {metrics.period} · {metrics.totalTrades} trades · {riskPerTrade}% risk
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 tabular-nums">
              <Metric
                label="Total Return"
                value={`${metrics.totalReturnPct >= 0 ? "+" : ""}${metrics.totalReturnPct.toFixed(2)}%`}
                tone={metrics.totalReturnPct >= 0 ? "emerald" : "rose"}
              />
              <Metric
                label="CAGR"
                value={`${metrics.cagrPct >= 0 ? "+" : ""}${metrics.cagrPct.toFixed(2)}%`}
                tone={metrics.cagrPct >= 0 ? "emerald" : "rose"}
              />
              <Metric label="Win Rate" value={`${metrics.winRate.toFixed(1)}%`} />
              <Metric label="Sharpe Ratio" value={metrics.sharpe.toFixed(2)} />
              <Metric
                label="Max Drawdown"
                value={`-${metrics.maxDrawdownPct.toFixed(2)}%`}
                tone="rose"
              />
              <Metric
                label="Profit Factor"
                value={
                  Number.isFinite(metrics.profitFactor)
                    ? metrics.profitFactor.toFixed(2)
                    : "∞"
                }
              />
              <Metric
                label="Avg R-Multiple"
                value={`${metrics.avgRMultiple >= 0 ? "+" : ""}${metrics.avgRMultiple.toFixed(2)}R`}
                tone={metrics.avgRMultiple >= 0 ? "emerald" : "rose"}
              />
              <Metric
                label="Final Equity"
                value={formatCurrency(metrics.finalEquity)}
              />
            </div>

            {/* Recharts Equity Curve */}
            <div className="h-64 w-full pt-2 border-t border-slate-800/80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={result.equityCurve.map((p, idx) => ({
                    idx: idx + 1,
                    equity: Number(p.equity.toFixed(2)),
                  }))}
                >
                  <defs>
                    <linearGradient id="btFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor={metrics.totalReturnPct >= 0 ? "#10B981" : "#F43F5E"}
                        stopOpacity={0.22}
                      />
                      <stop
                        offset="100%"
                        stopColor={metrics.totalReturnPct >= 0 ? "#10B981" : "#F43F5E"}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="#1E293B"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="idx"
                    tick={{ fill: "#64748B", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    orientation="right"
                    tick={{ fill: "#64748B", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={76}
                    domain={["auto", "auto"]}
                    tickFormatter={(v) => `$${Number(v).toLocaleString()}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0C121E",
                      border: "1px solid #1E293B",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontFamily: '"JetBrains Mono", monospace',
                    }}
                    formatter={(v) => [formatCurrency(Number(v)), "Equity"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="equity"
                    stroke={metrics.totalReturnPct >= 0 ? "#10B981" : "#F43F5E"}
                    strokeWidth={2}
                    fill="url(#btFill)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Strategy Comparison */}
          {compareQuery.data && (
            <div className="bg-[#0F1623] rounded-lg border border-slate-800 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-800">
                <h3 className="text-base font-semibold text-slate-100">
                  Strategy Comparison — {symbol} ({timeframe})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs text-slate-400">
                      <th className="text-left font-medium px-5 py-3">Strategy</th>
                      <th className="text-right font-medium px-4 py-3">Return</th>
                      <th className="text-right font-medium px-4 py-3">CAGR</th>
                      <th className="text-right font-medium px-4 py-3">Win Rate</th>
                      <th className="text-right font-medium px-4 py-3">Trades</th>
                      <th className="text-right font-medium px-4 py-3">Sharpe</th>
                      <th className="text-right font-medium px-5 py-3">Max DD</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {compareQuery.data.map((item, i) => {
                      const row = item as {
                        strategy: string;
                        label?: string;
                        error?: string;
                        totalReturnPct?: number;
                        cagrPct?: number;
                        winRate?: number;
                        totalTrades?: number;
                        sharpe?: number;
                        maxDrawdownPct?: number;
                      };
                      return (
                        <tr key={i} className="hover:bg-slate-800/30">
                          <td className="px-5 py-3 text-slate-100 font-medium">
                            {row.label ?? row.strategy}
                          </td>
                          {row.error ? (
                            <td colSpan={6} className="px-5 py-3 text-right text-xs text-rose-400">
                              {row.error}
                            </td>
                          ) : (
                            <>
                              <td
                                className={`px-4 py-3 text-right font-mono tabular-nums ${
                                  (row.totalReturnPct ?? 0) >= 0
                                    ? "text-emerald-400"
                                    : "text-rose-400"
                                }`}
                              >
                                {(row.totalReturnPct ?? 0) >= 0 ? "+" : ""}
                                {(row.totalReturnPct ?? 0).toFixed(2)}%
                              </td>
                              <td
                                className={`px-4 py-3 text-right font-mono tabular-nums ${
                                  (row.cagrPct ?? 0) >= 0
                                    ? "text-emerald-400"
                                    : "text-rose-400"
                                }`}
                              >
                                {(row.cagrPct ?? 0) >= 0 ? "+" : ""}
                                {(row.cagrPct ?? 0).toFixed(2)}%
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                                {(row.winRate ?? 0).toFixed(1)}%
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-slate-300 tabular-nums">
                                {row.totalTrades ?? 0}
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                                {(row.sharpe ?? 0).toFixed(2)}
                              </td>
                              <td className="px-5 py-3 text-right font-mono text-rose-400 tabular-nums">
                                -{(row.maxDrawdownPct ?? 0).toFixed(1)}%
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Saved Run History */}
      {backtestRuns.length > 0 && (
        <section className="bg-[#0F1623] rounded-lg border border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-100">
              Recent Backtest Runs ({backtestRuns.length})
            </h3>
            <button
              type="button"
              onClick={clearBacktestRuns}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear history
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="text-left font-medium px-5 py-2.5">Symbol</th>
                  <th className="text-left font-medium px-4 py-2.5">Strategy</th>
                  <th className="text-left font-medium px-4 py-2.5">TF</th>
                  <th className="text-right font-medium px-4 py-2.5">Return</th>
                  <th className="text-right font-medium px-4 py-2.5">Win Rate</th>
                  <th className="text-right font-medium px-4 py-2.5">Sharpe</th>
                  <th className="text-right font-medium px-5 py-2.5">Final Equity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {backtestRuns.slice(0, 8).map((run) => (
                  <tr key={run.id} className="hover:bg-slate-800/30">
                    <td className="px-5 py-2.5 font-mono text-slate-100">
                      {run.symbol}
                    </td>
                    <td className="px-4 py-2.5 text-slate-300">
                      {STRATEGIES.find((s) => s.id === run.strategy)?.name ?? run.strategy}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-400">
                      {run.timeframe}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-mono tabular-nums ${
                        run.totalReturnPct >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {run.totalReturnPct >= 0 ? "+" : ""}
                      {run.totalReturnPct.toFixed(2)}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-200 tabular-nums">
                      {run.winRate.toFixed(1)}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-200 tabular-nums">
                      {run.sharpe.toFixed(2)}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono text-slate-100 tabular-nums">
                      {formatCurrency(run.finalEquity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Daily Quant Report */}
      <section className="bg-[#0F1623] rounded-lg border border-slate-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              Daily Quant Report
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Cross-market BUY/SELL setups with Fibonacci levels.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={reportMarket}
              onChange={(e) => setReportMarket(e.target.value as "all" | MarketType)}
              className="h-9 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-sm text-slate-100"
            >
              <option value="all">All Markets</option>
              {QUANT_MARKETS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <Button
              onClick={() => reportQuery.refetch()}
              disabled={reportQuery.isFetching}
              className="h-9 bg-blue-600 hover:bg-blue-500 text-white text-xs"
            >
              {reportQuery.isFetching && (
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
              )}
              {reportQuery.isFetching ? "Building..." : "Load Report"}
            </Button>
            {actionable && actionable.length > 0 && (
              <Button
                variant="outline"
                onClick={handleExportReport}
                className="h-9 border-slate-800 bg-[#090D16] text-slate-200 text-xs"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                CSV
              </Button>
            )}
          </div>
        </div>

        <div className="p-5">
          {reportQuery.error ? (
            <p className="text-rose-400 text-sm">{reportQuery.error.message}</p>
          ) : actionable && actionable.length > 0 ? (
            <div className="overflow-x-auto -mx-5 -my-5">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="text-left font-medium px-5 py-3">Market</th>
                    <th className="text-left font-medium px-4 py-3">Symbol</th>
                    <th className="text-left font-medium px-4 py-3">Signal</th>
                    <th className="text-right font-medium px-4 py-3">Conf</th>
                    <th className="text-right font-medium px-4 py-3">Entry</th>
                    <th className="text-right font-medium px-4 py-3">Stop Loss</th>
                    <th className="text-right font-medium px-4 py-3">Take Profit</th>
                    <th className="text-right font-medium px-5 py-3">Trend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {actionable.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-800/30">
                      <td className="px-5 py-3 text-slate-400 capitalize">{r.market}</td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-100">
                        {r.symbol}
                      </td>
                      <td
                        className={`px-4 py-3 font-mono text-xs font-semibold ${
                          r.signal!.dir === "BUY" ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {r.signal!.dir}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                        {r.signal!.confidence}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                        {r.signal!.entry ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-rose-400 tabular-nums">
                        {r.signal!.stopLoss ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-400 tabular-nums">
                        {r.signal!.takeProfit ?? "—"}
                      </td>
                      <td className="px-5 py-3 text-right text-slate-300 capitalize">
                        {r.structure?.trend ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-400">
              {reportQuery.isFetching
                ? "Scanning markets..."
                : "Click Load Report to generate today's actionable BUY/SELL setups."}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function Metric({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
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
    </div>
  );
}