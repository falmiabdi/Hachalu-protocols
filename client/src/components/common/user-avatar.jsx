import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { BadgeCheck } from "lucide-react";
import { tierRingClass } from "./tier-badge";

/**
 * UserAvatar — the single avatar used across the platform for every role.
 *
 * Composes the shadcn Avatar with an optional tier ring (bronze/silver/gold)
 * and an optional blue verified check overlapping the bottom-right corner
 * (WhatsApp/Instagram pattern).
 *
 *   <UserAvatar src={profileImage} name="Abdi Falmi" tier="gold" verified size="lg" />
 *
 * Props:
 *   src       – image URL (sellerInfo.profileImage | user.profilePhoto)
 *   name      – used for the initials fallback + alt text
 *   tier      – "none|bronze|silver|gold" → colored ring
 *   verified  – boolean → blue check overlay
 *   size      – xs | sm | md | lg | xl
 */
const SIZES = {
  xs: { box: "h-6 w-6", text: "text-[10px]", check: "h-3 w-3" },
  sm: { box: "h-8 w-8", text: "text-xs", check: "h-3.5 w-3.5" },
  md: { box: "h-10 w-10", text: "text-sm", check: "h-4 w-4" },
  // Responsive navbar size: 40px on mobile, 48px on md+, matches the
  // marketplace navbar spec.
  nav: { box: "h-10 w-10 md:h-12 md:w-12", text: "text-sm md:text-base", check: "h-4 w-4 md:h-[18px] md:w-[18px]" },
  lg: { box: "h-16 w-16", text: "text-lg", check: "h-5 w-5" },
  xl: { box: "h-24 w-24", text: "text-2xl", check: "h-6 w-6" },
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
        {src ? <AvatarImage src={src} alt={name} /> : null}
        <AvatarFallback className={`${s.text} bg-muted font-semibold text-muted-foreground`}>
          {initials(name)}
        </AvatarFallback>
      </Avatar>

      {verified && (
        <span
          title="Verified by admin"
          className="absolute -bottom-0.5 -right-0.5 rounded-full bg-background p-0.5"
        >
          <BadgeCheck className={`${s.check} text-blue-600`} />
        </span>
      )}
    </div>
  );
}
