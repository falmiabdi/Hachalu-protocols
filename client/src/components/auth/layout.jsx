import { Outlet } from "react-router-dom";
import authBackground from "@/assets/stargebeya Logo background.png";
import brandLogo from "@/assets/starGebeya.png";

function AuthLayout() {
  return (
    <div className="flex min-h-screen w-full">
      {/* Brand panel — custom StarGebeya background + logo */}
      <div className="relative hidden w-1/2 items-center justify-center overflow-hidden lg:flex">
        <img
          src={authBackground}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Brand-tinted overlay for contrast (slate-900 → blue-900) */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/85 via-slate-900/70 to-blue-900/80" />

        <div className="relative z-10 max-w-md space-y-6 px-12 text-center text-white">
          <img
            src={brandLogo}
            alt="StarGebeya"
            className="mx-auto h-24 w-24 rounded-2xl bg-white/10 p-2 shadow-lg ring-1 ring-white/20 backdrop-blur-sm"
          />
          <h1 className="font-playfair text-4xl font-extrabold tracking-tight">
            StarGebeya
          </h1>
          <p className="text-lg font-medium text-blue-100">
            Ethiopia's premium marketplace for bespoke fashion, trusted delivery, and secure escrow payments.
          </p>
          <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-amber-300 ring-1 ring-white/20 backdrop-blur-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
            Verified sellers · Real-time tracking
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center bg-background px-4 py-12 sm:px-6 lg:px-8">
        {/* Mobile brand mark (logo only) */}
        <div className="w-full max-w-md">
          <div className="mb-8 flex flex-col items-center lg:hidden">
            <img src={brandLogo} alt="StarGebeya" className="h-16 w-16 rounded-xl" />
            <span className="mt-2 font-playfair text-2xl font-extrabold text-slate-900">
              StarGebeya
            </span>
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
