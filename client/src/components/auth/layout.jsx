import { Outlet } from "react-router-dom";
import brandLogo from "@/assets/hacaaluu protocols logo.jpg";

function AuthLayout() {
  return (
    <div className="flex min-h-screen w-full">
      {/* Brand panel — dark background + Hachaaluu Protocols logo */}
      <div className="relative hidden w-1/2 items-center justify-center overflow-hidden lg:flex bg-gradient-to-br from-[#0f172a] via-[#111827] to-[#1a1a2e]">
        <div className="pointer-events-none absolute -left-32 -top-32 h-[500px] w-[500px] rounded-full bg-[#f59e0b]/5" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-[500px] w-[500px] rounded-full bg-[#f59e0b]/5" />

        <div className="relative z-10 max-w-md space-y-6 px-12 text-center text-white">
          <img
            src={brandLogo}
            alt="Hachaaluu Protocols"
            className="mx-auto h-28 w-28 rounded-2xl bg-white/10 p-2 shadow-lg ring-1 ring-white/20 backdrop-blur-sm object-cover"
          />
          <h1 className="font-playfair text-4xl font-extrabold tracking-tight">
            Hachaaluu Protocols
          </h1>
          <p className="text-lg font-medium text-blue-100">
            Premium fashion marketplace with secure checkout and trusted delivery.
          </p>
          <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-amber-300 ring-1 ring-white/20 backdrop-blur-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
            Secure Payments · Trusted Delivery
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center bg-background px-4 py-12 sm:px-6 lg:px-8">
        {/* Mobile brand mark (logo only) */}
        <div className="w-full max-w-md">
          <div className="mb-8 flex flex-col items-center lg:hidden">
            <img src={brandLogo} alt="Hachaaluu Protocols" className="h-16 w-16 rounded-xl object-cover" />
            <span className="mt-2 font-playfair text-2xl font-extrabold text-slate-900">
              Hachaaluu Protocols
            </span>
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
