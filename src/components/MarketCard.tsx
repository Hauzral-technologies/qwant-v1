import { trpc } from "@/providers/trpc";
import { formatPrice, type MarketType } from "@/lib/trading";

interface MarketCardProps {
  symbol: string;
  market: MarketType;
  isActive: boolean;
  onClick: () => void;
}

export default function MarketCard({
  symbol,
  market,
  isActive,
  onClick,
}: MarketCardProps) {
  const priceQuery = trpc.market.price.useQuery({ symbol, market });
  const price = priceQuery.data;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md transition-colors text-left ${
        isActive
          ? "bg-blue-500/12 text-white"
          : "hover:bg-slate-800/60 text-slate-300"
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-mono font-medium text-slate-100">{symbol}</p>
        <p className="text-[11px] text-slate-500 capitalize">{market}</p>
      </div>
      <div className="text-right tabular-nums shrink-0">
        <p className="text-sm font-mono font-medium text-slate-100">
          {price ? `$${formatPrice(price.price, market)}` : "—"}
        </p>
        {price && (
          <p
            className={`text-[11px] font-mono ${
              price.change24h >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {price.change24h >= 0 ? "+" : ""}
            {price.change24h.toFixed(2)}%
          </p>
        )}
      </div>
    </button>
  );
}
