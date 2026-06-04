import { BadgeCheck } from "lucide-react";

/**
 * VerifiedBadge — the blue "verified by admin" mark.
 *
 * Used for verified sellers and admin-verified delivery agents.
 * Sizes: "sm" (inline next to a name) | "md" (default) | "lg".
 */
export default function VerifiedBadge({
  verified = true,
  label = "Verified",
  size = "md",
  showLabel = true,
  className = "",
}) {
  if (!verified) return null;

  const sizes = {
    sm: { icon: "h-3.5 w-3.5", text: "text-[10px]", pad: "px-1.5 py-0.5" },
    md: { icon: "h-4 w-4", text: "text-xs", pad: "px-2 py-0.5" },
    lg: { icon: "h-5 w-5", text: "text-sm", pad: "px-2.5 py-1" },
  };
  const s = sizes[size] || sizes.md;

  return (
    <span
      title="Verified by admin"
      className={`inline-flex items-center gap-1 rounded-full bg-blue-50 font-bold text-blue-700 ${s.pad} ${s.text} ${className}`}
    >
      <BadgeCheck className={`${s.icon} text-blue-600`} />
      {showLabel && label}
    </span>
  );
}
