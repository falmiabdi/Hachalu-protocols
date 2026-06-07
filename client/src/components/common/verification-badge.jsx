import { BadgeCheck, ShieldCheck, Crown } from "lucide-react";

/**
 * Three-tier verification badge system.
 *
 *   Tier 1 · Basic     — email-verified account            (slate check)
 *   Tier 2 · Verified  — admin-verified seller / agent     (blue check)
 *   Tier 3 · Official  — platform staff / trusted partner  (gold crown-check)
 *
 * `getVerificationTier(user)` derives the tier from a user object so the
 * same logic is reused everywhere. The badge always reserves a fixed-size
 * slot (even at tier 0) so names never shift when a badge appears/disappears.
 */
export function getVerificationTier(user) {
  if (!user) return 0;
  const role = user.role;
  if (role === "admin" || role === "superadmin" || role === "support") return 3;
  if (user.sellerInfo?.isVerified) return 2;
  if (
    Array.isArray(user.deliveryInfo?.verificationBadges) &&
    user.deliveryInfo.verificationBadges.some((b) => b.status === "approved")
  ) {
    return 2;
  }
  if (user.isVerified) return 2;
  if (user.emailVerified) return 1;
  return 0;
}

const TIERS = {
  1: { Icon: BadgeCheck, color: "text-[#1D9BF0]", label: "Basic — email verified" },
  2: { Icon: ShieldCheck, color: "text-[#1D9BF0]", label: "Verified account" },
  3: { Icon: Crown, color: "text-[#1D9BF0]", label: "Official / Trusted" },
};

const SIZES = { sm: "h-3.5 w-3.5", md: "h-4 w-4", lg: "h-5 w-5" };

/**
 * Props:
 *   tier        – 0..3 (explicit), OR
 *   user        – a user object (tier is derived via getVerificationTier)
 *   size        – sm | md | lg
 *   reserveSpace– keep a fixed-size empty slot at tier 0 (default true)
 */
export default function VerificationBadge({
  tier,
  user,
  size = "md",
  reserveSpace = true,
  className = "",
}) {
  const level = tier != null ? tier : getVerificationTier(user);
  const box = SIZES[size] || SIZES.md;

  if (!level || !TIERS[level]) {
    // Reserve identical space so adjacent text never reflows.
    return reserveSpace ? (
      <span aria-hidden className={`inline-block ${box} ${className}`} />
    ) : null;
  }

  const { Icon, color, label } = TIERS[level];
  return (
    <span
      title={label}
      aria-label={label}
      className={`inline-flex shrink-0 items-center justify-center ${box} ${className}`}
    >
      <Icon className={`${box} ${color}`} />
    </span>
  );
}
