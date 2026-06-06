import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

/**
 * ThemeToggle — light/dark switch (WhatsApp-style).
 *
 * The initial theme is applied by an inline script in index.html BEFORE
 * React renders (so there's no flash). This component reads that state
 * from the <html> class, flips it on click, persists to localStorage,
 * and broadcasts a "themechange" event so every toggle instance on the
 * page stays in sync.
 */
function getIsDark() {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

export default function ThemeToggle({ className = "" }) {
  const [isDark, setIsDark] = useState(getIsDark);

  // Keep this instance in sync if another toggle (or tab) changes the theme.
  useEffect(() => {
    const sync = () => setIsDark(getIsDark());
    window.addEventListener("themechange", sync);
    window.addEventListener("storage", sync); // cross-tab
    return () => {
      window.removeEventListener("themechange", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = () => {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch (e) {
      /* ignore storage failures (private mode) */
    }
    window.dispatchEvent(new Event("themechange"));
    setIsDark(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Light mode" : "Dark mode"}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background/60 text-foreground transition-colors hover:bg-muted ${className}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4 text-slate-700" />
      )}
    </button>
  );
}
