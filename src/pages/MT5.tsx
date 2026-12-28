import { Copy, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/providers/trpc";
import { Button } from "@/components/ui/button";

export default function MT5() {
  const signalsQuery = trpc.mt5.signals.useQuery(undefined, {
    refetchInterval: 10000,
  });
  const infoQuery = trpc.mt5.info.useQuery();
  const clearMutation = trpc.mt5.clear.useMutation({
    onSuccess: () => {
      signalsQuery.refetch();
      toast.success("Cleared MT5 signal log");
    },
  });

  const signals = signalsQuery.data ?? [];
  const fullWebhookUrl = `${window.location.origin}${infoQuery.data?.webhookUrl ?? "/api/mt5/webhook"}`;

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(fullWebhookUrl);
      toast.success("Copied webhook URL");
    } catch {
      toast.error("Could not copy URL");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
          MT5 Bridge
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Receive trade alerts directly from MetaTrader 5 Expert Advisors.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[#0F1623] border border-slate-800 rounded-lg p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-100">
            Webhook Endpoint
          </h2>
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-slate-400 mb-1">Endpoint URL</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-[#090D16] border border-slate-800 rounded-md px-3 py-2 font-mono text-xs text-emerald-400 truncate">
                  {fullWebhookUrl}
                </code>
                <Button
                  variant="outline"
                  onClick={copyUrl}
                  className="h-8 px-2.5 border-slate-800 bg-[#090D16] text-slate-200 hover:bg-slate-800 shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs pt-1">
              <div>
                <p className="text-slate-400">HTTP Method</p>
                <p className="font-mono text-slate-100 mt-1">
                  {infoQuery.data?.method ?? "POST"}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Auth Header</p>
                <p className="font-mono text-slate-100 mt-1">X-MT5-Secret</p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#0F1623] border border-slate-800 rounded-lg p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-100">
            Setup Steps
          </h2>
          <ol className="space-y-2.5 text-sm text-slate-300">
            <li>
              <span className="font-mono text-xs text-slate-500 mr-2">01.</span>
              Set <code className="font-mono text-xs text-blue-400">MT5_WEBHOOK_SECRET</code> in your server environment.
            </li>
            <li>
              <span className="font-mono text-xs text-slate-500 mr-2">02.</span>
              Attach <code className="font-mono text-xs text-slate-100">MT5_EA.mq5</code> from the project root to your MetaTrader 5 chart.
            </li>
            <li>
              <span className="font-mono text-xs text-slate-500 mr-2">03.</span>
              Allow WebRequest to this host in MT5 Options and enter the webhook URL and secret.
            </li>
          </ol>
        </section>
      </div>

      <section className="bg-[#0F1623] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Received Signals ({signals.length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Polls every 10 seconds for incoming EA events.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => clearMutation.mutate()}
            disabled={clearMutation.isPending || signals.length === 0}
            className="h-8 border-rose-500/30 bg-transparent text-rose-400 hover:bg-rose-500/10 text-xs"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />
            Clear
          </Button>
        </div>

        {signalsQuery.isLoading ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Loading signals...
          </div>
        ) : signals.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            No signals received yet. Send a POST request from your MT5 EA to verify connectivity.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="text-left font-medium px-5 py-3">Time</th>
                  <th className="text-left font-medium px-4 py-3">Symbol</th>
                  <th className="text-left font-medium px-4 py-3">Action</th>
                  <th className="text-right font-medium px-4 py-3">Price</th>
                  <th className="text-right font-medium px-4 py-3">SL</th>
                  <th className="text-right font-medium px-4 py-3">TP</th>
                  <th className="text-right font-medium px-4 py-3">Lots</th>
                  <th className="text-right font-medium px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {signals.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/30">
                    <td className="px-5 py-3 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {new Date(item.received).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-slate-100">
                      {item.signal.symbol}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-xs font-semibold ${
                        item.signal.action === "BUY"
                          ? "text-emerald-400"
                          : item.signal.action === "SELL"
                            ? "text-rose-400"
                            : "text-amber-400"
                      }`}
                    >
                      {item.signal.action}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-200 tabular-nums">
                      {item.signal.price.toFixed(5)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-rose-400 tabular-nums">
                      {item.signal.stopLoss.toFixed(5)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-400 tabular-nums">
                      {item.signal.takeProfit.toFixed(5)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-300 tabular-nums">
                      {item.signal.volume}
                    </td>
                    <td
                      className={`px-5 py-3 text-right text-xs font-medium ${
                        item.status === "processed"
                          ? "text-emerald-400"
                          : "text-rose-400"
                      }`}
                      title={item.reason}
                    >
                      {item.status === "processed" ? "Processed" : "Rejected"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
