import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export const themes = [
  { id: "moonlight", name: "Moonlight", background: "#090A12", surface: "#17152B", accent: "#D8C5FF", secondary: "#8E7BC4", gradient: ["#211B3D", "#11111F", "#090A12"] },
  { id: "ocean", name: "Midnight Ocean", background: "#071018", surface: "#102331", accent: "#8FE5F2", secondary: "#4D9EB5", gradient: ["#123B50", "#0B1B2B", "#071018"] },
  { id: "sakura", name: "Sakura Dream", background: "#160D18", surface: "#2A172B", accent: "#FFB8D2", secondary: "#C77FA7", gradient: ["#51243F", "#261426", "#160D18"] },
  { id: "emerald", name: "Eternal Jade", background: "#09130F", surface: "#14251D", accent: "#A6E8C1", secondary: "#5AAB83", gradient: ["#1B4434", "#10241B", "#09130F"] },
  { id: "sunset", name: "Violet Sunset", background: "#160D13", surface: "#2A1724", accent: "#FFC18F", secondary: "#C27B9A", gradient: ["#583044", "#2B1828", "#160D13"] }
] as const;

export const banners = [
  { id: "starlit", name: "Starlit Sky", rarity: "Starter", symbol: "✦", colors: ["#40366B", "#17182E"] },
  { id: "aurora", name: "Aurora Veil", rarity: "Rare", symbol: "☾", colors: ["#17636B", "#34245E"] },
  { id: "sakura-bloom", name: "Sakura Bloom", rarity: "Epic", symbol: "花", colors: ["#8B416B", "#34213F"] },
  { id: "golden-hour", name: "Golden Hour", rarity: "Legendary", symbol: "✧", colors: ["#9A633A", "#3A2446"] }
] as const;

export const frames = [
  { id: "silver", name: "Silver Orbit", rarity: "Starter", color: "#BFC7E8" },
  { id: "violet", name: "Violet Halo", rarity: "Rare", color: "#B99BFF" },
  { id: "aqua", name: "Celestial Tide", rarity: "Epic", color: "#83E8F0" },
  { id: "gold", name: "Solar Crown", rarity: "Legendary", color: "#F5C66E" }
] as const;

export const badges = [
  { id: "moonwalker", name: "Moonwalker", detail: "First steps in TSUKI", icon: "moon" as const, rarity: "Starter" },
  { id: "stargazer", name: "Stargazer", detail: "A curious explorer", icon: "sparkles" as const, rarity: "Rare" },
  { id: "night-owl", name: "Night Owl", detail: "For the late-night watchers", icon: "moon-outline" as const, rarity: "Epic" },
  { id: "collector", name: "Collector", detail: "A growing anime library", icon: "albums" as const, rarity: "Legendary" }
] as const;

type Customization = { themeId: string; bannerId: string; frameId: string; badgeId: string };
const initial: Customization = { themeId: "moonlight", bannerId: "starlit", frameId: "silver", badgeId: "moonwalker" };
type ThemeContextValue = { customization: Customization; theme: typeof themes[number]; setCustomization: (next: Partial<Customization>) => void };
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [customization, setValue] = useState<Customization>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem("tsuki-customization-v1").then((raw) => {
      if (raw) {
        try { setValue({ ...initial, ...JSON.parse(raw) }); } catch { setValue(initial); }
      }
    }).catch(() => undefined).finally(() => setLoaded(true));
  }, []);
  useEffect(() => {
    if (loaded) AsyncStorage.setItem("tsuki-customization-v1", JSON.stringify(customization)).catch(() => undefined);
  }, [customization, loaded]);
  const setCustomization = (next: Partial<Customization>) => setValue((current) => ({ ...current, ...next }));
  const theme = themes.find((item) => item.id === customization.themeId) ?? themes[0];
  const value = useMemo(() => ({ customization, theme, setCustomization }), [customization, theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTSUKITheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTSUKITheme must be used inside ThemeProvider");
  return value;
}
