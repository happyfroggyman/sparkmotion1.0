
// ZNE - 08/30/2025
import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";
type ColorScheme = "brand" | "basic" | "custom";

interface CustomColors {
  primary: string;
  secondary: string;
  accent: string;
  sidebar: string;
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
    const savedColors = localStorage.getItem("customColors");
    return savedColors ? JSON.parse(savedColors) : {
      primary: "262 83% 58%",
      secondary: "217 91% 60%",
      accent: "280 80% 55%",
      sidebar: "240 10% 3.9%"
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
    
    // Check if we're on the portal subdomain - don't override portal branding
    const isPortalSubdomain = window.location.hostname.startsWith('portal.');
    if (isPortalSubdomain) {
      // On portal subdomain, don't apply admin theme - let gym branding take precedence
      return;
    }
    
    // Apply the color scheme to the document (admin dashboard only)
    const root = window.document.documentElement;
    root.classList.remove("brand-scheme", "basic-scheme", "custom-scheme");
    root.classList.add(`${colorScheme}-scheme`);

    // Apply custom colors if custom scheme is selected
    if (colorScheme === "custom") {
      root.style.setProperty("--primary", customColors.primary);
      root.style.setProperty("--secondary", customColors.secondary);
      root.style.setProperty("--accent", customColors.accent);
      root.style.setProperty("--sidebar-background", customColors.sidebar);
      root.style.setProperty("--sidebar-foreground", "0 0% 100%"); // White text on custom sidebar
      root.style.setProperty("--sidebar-primary", "0 0% 100%");
      root.style.setProperty("--sidebar-accent", customColors.accent);
      root.style.setProperty("--sidebar-border", customColors.sidebar);
    } else {
      // Remove custom color overrides
      root.style.removeProperty("--primary");
      root.style.removeProperty("--secondary");
      root.style.removeProperty("--accent");
      root.style.removeProperty("--sidebar-background");
      root.style.removeProperty("--sidebar-foreground");
      root.style.removeProperty("--sidebar-primary");
      root.style.removeProperty("--sidebar-accent");
      root.style.removeProperty("--sidebar-border");
    }
  }, [colorScheme, customColors]);

  useEffect(() => {
    // Save custom colors to localStorage
    localStorage.setItem("customColors", JSON.stringify(customColors));
  }, [customColors]);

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
