import { Clock, ShieldAlert } from "lucide-react";
import VerificationBadge, { getVerificationTier } from "./verification-badge";

/**
 * Verification status pill — single source of truth for every navbar
 * (buyer / seller / delivery / admin). Maps role + verification fields to
 * a tinted pill so the same logic isn't duplicated in three headers.
 *
 *   role admin/superadmin                → "Verified Admin"     (blue)
 *   role seller   + sellerInfo.isVerified→ "Verified Seller"    (blue)
 *   role seller   + not verified         → "Pending Verification" (amber)
 *   role delivery + ≥1 approved badge    → "Verified Agent"     (blue)
 *   role delivery + no approved badge    → "Pending Verification" (amber)
 *   anyone else, tier ≥ 2                → "Verified Account"   (blue)
 *   tier 1 (emailVerified)               → "Email Verified"     (slate)
 *   tier 0                               → "Not Verified"       (slate)
 *
 * Dark mode handled via tailwind dark: variants.
 */
export default function VerificationStatusPill({ user, className = "" }) {
  if (!user) return null;
  const tier = getVerificationTier(user);
  const role = user?.role;

  const blue = `inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 ${className}`;
  const amber = `inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 ${className}`;
  const slate = `inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:bg-slate-700 dark:text-slate-300 ${className}`;

  if (role === "admin" || role === "superadmin") {
    return (
      <span className={blue}>
        <VerificationBadge tier={3} size="sm" reserveSpace={false} />
        Verified Admin
      </span>
    );
  }

  if (role === "seller") {
    const isVerifiedSeller =
      user?.sellerInfo?.isVerified ||
      user?.verificationStatus === "verified" ||
      tier >= 2;
    return isVerifiedSeller ? (
      <span className={blue}>
        <VerificationBadge tier={2} size="sm" reserveSpace={false} />
        Verified Seller
      </span>
    ) : (
      <span className={amber}>
        <Clock className="h-3 w-3" />
        Pending Verification
      </span>
    );
  }

  if (role === "delivery_agent") {
    const hasApprovedBadge =
      Array.isArray(user?.deliveryInfo?.verificationBadges) &&
      user.deliveryInfo.verificationBadges.some((b) => b.status === "approved");
    return hasApprovedBadge ? (
      <span className={blue}>
        <VerificationBadge tier={2} size="sm" reserveSpace={false} />
        Verified Agent
      </span>
    ) : (
      <span className={amber}>
        <Clock className="h-3 w-3" />
        Pending Verification
      </span>
    );
  }

  if (tier >= 2) {
    return (
      <span className={blue}>
        <VerificationBadge tier={2} size="sm" reserveSpace={false} />
        Verified Account
      </span>
    );
  }
  if (tier === 1) {
    return (
      <span className={slate}>
        <VerificationBadge tier={1} size="sm" reserveSpace={false} />
        Email Verified
      </span>
    );
  }
  return (
    <span className={slate}>
      <ShieldAlert className="h-3 w-3" />
      Not Verified
    </span>
  );
}
