import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Download, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/providers/trpc";
import { Button } from "@/components/ui/button";
import { useTradingStore, type JournalEntry } from "@/lib/trading-store";
import { ALL_SYMBOLS, downloadCSV, formatCurrency, formatPrice } from "@/lib/trading";

export default function Portfolio() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"positions" | "history" | "journal">(
    "positions",
  );

  const { journal, addJournalEntry, removeJournalEntry } = useTradingStore();

  const [jSymbol, setJSymbol] = useState("BTCUSDT");
  const [jSide, setJSide] = useState<"BUY" | "SELL">("BUY");
  const [jSetup, setJSetup] = useState("Breakout");
  const [jEmotion, setJEmotion] =
    useState<JournalEntry["emotion"]>("Disciplined");
  const [jPnl, setJPnl] = useState("");
  const [jNotes, setJNotes] = useState("");

  const utils = trpc.useUtils();
  const portfolioQuery = trpc.trades.portfolio.useQuery({
    userId: "default",
  });
  const historyQuery = trpc.trades.history.useQuery({
    userId: "default",
  });

  const resetMutation = trpc.trades.reset.useMutation({
    onSuccess: () => {
      utils.trades.portfolio.invalidate();
      utils.trades.history.invalidate();
      toast.success("Paper portfolio reset to $10,000");
    },
  });

  const closeMutation = trpc.trades.close.useMutation({
    onSuccess: () => {
      utils.trades.portfolio.invalidate();
      utils.trades.history.invalidate();
      toast.success("Position closed");
    },
    onError: (err) => toast.error(err.message || "Failed to close position"),
  });

  const portfolio = portfolioQuery.data;
  const history = useMemo(() => historyQuery.data ?? [], [historyQuery.data]);

  const equityCurve = useMemo(() => {
    const start = 10000;
    const points = [{ label: "Start", equity: start }];
    let running = start;
    const chronological = [...history].reverse();
    chronological.forEach((t, idx) => {
      running += t.profit || 0;
      points.push({
        label: `#${idx + 1} ${t.symbol}`,
        equity: Number(running.toFixed(2)),
      });
    });
    if (portfolio && portfolio.equity !== running) {
      points.push({
        label: "Now",
        equity: Number(portfolio.equity.toFixed(2)),
      });
    }
    return points;
  }, [history, portfolio]);

  const handleExport = () => {
    if (history.length === 0) {
      toast("No trade history to export");
      return;
    }
    downloadCSV(
      `qwant-portfolio-history-${new Date().toISOString().slice(0, 10)}.csv`,
      history.map((t) => ({
        symbol: t.symbol,
        type: t.type,
        entryPrice: t.entryPrice,
        exitPrice: t.currentPrice,
        profit: t.profit.toFixed(2),
        profitPercent: t.profitPercent.toFixed(2),
        openedAt: new Date(t.openedAt).toISOString(),
        closedAt: t.closedAt ? new Date(t.closedAt).toISOString() : "",
      })),
    );
    toast.success("Exported trade history CSV");
  };

  const handleAddJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jNotes.trim()) return;
    addJournalEntry({
      symbol: jSymbol,
      side: jSide,
      setup: jSetup.trim() || "Discretionary",
      emotion: jEmotion,
      pnl: jPnl !== "" ? parseFloat(jPnl) : undefined,
      notes: jNotes.trim(),
    });
    setJNotes("");
    setJPnl("");
  };

  if (!portfolio) {
    return (
      <div className="py-20 text-center text-sm text-slate-400">
        Loading portfolio...
      </div>
    );
  }

  const pnlUp = portfolio.totalProfit >= 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
            Portfolio & Trade Journal
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor open paper positions, closed P&L, and execution notes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleExport}
            className="h-9 border-slate-800 bg-[#0F1623] text-slate-200 hover:bg-slate-800"
          >
            <Download className="w-4 h-4 mr-1.5" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            onClick={() => resetMutation.mutate({ userId: "default" })}
            disabled={resetMutation.isPending}
            className="h-9 border-rose-500/30 bg-transparent text-rose-400 hover:bg-rose-500/10"
          >
            <RotateCcw className="w-4 h-4 mr-1.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Balance" value={formatCurrency(portfolio.balance)} />
        <KpiCard label="Equity" value={formatCurrency(portfolio.equity)} />
        <KpiCard
          label="Total P&L"
          value={formatCurrency(portfolio.totalProfit, true)}
          sub={`${portfolio.totalProfitPercent >= 0 ? "+" : ""}${portfolio.totalProfitPercent.toFixed(2)}%`}
          tone={pnlUp ? "emerald" : "rose"}
        />
        <KpiCard
          label="Win Rate"
          value={`${portfolio.winRate.toFixed(1)}%`}
          sub={`${portfolio.winningTrades}W / ${portfolio.losingTrades}L`}
        />
      </div>

      {/* Equity Curve */}
      <section className="bg-[#0F1623] border border-slate-800 rounded-lg p-5">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-100">
            Equity Curve
          </h2>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {equityCurve.length} points
          </span>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={equityCurve}>
              <defs>
                <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={pnlUp ? "#10B981" : "#F43F5E"}
                    stopOpacity={0.22}
                  />
                  <stop
                    offset="100%"
                    stopColor={pnlUp ? "#10B981" : "#F43F5E"}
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
                dataKey="label"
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
                stroke={pnlUp ? "#10B981" : "#F43F5E"}
                strokeWidth={2}
                fill="url(#eqFill)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex gap-6 border-b border-slate-800 text-sm">
        {(
          [
            ["positions", `Open Positions (${portfolio.openPositions.length})`],
            ["history", `Trade History (${history.length})`],
            ["journal", `Journal (${journal.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`pb-3 font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === id
                ? "border-blue-500 text-slate-100"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Open Positions */}
      {activeTab === "positions" && (
        <section className="bg-[#0F1623] border border-slate-800 rounded-lg overflow-hidden">
          {portfolio.openPositions.length === 0 ? (
            <div className="py-12 px-5 text-center">
              <p className="text-sm text-slate-400">No open positions right now.</p>
              <Button
                onClick={() => navigate("/")}
                className="mt-3 h-8 bg-blue-600 hover:bg-blue-500 text-white text-xs"
              >
                Open Dashboard
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="text-left font-medium px-5 py-3">Symbol</th>
                    <th className="text-left font-medium px-4 py-3">Side</th>
                    <th className="text-right font-medium px-4 py-3">Entry</th>
                    <th className="text-right font-medium px-4 py-3">Current</th>
                    <th className="text-right font-medium px-4 py-3">Stop / Target</th>
                    <th className="text-right font-medium px-4 py-3">Unrealized P&L</th>
                    <th className="text-right font-medium px-5 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {portfolio.openPositions.map((pos) => {
                    const up = pos.profit >= 0;
                    return (
                      <tr key={pos.id} className="hover:bg-slate-800/30">
                        <td className="px-5 py-3 font-mono font-semibold text-slate-100">
                          {pos.symbol}
                        </td>
                        <td
                          className={`px-4 py-3 font-mono text-xs font-semibold ${
                            pos.type === "LONG" ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {pos.type}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                          ${formatPrice(pos.entryPrice)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                          ${formatPrice(pos.currentPrice)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                          <span className="text-rose-400">${formatPrice(pos.stopLoss)}</span>
                          <span className="text-slate-600 mx-1">/</span>
                          <span className="text-emerald-400">${formatPrice(pos.takeProfit)}</span>
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                            up ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {formatCurrency(pos.profit, true)} ({pos.profitPercent.toFixed(2)}%)
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            disabled={closeMutation.isPending}
                            onClick={() =>
                              closeMutation.mutate({
                                userId: "default",
                                positionId: pos.id,
                                exitPrice: pos.currentPrice,
                              })
                            }
                            className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors"
                          >
                            Close
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Closed History */}
      {activeTab === "history" && (
        <section className="bg-[#0F1623] border border-slate-800 rounded-lg overflow-hidden">
          {history.length === 0 ? (
            <div className="py-12 px-5 text-center text-sm text-slate-400">
              No closed trades yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="text-left font-medium px-5 py-3">Symbol</th>
                    <th className="text-left font-medium px-4 py-3">Type</th>
                    <th className="text-right font-medium px-4 py-3">Entry</th>
                    <th className="text-right font-medium px-4 py-3">Exit</th>
                    <th className="text-right font-medium px-4 py-3">P&L</th>
                    <th className="text-right font-medium px-5 py-3">Closed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {history.map((trade) => {
                    const up = trade.profit >= 0;
                    return (
                      <tr key={trade.id} className="hover:bg-slate-800/30">
                        <td className="px-5 py-3 font-mono font-semibold text-slate-100">
                          {trade.symbol}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-300">
                          {trade.type}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                          ${formatPrice(trade.entryPrice)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                          {trade.currentPrice ? `$${formatPrice(trade.currentPrice)}` : "—"}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${
                            up ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {formatCurrency(trade.profit, true)}
                        </td>
                        <td className="px-5 py-3 text-right text-xs text-slate-400 tabular-nums">
                          {trade.closedAt
                            ? new Date(trade.closedAt).toLocaleDateString()
                            : "Open"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Trade Journal */}
      {activeTab === "journal" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <form
            onSubmit={handleAddJournal}
            className="bg-[#0F1623] border border-slate-800 rounded-lg p-5 space-y-4"
          >
            <h3 className="text-base font-semibold text-slate-100">
              Log Journal Entry
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Symbol</label>
                <select
                  value={jSymbol}
                  onChange={(e) => setJSymbol(e.target.value)}
                  className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-sm font-mono text-slate-100"
                >
                  {ALL_SYMBOLS.map((s) => (
                    <option key={s.symbol} value={s.symbol}>
                      {s.symbol}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Side</label>
                <select
                  value={jSide}
                  onChange={(e) => setJSide(e.target.value as "BUY" | "SELL")}
                  className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-sm text-slate-100"
                >
                  <option value="BUY">BUY</option>
                  <option value="SELL">SELL</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Setup</label>
                <input
                  type="text"
                  value={jSetup}
                  onChange={(e) => setJSetup(e.target.value)}
                  placeholder="Breakout / Retest"
                  className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Execution Mindset
                </label>
                <select
                  value={jEmotion}
                  onChange={(e) =>
                    setJEmotion(e.target.value as JournalEntry["emotion"])
                  }
                  className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-2.5 text-sm text-slate-100"
                >
                  <option value="Disciplined">Disciplined</option>
                  <option value="Confident">Confident</option>
                  <option value="Neutral">Neutral</option>
                  <option value="Hesitant">Hesitant</option>
                  <option value="FOMO">FOMO</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Realized P&L ($, optional)
              </label>
              <input
                type="number"
                step="any"
                value={jPnl}
                onChange={(e) => setJPnl(e.target.value)}
                placeholder="e.g. 240.50"
                className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Notes</label>
              <textarea
                rows={4}
                required
                value={jNotes}
                onChange={(e) => setJNotes(e.target.value)}
                placeholder="Why did you enter, what went well, and what would you change next time?"
                className="w-full bg-[#090D16] border border-slate-800 rounded-md px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <Button
              type="submit"
              className="w-full h-9 bg-blue-600 hover:bg-blue-500 text-white"
            >
              Save Entry
            </Button>
          </form>

          <div className="lg:col-span-2 bg-[#0F1623] border border-slate-800 rounded-lg divide-y divide-slate-800/80">
            {journal.length === 0 ? (
              <div className="py-12 px-5 text-center text-sm text-slate-400">
                No journal notes yet. Record trade setups and lessons to refine your edge.
              </div>
            ) : (
              journal.map((entry) => (
                <div key={entry.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-slate-100">
                        {entry.symbol}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span
                        className={
                          entry.side === "BUY" ? "text-emerald-400" : "text-rose-400"
                        }
                      >
                        {entry.side}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-300">{entry.setup}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400">{entry.emotion}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-500 tabular-nums">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </span>
                      {entry.pnl != null && (
                        <>
                          <span className="text-slate-600">·</span>
                          <span
                            className={`font-mono font-semibold tabular-nums ${
                              entry.pnl >= 0 ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {formatCurrency(entry.pnl, true)}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {entry.notes}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeJournalEntry(entry.id)}
                    aria-label="Delete journal entry"
                    className="p-1.5 text-slate-500 hover:text-rose-400 rounded-md hover:bg-slate-800 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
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
    <div className="bg-[#0F1623] rounded-lg border border-slate-800 p-4">
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`text-xl font-mono font-semibold mt-1.5 tabular-nums ${color}`}>
        {value}
      </p>
      {sub && <p className="text-xs font-mono text-slate-500 mt-1 tabular-nums">{sub}</p>}
    </div>
  );
}
