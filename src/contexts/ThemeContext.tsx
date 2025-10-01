
// ZNE - 08/30/2025
import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";
type ColorScheme = "brand" | "basic" | "custom";

interface CustomColors {
  primary: string; // HSL format: "hue saturation lightness"
  secondary: string;
  accent: string;
  sidebarBackground: string;
  sidebarForeground: string;
  sidebarAccent: string;
}

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  colorScheme: ColorScheme;
  setColorScheme: (colorScheme: ColorScheme) => void;
  customColors: CustomColors;
  setCustomColors: (colors: CustomColors) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    // Get saved theme from localStorage or default to light
    const savedTheme = localStorage.getItem("theme") as Theme;
    return savedTheme && (savedTheme === "light" || savedTheme === "dark") 
      ? savedTheme 
      : "light";
  });

  const [colorScheme, setColorScheme] = useState<ColorScheme>(() => {
    // Get saved color scheme from localStorage or default to brand
    const savedColorScheme = localStorage.getItem("colorScheme") as ColorScheme;
    return savedColorScheme && (savedColorScheme === "brand" || savedColorScheme === "basic" || savedColorScheme === "custom")
      ? savedColorScheme
      : "brand";
  });

  const [customColors, setCustomColors] = useState<CustomColors>(() => {
    // Get saved custom colors from localStorage or use defaults
    const savedColors = localStorage.getItem("customColors");
    if (savedColors) {
      try {
        return JSON.parse(savedColors);
      } catch (e) {
        console.error("Failed to parse custom colors", e);
      }
    }
    return {
      primary: "262 83% 58%", // Default purple
      secondary: "217 91% 60%", // Default blue
      accent: "280 89% 65%", // Default pink
      sidebarBackground: "262 83% 58%", // Default purple
      sidebarForeground: "0 0% 100%", // White
      sidebarAccent: "0 0% 100%", // White for active state
    };
  });

  useEffect(() => {
    // Save theme preference to localStorage
    localStorage.setItem("theme", theme);
    
    // Apply the theme to the document
    const root = window.document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(theme);
  }, [theme]);

  useEffect(() => {
    // Save color scheme preference to localStorage
    localStorage.setItem("colorScheme", colorScheme);
    
    // Apply the color scheme to the document
    const root = window.document.documentElement;
    root.classList.remove("brand-scheme", "basic-scheme", "custom-scheme");
    root.classList.add(`${colorScheme}-scheme`);
  }, [colorScheme]);

  useEffect(() => {
    // Save custom colors to localStorage
    localStorage.setItem("customColors", JSON.stringify(customColors));
    
    // Apply custom colors as CSS variables when custom scheme is active
    if (colorScheme === "custom") {
      const root = window.document.documentElement;
      root.style.setProperty("--primary", customColors.primary);
      root.style.setProperty("--primary-foreground", "0 0% 100%");
      root.style.setProperty("--secondary", customColors.secondary);
      root.style.setProperty("--secondary-foreground", "0 0% 100%");
      root.style.setProperty("--accent", customColors.accent);
      root.style.setProperty("--accent-foreground", "0 0% 100%");
      
      // Sidebar colors
      root.style.setProperty("--sidebar-background", customColors.sidebarBackground);
      root.style.setProperty("--sidebar-foreground", customColors.sidebarForeground);
      root.style.setProperty("--sidebar-primary", customColors.sidebarBackground);
      root.style.setProperty("--sidebar-primary-foreground", customColors.sidebarForeground);
      root.style.setProperty("--sidebar-accent", customColors.sidebarAccent);
      root.style.setProperty("--sidebar-accent-foreground", customColors.sidebarBackground);
    }
  }, [customColors, colorScheme]);

  const value = { theme, setTheme, colorScheme, setColorScheme, customColors, setCustomColors };
  
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
