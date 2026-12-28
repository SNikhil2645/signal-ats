"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "signalats-theme";

function applyTheme(stored: "light" | "dark" | null) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const shouldBeDark = stored === "dark" || (stored === null && systemDark);

  if (meta) {
    meta.setAttribute("content", stored ?? "light dark");
  }
  document.documentElement.classList.toggle("dark", shouldBeDark);
}

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const sync = () => {
      let stored: "light" | "dark" | null = null;
      try {
        const value = localStorage.getItem(STORAGE_KEY);
        if (value === "light" || value === "dark") stored = value;
      } catch {
        stored = null;
      }
      applyTheme(stored);
      setIsDark(document.documentElement.classList.contains("dark"));
    };

    sync();

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) sync();
    };

    mq.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      mq.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = () => {
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const currentlyDark = document.documentElement.classList.contains("dark");
    const target: "light" | "dark" = currentlyDark ? "light" : "dark";
    const targetMatchesSystem = (target === "dark") === systemDark;

    try {
      if (targetMatchesSystem) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, target);
      }
    } catch {
      // Ignore storage errors (e.g., restricted private mode)
    }

    applyTheme(targetMatchesSystem ? null : target);
    setIsDark(target === "dark");
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-card text-ink-secondary transition-colors hover:bg-subtle hover:text-ink cursor-pointer"
    >
      {isDark ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
