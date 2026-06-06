import { useRef } from "react";
import { Camera, ImagePlus } from "lucide-react";
import UserAvatar from "./user-avatar";
import { deliveryTheme as T } from "@/lib/delivery-theme";

/**
 * ProfileHeader — cover banner (4:1) with an overlapping avatar.
 *
 * Read-only by default; pass `editable` + `onAvatarSelect(file)` /
 * `onBannerSelect(file)` to show upload overlays. Themed for the dark
 * delivery portal (charcoal + bold gold) but reusable anywhere.
 *
 * Props:
 *   name, subtitle      – identity text
 *   avatar, banner      – image URLs / data URLs
 *   tier, verified      – passed through to UserAvatar
 *   editable            – show camera overlays
 *   onAvatarSelect(file), onBannerSelect(file)
 *   busy                – disables inputs while saving
 *   right               – optional node rendered top-right (actions)
 */
export default function ProfileHeader({
  name = "",
  subtitle = "",
  avatar = "",
  banner = "",
  tier = "none",
  verified = false,
  editable = false,
  onAvatarSelect,
  onBannerSelect,
  busy = false,
  right = null,
  bannerAspect = "4 / 1", // personal 4:1 (1584×396); company pages pass "5.9 / 1"
  bannerHint = "Recommended 1584 × 396 · max 8MB · PNG/JPG",
}) {
  const avatarInput = useRef(null);
  const bannerInput = useRef(null);

  return (
    <div
      className="overflow-hidden rounded-2xl border shadow-sm"
      style={{ backgroundColor: T.cardDark, borderColor: T.borderDark }}
    >
      {/* Banner — configurable aspect ratio */}
      <div className="relative w-full" style={{ aspectRatio: bannerAspect, backgroundColor: T.mapDark }}>
        {banner ? (
          <img src={banner} alt="Profile banner" className="h-full w-full object-cover" />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{ background: `linear-gradient(120deg, ${T.mapDark} 0%, ${T.surfaceDark} 100%)` }}
          >
            <span className="text-xs font-semibold" style={{ color: T.textSecondary }}>
              {bannerHint}
            </span>
          </div>
        )}

        {editable && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => bannerInput.current?.click()}
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold shadow disabled:opacity-60"
              style={{ backgroundColor: "rgba(0,0,0,0.55)", color: T.textPrimary }}
            >
              <ImagePlus className="h-3.5 w-3.5" />
              {banner ? "Change cover" : "Add cover"}
            </button>
            <input
              ref={bannerInput}
              type="file"
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={(e) => onBannerSelect?.(e.target.files?.[0])}
            />
          </>
        )}

        {right && <div className="absolute left-3 top-3">{right}</div>}
      </div>

      {/* Avatar + identity */}
      <div className="flex items-end gap-4 px-6 pb-5">
        <div className="relative -mt-10">
          <div className="rounded-full p-1" style={{ backgroundColor: T.cardDark }}>
            <UserAvatar src={avatar} name={name} tier={tier} verified={verified} size="xl" />
          </div>
          {editable && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => avatarInput.current?.click()}
                aria-label="Change profile photo"
                className="absolute bottom-1 right-1 inline-flex h-7 w-7 items-center justify-center rounded-full shadow disabled:opacity-60"
                style={{ backgroundColor: T.gold, color: "#121417" }}
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={avatarInput}
                type="file"
                accept="image/png,image/jpeg"
                className="hidden"
                onChange={(e) => onAvatarSelect?.(e.target.files?.[0])}
              />
            </>
          )}
        </div>

        <div className="flex flex-1 items-end justify-between pb-1">
          <div>
            <h2 className="text-xl font-extrabold leading-tight" style={{ color: T.textPrimary }}>
              {name || "Your name"}
            </h2>
            {subtitle && (
              <p className="text-xs font-semibold" style={{ color: T.textSecondary }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
