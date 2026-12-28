import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { trpc } from "@/providers/trpc";
import {
  computeBollinger,
  computeEMA,
  formatPrice,
  type MarketType,
} from "@/lib/trading";

interface PriceChartProps {
  symbol: string;
  market: MarketType;
  signal?: "BUY" | "SELL" | "HOLD";
  timeframe?: string;
  onTimeframeChange?: (tf: string) => void;
  levels?: {
    entry?: number;
    stopLoss?: number;
    takeProfit?: number;
    support?: number | null;
    resistance?: number | null;
  };
}

const TIMEFRAMES = ["15m", "1h", "4h", "1d"];

function toTVSymbol(symbol: string, market: string): string {
  if (market === "crypto") return `BINANCE:${symbol}`;
  if (market === "forex") return `FX:${symbol}`;
  if (market === "stocks") {
    const nasdaq = [
      "AAPL",
      "GOOGL",
      "MSFT",
      "AMZN",
      "TSLA",
      "META",
      "NVDA",
      "NFLX",
      "AMD",
      "INTC",
    ];
    return nasdaq.includes(symbol) ? `NASDAQ:${symbol}` : `NYSE:${symbol}`;
  }
  const map: Record<string, string> = {
    GOLD: "OANDA:XAUUSD",
    SILVER: "OANDA:XAGUSD",
    OIL: "TVC:USOIL",
    NATGAS: "TVC:NATGASUSD",
    COPPER: "TVC:COPPER",
  };
  return map[symbol] ?? `TVC:${symbol}`;
}

function toTVInterval(tf: string): string {
  const map: Record<string, string> = {
    "15m": "15",
    "1h": "60",
    "4h": "240",
    "1d": "D",
  };
  return map[tf] ?? "60";
}

export default function PriceChart({
  symbol,
  market,
  signal,
  timeframe = "1h",
  onTimeframeChange,
  levels,
}: PriceChartProps) {
  const [activeTf, setActiveTf] = useState(timeframe);
  const [mode, setMode] = useState<"native" | "tradingview">("native");
  const [showEMA, setShowEMA] = useState(true);
  const [showBB, setShowBB] = useState(false);
  const [showLevels, setShowLevels] = useState(true);

  const uid = useId();
  const containerId = `tv-chart-${uid.replace(/[^a-zA-Z0-9]/g, "")}`;
  const containerRef = useRef<HTMLDivElement>(null);

  const candlesQuery = trpc.market.candles.useQuery(
    { symbol, market, timeframe: activeTf, limit: 100 },
    { enabled: mode === "native", refetchInterval: 30000 },
  );

  useEffect(() => {
    if (mode !== "tradingview") return;
    if (containerRef.current) containerRef.current.innerHTML = "";
    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/tv.js";
    script.async = true;
    script.onload = () => {
      if (containerRef.current && (window as unknown as Record<string, unknown>).TradingView) {
        const TV = (window as unknown as { TradingView: { widget: new (cfg: Record<string, unknown>) => unknown } }).TradingView;
        new TV.widget({
          autosize: true,
          symbol: toTVSymbol(symbol, market),
          interval: toTVInterval(activeTf),
          timezone: "Etc/UTC",
          theme: "dark",
          style: "1",
          locale: "en",
          toolbar_bg: "#0F1623",
          enable_publishing: false,
          hide_top_toolbar: false,
          hide_legend: false,
          save_image: false,
          container_id: containerId,
        });
      }
    };
    document.head.appendChild(script);
    return () => {
      if (document.head.contains(script)) document.head.removeChild(script);
    };
  }, [mode, symbol, market, activeTf, containerId]);

  const chartData = useMemo(() => {
    const raw = candlesQuery.data ?? [];
    if (raw.length === 0) return [];
    const closes = raw.map((c) => c.close);
    const ema20 = computeEMA(closes, 20);
    const ema50 = computeEMA(closes, 50);
    const bb = computeBollinger(closes, 20, 2);

    return raw.map((c, i) => {
      const dt = new Date(c.timestamp);
      const label =
        activeTf === "1d"
          ? dt.toLocaleDateString("en-US", { month: "short", day: "numeric" })
          : dt.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            });
      return {
        label,
        close: c.close,
        open: c.open,
        high: c.high,
        low: c.low,
        volume: c.volume,
        ema20: ema20[i],
        ema50: ema50[i],
        bbUpper: bb.upper[i],
        bbLower: bb.lower[i],
      };
    });
  }, [candlesQuery.data, activeTf]);

  const domain = useMemo<[number, number]>(() => {
    if (chartData.length === 0) return [0, 100];
    const lows = chartData.map((d) => d.low);
    const highs = chartData.map((d) => d.high);
    if (showBB) {
      chartData.forEach((d) => {
        if (d.bbLower != null) lows.push(d.bbLower);
        if (d.bbUpper != null) highs.push(d.bbUpper);
      });
    }
    const min = Math.min(...lows);
    const max = Math.max(...highs);
    const pad = (max - min) * 0.08 || max * 0.01;
    return [min - pad, max + pad];
  }, [chartData, showBB]);

  const firstClose = chartData[0]?.close ?? 0;
  const lastClose = chartData[chartData.length - 1]?.close ?? 0;
  const isUp = lastClose >= firstClose;
  const lineColor = isUp ? "#10B981" : "#F43F5E";

  const handleTf = (tf: string) => {
    setActiveTf(tf);
    onTimeframeChange?.(tf);
  };

  return (
    <div className="bg-[#0F1623] rounded-lg border border-slate-800 overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-0.5 p-0.5 bg-[#090D16] border border-slate-800 rounded-md">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => handleTf(tf)}
                className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition-colors ${
                  activeTf === tf
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {mode === "native" && (
            <div className="hidden sm:flex items-center gap-1.5 text-xs">
              <OverlayToggle
                active={showEMA}
                onClick={() => setShowEMA((v) => !v)}
                label="EMA 20/50"
              />
              <OverlayToggle
                active={showBB}
                onClick={() => setShowBB((v) => !v)}
                label="Bollinger"
              />
              <OverlayToggle
                active={showLevels}
                onClick={() => setShowLevels((v) => !v)}
                label="Levels"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {signal && (
            <span
              className={`text-xs font-mono font-semibold ${
                signal === "BUY"
                  ? "text-emerald-400"
                  : signal === "SELL"
                    ? "text-rose-400"
                    : "text-amber-400"
              }`}
            >
              Signal: {signal}
            </span>
          )}
          <div className="flex items-center p-0.5 bg-[#090D16] border border-slate-800 rounded-md text-xs">
            <button
              type="button"
              onClick={() => setMode("native")}
              className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                mode === "native"
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Interactive
            </button>
            <button
              type="button"
              onClick={() => setMode("tradingview")}
              className={`px-2.5 py-1 rounded font-medium transition-colors whitespace-nowrap ${
                mode === "tradingview"
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              TradingView
            </button>
          </div>
        </div>
      </div>

      {mode === "native" ? (
        <div className="p-4">
          {candlesQuery.isLoading ? (
            <div className="h-[420px] flex items-center justify-center text-sm text-slate-500">
              Loading {symbol} market data...
            </div>
          ) : chartData.length === 0 ? (
            <div className="h-[420px] flex items-center justify-center text-sm text-slate-500">
              No historical candle data available for {symbol}.
            </div>
          ) : (
            <>
              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={lineColor} stopOpacity={0.22} />
                        <stop offset="100%" stopColor={lineColor} stopOpacity={0} />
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
                      minTickGap={32}
                    />
                    <YAxis
                      domain={domain}
                      orientation="right"
                      tick={{ fill: "#64748B", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={72}
                      tickFormatter={(v) => formatPrice(Number(v), market)}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0C121E",
                        border: "1px solid #1E293B",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontFamily: '"JetBrains Mono", monospace',
                      }}
                      labelStyle={{ color: "#94A3B8", marginBottom: "4px" }}
                      formatter={(val, name) => {
                        if (val == null) return ["—", String(name)];
                        return [
                          `$${formatPrice(Number(val), market)}`,
                          String(name),
                        ];
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="close"
                      name="Price"
                      stroke={lineColor}
                      strokeWidth={2}
                      fill="url(#priceFill)"
                      isAnimationActive={false}
                    />
                    {showEMA && (
                      <>
                        <Line
                          type="monotone"
                          dataKey="ema20"
                          name="EMA 20"
                          stroke="#3B82F6"
                          strokeWidth={1.4}
                          dot={false}
                          isAnimationActive={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="ema50"
                          name="EMA 50"
                          stroke="#A855F7"
                          strokeWidth={1.4}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </>
                    )}
                    {showBB && (
                      <>
                        <Line
                          type="monotone"
                          dataKey="bbUpper"
                          name="BB Upper"
                          stroke="#64748B"
                          strokeWidth={1}
                          strokeDasharray="4 4"
                          dot={false}
                          isAnimationActive={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="bbLower"
                          name="BB Lower"
                          stroke="#64748B"
                          strokeWidth={1}
                          strokeDasharray="4 4"
                          dot={false}
                          isAnimationActive={false}
                        />
                      </>
                    )}
                    {showLevels && levels?.takeProfit != null && (
                      <ReferenceLine
                        y={levels.takeProfit}
                        stroke="#10B981"
                        strokeDasharray="4 4"
                        label={{
                          value: `TP $${formatPrice(levels.takeProfit, market)}`,
                          position: "insideTopLeft",
                          fill: "#10B981",
                          fontSize: 10,
                        }}
                      />
                    )}
                    {showLevels && levels?.stopLoss != null && (
                      <ReferenceLine
                        y={levels.stopLoss}
                        stroke="#F43F5E"
                        strokeDasharray="4 4"
                        label={{
                          value: `SL $${formatPrice(levels.stopLoss, market)}`,
                          position: "insideBottomLeft",
                          fill: "#F43F5E",
                          fontSize: 10,
                        }}
                      />
                    )}
                    {showLevels && levels?.support != null && (
                      <ReferenceLine
                        y={levels.support}
                        stroke="#334155"
                        strokeDasharray="2 3"
                      />
                    )}
                    {showLevels && levels?.resistance != null && (
                      <ReferenceLine
                        y={levels.resistance}
                        stroke="#334155"
                        strokeDasharray="2 3"
                      />
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Volume Strip */}
              <div className="h-[72px] w-full mt-2 border-t border-slate-800/70 pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
                  >
                    <YAxis
                      orientation="right"
                      width={72}
                      tick={false}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0C121E",
                        border: "1px solid #1E293B",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontFamily: '"JetBrains Mono", monospace',
                      }}
                      formatter={(val) => [
                        `${(Number(val) / 1000).toFixed(0)}K`,
                        "Volume",
                      ]}
                    />
                    <Bar
                      dataKey="volume"
                      fill="#1E3A5F"
                      radius={[1, 1, 0, 0]}
                      isAnimationActive={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      ) : (
        <div
          id={containerId}
          ref={containerRef}
          className="h-[444px] w-full"
        />
      )}
    </div>
  );
}

function OverlayToggle({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
        active
          ? "bg-blue-500/15 text-blue-400"
          : "text-slate-500 hover:text-slate-300"
      }`}
    >
      {label}
    </button>
  );
}
