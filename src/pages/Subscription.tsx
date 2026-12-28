import { Check } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/providers/trpc";
import { Button } from "@/components/ui/button";

export default function Subscription() {
  const plansQuery = trpc.subscriptions.plans.useQuery();
  const currentQuery = trpc.subscriptions.current.useQuery({ userId: "default" });
  const utils = trpc.useUtils();

  const subscribe = trpc.subscriptions.subscribe.useMutation({
    onSuccess: (res) => {
      utils.subscriptions.current.invalidate();
      toast.success(res.message);
    },
    onError: (err) => toast.error(err.message || "Could not update plan"),
  });

  const plans = plansQuery.data ?? [];
  const current = currentQuery.data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
          Subscription Plans
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          {current?.isTrial
            ? `Active trial · ${current.daysRemaining} days remaining on Professional features`
            : "Compare limits across plans and manage billing."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        {plans.map((plan) => {
          const isCurrent = current?.plan === plan.id;
          const isRecommended = plan.id === "professional";
          return (
            <div
              key={plan.id}
              className={`bg-[#0F1623] rounded-lg border p-5 flex flex-col ${
                isRecommended ? "border-blue-500/60" : "border-slate-800"
              }`}
            >
              <div className="pb-4 border-b border-slate-800/80">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-base font-semibold text-slate-100">
                    {plan.name}
                  </h2>
                  {isRecommended && (
                    <span className="text-xs font-medium text-blue-400">
                      Recommended
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-baseline gap-1 tabular-nums">
                  <span className="text-3xl font-mono font-semibold text-slate-100">
                    ${plan.price}
                  </span>
                  {plan.price > 0 && (
                    <span className="text-xs text-slate-400">/ month</span>
                  )}
                </div>
              </div>

              <ul className="space-y-2.5 flex-1 py-5 text-sm text-slate-300">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                onClick={() =>
                  subscribe.mutate({
                    userId: "default",
                    planId: plan.id as "free" | "starter" | "professional" | "enterprise",
                  })
                }
                disabled={(isCurrent && !current?.isTrial) || subscribe.isPending}
                className={`w-full h-9 ${
                  isRecommended
                    ? "bg-blue-600 hover:bg-blue-500 text-white"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-100"
                }`}
              >
                {isCurrent && !current?.isTrial
                  ? "Current Plan"
                  : isCurrent && current?.isTrial
                    ? "Activate Plan"
                    : plan.price === 0
                      ? "Switch to Free"
                      : "Select Plan"}
              </Button>
            </div>
          );
        })}
      </div>

      <section className="bg-[#0F1623] rounded-lg border border-slate-800 p-5">
        <h3 className="text-base font-semibold text-slate-100 mb-4">
          Frequently Asked Questions
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div>
            <p className="font-medium text-slate-200">
              What happens after my trial ends?
            </p>
            <p className="text-slate-400 mt-1">
              You can select any paid tier or continue on the Free plan. Your saved watchlists and journal notes remain in your browser.
            </p>
          </div>
          <div>
            <p className="font-medium text-slate-200">Can I cancel anytime?</p>
            <p className="text-slate-400 mt-1">
              Yes, subscriptions can be changed or cancelled at any time without penalty.
            </p>
          </div>
          <div>
            <p className="font-medium text-slate-200">Refund policy</p>
            <p className="text-slate-400 mt-1">
              Paid subscriptions include a 7-day money-back guarantee.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
