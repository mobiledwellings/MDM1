import { useState, useEffect } from "react";

// Color palettes and dark mode detection shared by the self-contained landing
// pages. Kept separate from any one page so importing the theme doesn't pull
// that page's copy into the site bundle.

export const LIGHT = {
  pageBg: "#ffffff",
  sectionBg: "#ffffff",
  altBg: "#fafafa",
  text: "#171717",
  textBody: "#404040",
  textMuted: "#737373",
  textSubtle: "#a3a3a3",
  border: "#e5e5e5",
  stepBorder: "#d4d4d4",
  ctaBg: "#171717",
  ctaText: "#ffffff",
  ctaHover: "#404040",
};

export const DARK = {
  pageBg: "#171717",
  sectionBg: "#171717",
  altBg: "#262626",
  text: "#ffffff",
  textBody: "#d4d4d4",
  textMuted: "#a3a3a3",
  textSubtle: "#737373",
  border: "#404040",
  stepBorder: "#525252",
  ctaBg: "#ffffff",
  ctaText: "#171717",
  ctaHover: "#e5e5e5",
};

export function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === "undefined") return false;
    return document.documentElement.classList.contains("dark");
  });
  useEffect(() => {
    if (typeof document === "undefined") return;
    const update = () =>
      setIsDark(document.documentElement.classList.contains("dark"));
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);
  return isDark;
}
