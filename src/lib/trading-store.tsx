import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import type { MarketType } from "./trading";

export interface WatchlistItem {
  symbol: string;
  market: MarketType;
  addedAt: string;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  market: MarketType;
  condition: "above" | "below";
  targetPrice: number;
  note: string;
  triggered: boolean;
  triggeredAt?: string;
  createdAt: string;
}

export interface JournalEntry {
  id: string;
  symbol: string;
  side: "BUY" | "SELL";
  setup: string;
  emotion: "Disciplined" | "Confident" | "Neutral" | "Hesitant" | "FOMO";
  pnl?: number;
  notes: string;
  createdAt: string;
}

export interface BacktestRunRecord {
  id: string;
  symbol: string;
  market: MarketType;
  timeframe: string;
  strategy: string;
  totalReturnPct: number;
  winRate: number;
  sharpe: number;
  maxDrawdownPct: number;
  totalTrades: number;
  profitFactor: number;
  initialBalance: number;
  finalEquity: number;
  runAt: string;
}

export interface TradingSettings {
  email: string;
  telegramChatId: string;
  minConfidence: number;
  riskPerTrade: number;
  maxDailyLoss: number;
  defaultBalance: number;
  emailAlerts: boolean;
  telegramAlerts: boolean;
}

const KEYS = {
  watchlist: "qwant_watchlist_v1",
  alerts: "qwant_alerts_v1",
  journal: "qwant_journal_v1",
  backtests: "qwant_backtests_v1",
  settings: "qwant_settings_v1",
};

const DEFAULT_WATCHLIST: WatchlistItem[] = [
  { symbol: "BTCUSDT", market: "crypto", addedAt: "2026-12-01T00:00:00.000Z" },
  { symbol: "ETHUSDT", market: "crypto", addedAt: "2026-12-01T00:00:00.000Z" },
  { symbol: "SOLUSDT", market: "crypto", addedAt: "2026-12-01T00:00:00.000Z" },
  { symbol: "EURUSD", market: "forex", addedAt: "2026-12-01T00:00:00.000Z" },
  { symbol: "AAPL", market: "stocks", addedAt: "2026-12-01T00:00:00.000Z" },
  { symbol: "NVDA", market: "stocks", addedAt: "2026-12-01T00:00:00.000Z" },
  { symbol: "GOLD", market: "commodities", addedAt: "2026-12-01T00:00:00.000Z" },
];

const DEFAULT_SETTINGS: TradingSettings = {
  email: "",
  telegramChatId: "",
  minConfidence: 75,
  riskPerTrade: 2,
  maxDailyLoss: 5,
  defaultBalance: 10000,
  emailAlerts: true,
  telegramAlerts: false,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

interface TradingStoreValue {
  watchlist: WatchlistItem[];
  isWatchlisted: (symbol: string) => boolean;
  toggleWatchlist: (symbol: string, market: MarketType) => void;
  removeWatchlist: (symbol: string) => void;

  alerts: PriceAlert[];
  triggeredAlertCount: number;
  addAlert: (alert: Omit<PriceAlert, "id" | "triggered" | "createdAt">) => void;
  removeAlert: (id: string) => void;
  resetAlert: (id: string) => void;
  clearTriggeredAlerts: () => void;
  evaluatePriceAlerts: (symbol: string, currentPrice: number) => void;

  journal: JournalEntry[];
  addJournalEntry: (entry: Omit<JournalEntry, "id" | "createdAt">) => void;
  removeJournalEntry: (id: string) => void;

  backtestRuns: BacktestRunRecord[];
  addBacktestRun: (run: Omit<BacktestRunRecord, "id" | "runAt">) => void;
  clearBacktestRuns: () => void;

  settings: TradingSettings;
  updateSettings: (next: Partial<TradingSettings>) => void;
}

const TradingStoreContext = createContext<TradingStoreValue | null>(null);

export function TradingStoreProvider({ children }: { children: ReactNode }) {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() =>
    readStorage(KEYS.watchlist, DEFAULT_WATCHLIST),
  );
  const [alerts, setAlerts] = useState<PriceAlert[]>(() =>
    readStorage(KEYS.alerts, []),
  );
  const [journal, setJournal] = useState<JournalEntry[]>(() =>
    readStorage(KEYS.journal, []),
  );
  const [backtestRuns, setBacktestRuns] = useState<BacktestRunRecord[]>(() =>
    readStorage(KEYS.backtests, []),
  );
  const [settings, setSettings] = useState<TradingSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage<Partial<TradingSettings>>(KEYS.settings, {}),
  }));

  useEffect(() => writeStorage(KEYS.watchlist, watchlist), [watchlist]);
  useEffect(() => writeStorage(KEYS.alerts, alerts), [alerts]);
  useEffect(() => writeStorage(KEYS.journal, journal), [journal]);
  useEffect(() => writeStorage(KEYS.backtests, backtestRuns), [backtestRuns]);
  useEffect(() => writeStorage(KEYS.settings, settings), [settings]);

  const isWatchlisted = useCallback(
    (symbol: string) => watchlist.some((w) => w.symbol === symbol),
    [watchlist],
  );

  const toggleWatchlist = useCallback((symbol: string, market: MarketType) => {
    setWatchlist((prev) => {
      const exists = prev.some((w) => w.symbol === symbol);
      if (exists) {
        toast(`Removed ${symbol} from watchlist`);
        return prev.filter((w) => w.symbol !== symbol);
      }
      toast.success(`Pinned ${symbol} to watchlist`);
      return [{ symbol, market, addedAt: new Date().toISOString() }, ...prev];
    });
  }, []);

  const removeWatchlist = useCallback((symbol: string) => {
    setWatchlist((prev) => prev.filter((w) => w.symbol !== symbol));
    toast(`Removed ${symbol} from watchlist`);
  }, []);

  const addAlert = useCallback(
    (alert: Omit<PriceAlert, "id" | "triggered" | "createdAt">) => {
      const entry: PriceAlert = {
        ...alert,
        id: `alt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        triggered: false,
        createdAt: new Date().toISOString(),
      };
      setAlerts((prev) => [entry, ...prev]);
      toast.success(
        `Alert set for ${alert.symbol} ${alert.condition} $${alert.targetPrice}`,
      );
    },
    [],
  );

  const removeAlert = useCallback((id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const resetAlert = useCallback((id: string) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, triggered: false, triggeredAt: undefined } : a,
      ),
    );
  }, []);

  const clearTriggeredAlerts = useCallback(() => {
    setAlerts((prev) => prev.filter((a) => !a.triggered));
  }, []);

  const evaluatePriceAlerts = useCallback(
    (symbol: string, currentPrice: number) => {
      if (!currentPrice || Number.isNaN(currentPrice)) return;
      setAlerts((prev) => {
        let changed = false;
        const next = prev.map((a) => {
          if (a.triggered || a.symbol !== symbol) return a;
          const hit =
            (a.condition === "above" && currentPrice >= a.targetPrice) ||
            (a.condition === "below" && currentPrice <= a.targetPrice);
          if (hit) {
            changed = true;
            toast.warning(
              `Alert triggered: ${a.symbol} is ${a.condition} $${a.targetPrice} (now $${currentPrice.toLocaleString()})`,
            );
            return {
              ...a,
              triggered: true,
              triggeredAt: new Date().toISOString(),
            };
          }
          return a;
        });
        return changed ? next : prev;
      });
    },
    [],
  );

  const addJournalEntry = useCallback(
    (entry: Omit<JournalEntry, "id" | "createdAt">) => {
      const next: JournalEntry = {
        ...entry,
        id: `jrn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setJournal((prev) => [next, ...prev]);
      toast.success(`Logged journal note for ${entry.symbol}`);
    },
    [],
  );

  const removeJournalEntry = useCallback((id: string) => {
    setJournal((prev) => prev.filter((j) => j.id !== id));
  }, []);

  const addBacktestRun = useCallback(
    (run: Omit<BacktestRunRecord, "id" | "runAt">) => {
      const next: BacktestRunRecord = {
        ...run,
        id: `bt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        runAt: new Date().toISOString(),
      };
      setBacktestRuns((prev) => [next, ...prev].slice(0, 20));
    },
    [],
  );

  const clearBacktestRuns = useCallback(() => {
    setBacktestRuns([]);
    toast("Cleared saved backtest history");
  }, []);

  const updateSettings = useCallback((next: Partial<TradingSettings>) => {
    setSettings((prev) => ({ ...prev, ...next }));
  }, []);

  const triggeredAlertCount = useMemo(
    () => alerts.filter((a) => a.triggered).length,
    [alerts],
  );

  const value = useMemo<TradingStoreValue>(
    () => ({
      watchlist,
      isWatchlisted,
      toggleWatchlist,
      removeWatchlist,
      alerts,
      triggeredAlertCount,
      addAlert,
      removeAlert,
      resetAlert,
      clearTriggeredAlerts,
      evaluatePriceAlerts,
      journal,
      addJournalEntry,
      removeJournalEntry,
      backtestRuns,
      addBacktestRun,
      clearBacktestRuns,
      settings,
      updateSettings,
    }),
    [
      watchlist,
      isWatchlisted,
      toggleWatchlist,
      removeWatchlist,
      alerts,
      triggeredAlertCount,
      addAlert,
      removeAlert,
      resetAlert,
      clearTriggeredAlerts,
      evaluatePriceAlerts,
      journal,
      addJournalEntry,
      removeJournalEntry,
      backtestRuns,
      addBacktestRun,
      clearBacktestRuns,
      settings,
      updateSettings,
    ],
  );

  return (
    <TradingStoreContext.Provider value={value}>
      {children}
    </TradingStoreContext.Provider>
  );
}

export function useTradingStore() {
  const ctx = useContext(TradingStoreContext);
  if (!ctx) {
    throw new Error("useTradingStore must be used inside TradingStoreProvider");
  }
  return ctx;
}
