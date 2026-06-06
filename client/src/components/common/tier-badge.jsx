import { Award } from "lucide-react";

/**
 * TierBadge — seller badge-tier pill (bronze / silver / gold).
 *
 * Driven by User.sellerInfo.badgeTier. Renders nothing for "none".
 * Token-friendly metal colors; sizes mirror VerifiedBadge for alignment.
 *
 *   <TierBadge tier="gold" />
 *   <TierBadge tier="silver" size="sm" showLabel={false} />
 */
const TIER_STYLES = {
  bronze: { ring: "ring-amber-700/50", chip: "bg-amber-100 text-amber-800", icon: "text-amber-700", label: "Bronze Seller" },
  silver: { ring: "ring-slate-400/60", chip: "bg-slate-100 text-slate-700", icon: "text-slate-500", label: "Silver Seller" },
  gold: { ring: "ring-yellow-500/60", chip: "bg-yellow-100 text-yellow-800", icon: "text-yellow-600", label: "Gold Seller" },
};

const SIZES = {
  sm: { icon: "h-3.5 w-3.5", text: "text-[10px]", pad: "px-1.5 py-0.5" },
  md: { icon: "h-4 w-4", text: "text-xs", pad: "px-2 py-0.5" },
  lg: { icon: "h-5 w-5", text: "text-sm", pad: "px-2.5 py-1" },
};

export function tierRingClass(tier) {
  return TIER_STYLES[tier]?.ring || "";
}

export default function TierBadge({ tier = "none", size = "md", showLabel = true, className = "" }) {
  const style = TIER_STYLES[tier];
  if (!style) return null; // "none" or unknown → render nothing

  const s = SIZES[size] || SIZES.md;
  return (
    <span
      title={style.label}
      className={`inline-flex items-center gap-1 rounded-full font-bold ${style.chip} ${s.pad} ${s.text} ${className}`}
    >
      <Award className={`${s.icon} ${style.icon}`} />
      {showLabel && style.label}
    </span>
  );
}
