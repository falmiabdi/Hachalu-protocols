import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Check } from "lucide-react";
import { tierRingClass } from "./tier-badge";

/**
 * UserAvatar — the single avatar used across the platform for every role.
 *
 * Composes the shadcn Avatar with an optional tier ring (bronze/silver/gold)
 * and an optional blue verified check overlapping the bottom-right corner
 * (WhatsApp/Instagram/Twitter pattern: solid #1D9BF0 disc, white check,
 * white ring).
 *
 *   <UserAvatar src={profileImage} name="Abdi Falmi" tier="gold" verified size="lg" />
 *
 * Props:
 *   src       – image URL (sellerInfo.profileImage | user.profilePhoto)
 *   name      – used for the initials fallback + alt text
 *   tier      – "none|bronze|silver|gold" → colored ring
 *   verified  – boolean → blue check overlay
 *   size      – xs | sm | md | nav | lg | xl
 */
const SIZES = {
  xs: { box: "h-6 w-6", text: "text-[10px]", badge: "h-3 w-3", check: "h-2 w-2", stroke: 3.5 },
  sm: { box: "h-8 w-8", text: "text-xs", badge: "h-3.5 w-3.5", check: "h-2.5 w-2.5", stroke: 3 },
  md: { box: "h-10 w-10", text: "text-sm", badge: "h-4 w-4", check: "h-2.5 w-2.5", stroke: 3 },
  // Responsive navbar size: 40px on mobile, 48px on md+, matches the
  // marketplace navbar spec.
  nav: {
    box: "h-10 w-10 md:h-12 md:w-12",
    text: "text-sm md:text-base",
    badge: "h-4 w-4 md:h-[18px] md:w-[18px]",
    check: "h-2.5 w-2.5 md:h-3 md:w-3",
    stroke: 3,
  },
  lg: { box: "h-16 w-16", text: "text-lg", badge: "h-5 w-5", check: "h-3 w-3", stroke: 3 },
  xl: { box: "h-24 w-24", text: "text-2xl", badge: "h-7 w-7", check: "h-4 w-4", stroke: 3 },
};

function initials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "?"
  );
}

export default function UserAvatar({
  src,
  name = "",
  tier = "none",
  verified = false,
  size = "md",
  className = "",
}) {
  const s = SIZES[size] || SIZES.md;
  const ring = tierRingClass(tier);

  return (
    <div className={`relative inline-block ${className}`}>
      <Avatar className={`${s.box} ${ring ? `ring-2 ring-offset-2 ring-offset-background ${ring}` : ""}`}>
        {src ? <AvatarImage src={src} alt={name} className="object-cover" /> : null}
        <AvatarFallback className={`${s.text} bg-slate-900 text-white font-semibold`}>
          {initials(name)}
        </AvatarFallback>
      </Avatar>

      {verified && (
        <span
          title="Verified account"
          aria-label="Verified account"
          className={`absolute -bottom-0.5 -right-0.5 inline-flex items-center justify-center rounded-full ring-2 ring-background ${s.badge}`}
          style={{ backgroundColor: "#1D9BF0" }}
        >
          <Check className={`${s.check} text-white`} strokeWidth={s.stroke} />
        </span>
      )}
    </div>
  );
}
