import { useState } from "react";
import { Download, Save } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/providers/trpc";
import { Button } from "@/components/ui/button";
import { useTradingStore } from "@/lib/trading-store";
import { downloadJSON } from "@/lib/trading";

export default function SettingsPage() {
  const { settings, updateSettings, watchlist, alerts, journal } =
    useTradingStore();

  const [email, setEmail] = useState(settings.email);
  const [telegramChatId, setTelegramChatId] = useState(settings.telegramChatId);
  const [minConfidence, setMinConfidence] = useState(settings.minConfidence);
  const [riskPerTrade, setRiskPerTrade] = useState(settings.riskPerTrade);
  const [maxDailyLoss, setMaxDailyLoss] = useState(settings.maxDailyLoss);
  const [defaultBalance, setDefaultBalance] = useState(settings.defaultBalance);
  const [emailAlerts, setEmailAlerts] = useState(settings.emailAlerts);
  const [telegramAlerts, setTelegramAlerts] = useState(settings.telegramAlerts);

  const portfolioQuery = trpc.trades.portfolio.useQuery({ userId: "default" });
  const testEmail = trpc.notifications.testEmail.useQuery(
    { email },
    { enabled: false },
  );
  const testTelegram = trpc.notifications.testTelegram.useQuery(
    { chatId: telegramChatId },
    { enabled: false },
  );

  const handleSave = () => {
    updateSettings({
      email,
      telegramChatId,
      minConfidence,
      riskPerTrade,
      maxDailyLoss,
      defaultBalance,
      emailAlerts,
      telegramAlerts,
    });
    toast.success("Trading preferences saved");
  };

  const handleTestEmail = async () => {
    if (!email.trim()) {
      toast.error("Enter an email address first");
      return;
    }
    const res = await testEmail.refetch();
    if (res.data?.email?.success) {
      toast.success("Test email sent");
    } else {
      toast.error(res.data?.email?.error || "Email SMTP is not configured on the server");
    }
  };

  const handleTestTelegram = async () => {
    if (!telegramChatId.trim()) {
      toast.error("Enter a Telegram Chat ID first");
      return;
    }
    const res = await testTelegram.refetch();
    if (res.data?.telegram?.success) {
      toast.success("Test Telegram message sent");
    } else {
      toast.error(res.data?.telegram?.error || "Telegram bot token is not configured on the server");
    }
  };

  const handleExportSettings = () => {
    downloadJSON(`qwant-settings-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      settings: {
        email,
        telegramChatId,
        minConfidence,
        riskPerTrade,
        maxDailyLoss,
        defaultBalance,
        emailAlerts,
        telegramAlerts,
      },
      watchlist,
      alerts,
      journal,
    });
    toast.success("Exported settings & workspace JSON");
  };

  const handleExportPortfolio = () => {
    downloadJSON(`qwant-portfolio-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      portfolio: portfolioQuery.data ?? null,
    });
    toast.success("Exported portfolio JSON");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
          Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure default risk parameters, notifications, and workspace exports.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notifications */}
        <section className="bg-[#0F1623] rounded-lg border border-slate-800 p-5 space-y-5">
          <h2 className="text-base font-semibold text-slate-100">
            Notification Channels
          </h2>

          <div className="space-y-2 pb-5 border-b border-slate-800/80">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-200">
                Email Alerts
              </label>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="w-4 h-4 accent-blue-500"
              />
            </div>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={handleTestEmail}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              Send test email
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-200">
                Telegram Alerts
              </label>
              <input
                type="checkbox"
                checked={telegramAlerts}
                onChange={(e) => setTelegramAlerts(e.target.checked)}
                className="w-4 h-4 accent-blue-500"
              />
            </div>
            <input
              type="text"
              placeholder="Telegram Chat ID"
              value={telegramChatId}
              onChange={(e) => setTelegramChatId(e.target.value)}
              className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={handleTestTelegram}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              Send test message
            </button>
          </div>
        </section>

        {/* Trading Defaults */}
        <section className="bg-[#0F1623] rounded-lg border border-slate-800 p-5 space-y-5">
          <h2 className="text-base font-semibold text-slate-100">
            Trading Defaults
          </h2>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Default Signal Confidence</span>
              <span className="font-mono text-slate-100 tabular-nums">
                {minConfidence}%
              </span>
            </div>
            <input
              type="range"
              min="40"
              max="95"
              value={minConfidence}
              onChange={(e) => setMinConfidence(parseInt(e.target.value, 10))}
              className="w-full accent-blue-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Default Risk per Trade</span>
              <span className="font-mono text-slate-100 tabular-nums">
                {riskPerTrade}%
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="10"
              step="0.5"
              value={riskPerTrade}
              onChange={(e) => setRiskPerTrade(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Max Daily Loss Guardrail</span>
              <span className="font-mono text-slate-100 tabular-nums">
                {maxDailyLoss}%
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="20"
              value={maxDailyLoss}
              onChange={(e) => setMaxDailyLoss(parseInt(e.target.value, 10))}
              className="w-full accent-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Calculator Default Balance ($)
            </label>
            <input
              type="number"
              min="100"
              step="100"
              value={defaultBalance}
              onChange={(e) =>
                setDefaultBalance(Math.max(100, Number(e.target.value)))
              }
              className="w-full h-9 bg-[#090D16] border border-slate-800 rounded-md px-3 text-sm font-mono text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
        </section>
      </div>

      {/* Export + Save */}
      <section className="bg-[#0F1623] rounded-lg border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Workspace Backup
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Export saved settings, watchlist, alerts, journal entries, or paper portfolio.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={handleExportSettings}
            className="h-9 border-slate-800 bg-[#090D16] text-slate-200 hover:bg-slate-800"
          >
            <Download className="w-4 h-4 mr-1.5" />
            Export Workspace
          </Button>
          <Button
            variant="outline"
            onClick={handleExportPortfolio}
            className="h-9 border-slate-800 bg-[#090D16] text-slate-200 hover:bg-slate-800"
          >
            <Download className="w-4 h-4 mr-1.5" />
            Export Portfolio
          </Button>
          <Button
            onClick={handleSave}
            className="h-9 bg-blue-600 hover:bg-blue-500 text-white"
          >
            <Save className="w-4 h-4 mr-1.5" />
            Save Settings
          </Button>
        </div>
      </section>
    </div>
  );
}
