import { useRef } from "react";
import { Camera, ImagePlus } from "lucide-react";
import UserAvatar from "./user-avatar";

/**
 * ProfileHeader — cover banner (4:1) with an overlapping avatar.
 *
 * Read-only by default; pass `editable` + `onAvatarSelect(file)` /
 * `onBannerSelect(file)` to show upload overlays. Themed with neutral
 * design tokens (bg-card / bg-muted / foreground) so it adapts to light
 * and dark and is reusable across every role.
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
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Banner — configurable aspect ratio */}
      <div className="relative w-full bg-muted" style={{ aspectRatio: bannerAspect }}>
        {banner ? (
          <img src={banner} alt="Profile banner" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted">
            <span className="text-xs font-semibold text-muted-foreground">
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
              className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-lg bg-black/55 px-3 py-1.5 text-xs font-bold text-white shadow disabled:opacity-60"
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
          <div className="rounded-full bg-card p-1">
            <UserAvatar src={avatar} name={name} tier={tier} verified={verified} size="xl" />
          </div>
          {editable && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => avatarInput.current?.click()}
                aria-label="Change profile photo"
                className="absolute bottom-1 right-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow disabled:opacity-60"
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
            <h2 className="text-xl font-extrabold leading-tight text-foreground">
              {name || "Your name"}
            </h2>
            {subtitle && (
              <p className="text-xs font-semibold text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
