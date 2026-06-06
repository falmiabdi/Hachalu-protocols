import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * ThemeContext — single source of truth for light/dark mode.
 *
 * The initial `.dark` class is set by an inline script in index.html BEFORE
 * React mounts (no flash). This provider mirrors that state into React,
 * persists explicit choices to localStorage, and (when the user hasn't made
 * an explicit choice) follows the OS preference live.
 *
 * Usage:
 *   const { theme, isDark, toggleTheme, setTheme } = useTheme();
 */
const ThemeContext = createContext({
  theme: "light",
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

function getInitialTheme() {
  if (typeof document === "undefined") return "light";
  // Trust the class the inline bootstrap script already applied.
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);

  const applyTheme = useCallback((next) => {
    document.documentElement.classList.toggle("dark", next === "dark");
    setThemeState(next);
  }, []);

  const setTheme = useCallback(
    (next) => {
      try {
        localStorage.setItem("theme", next); // explicit user choice
      } catch (e) {
        /* private mode — ignore */
      }
      applyTheme(next);
    },
    [applyTheme]
  );

  const toggleTheme = useCallback(
    () => setTheme(theme === "dark" ? "light" : "dark"),
    [theme, setTheme]
  );

  // Follow OS changes ONLY when the user hasn't pinned a preference.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e) => {
      let stored = null;
      try {
        stored = localStorage.getItem("theme");
      } catch (err) {
        /* ignore */
      }
      if (!stored) applyTheme(e.matches ? "dark" : "light");
    };
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, [applyTheme]);

  // Keep multiple tabs in sync.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "theme" && e.newValue) applyTheme(e.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [applyTheme]);

  const value = useMemo(
    () => ({ theme, isDark: theme === "dark", setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

export default ThemeContext;
