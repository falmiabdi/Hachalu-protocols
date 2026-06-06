import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAccountMedia, updateAccountMedia } from "@/store/auth-slice";
import { useToast } from "@/components/ui/use-toast";
import ProfileHeader from "@/components/common/profile-header";
import { getVerificationTier } from "@/components/common/verification-badge";
import { Camera, ImagePlus, Loader2 } from "lucide-react";

const MAX = 8 * 1024 * 1024;
const OK = ["image/png", "image/jpeg"];

function readImage(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

/**
 * ManageAccountPanel — avatar + banner management for ANY role.
 *
 * Renders the editable ProfileHeader plus explicit "Change Profile Picture"
 * and "Change Banner" buttons, and persists via PUT /api/auth/account/media.
 *
 * Props:
 *   bannerAspect / bannerHint — personal (4:1) vs company (≈5.9:1) banner.
 */
export default function ManageAccountPanel({
  bannerAspect = "4 / 1",
  bannerHint = "Personal banner · 1584 × 396 (4:1) · max 8MB · PNG/JPG",
}) {
  const dispatch = useDispatch();
  const { toast } = useToast();
  const { user } = useSelector((s) => s.auth);

  const [media, setMedia] = useState({ profilePhoto: "", profileBanner: "" });
  const [busy, setBusy] = useState(false);
  const photoRef = useRef(null);
  const bannerRef = useRef(null);

  useEffect(() => {
    dispatch(fetchAccountMedia())
      .unwrap()
      .then((r) => setMedia(r.data || { profilePhoto: "", profileBanner: "" }))
      .catch(() => {});
  }, [dispatch]);

  const save = async (key, file) => {
    if (!file) return;
    if (!OK.includes(file.type)) {
      toast({ title: "Use a PNG or JPG image", variant: "destructive" });
      return;
    }
    if (file.size > MAX) {
      toast({ title: "Image must be 8MB or smaller", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await readImage(file);
      const next = { ...media, [key]: dataUrl };
      const res = await dispatch(updateAccountMedia(next)).unwrap();
      setMedia(res.data || next);
      toast({ title: key === "profilePhoto" ? "Profile picture updated" : "Banner updated" });
    } catch (err) {
      toast({ title: "Update failed", variant: "destructive", description: err?.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ProfileHeader
        name={user?.userName || "Your account"}
        subtitle={user?.role ? user.role.replace("_", " ") : ""}
        avatar={media.profilePhoto}
        banner={media.profileBanner}
        verified={getVerificationTier(user) >= 2}
        editable
        busy={busy}
        bannerAspect={bannerAspect}
        bannerHint={bannerHint}
        onAvatarSelect={(f) => save("profilePhoto", f)}
        onBannerSelect={(f) => save("profileBanner", f)}
      />

      {/* Explicit action buttons (in addition to the inline overlays) */}
      <div className="flex flex-wrap gap-3">
        <input ref={photoRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => save("profilePhoto", e.target.files?.[0])} />
        <input ref={bannerRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => save("profileBanner", e.target.files?.[0])} />

        <button
          type="button"
          disabled={busy}
          onClick={() => photoRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          Change Profile Picture
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => bannerRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-bold text-foreground hover:bg-muted disabled:opacity-60"
        >
          <ImagePlus className="h-4 w-4" />
          Change Banner
        </button>
      </div>

      <p className="text-xs text-muted-foreground">{bannerHint}</p>
    </div>
  );
}
