
// ZNE - 08/30/2025
import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";
type ColorScheme = "brand" | "basic" | "ocean" | "forest" | "sunset" | "galaxy" | "coral" | "monochrome";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  colorScheme: ColorScheme;
  setColorScheme: (colorScheme: ColorScheme) => void;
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
    return savedColorScheme && (savedColorScheme === "brand" || savedColorScheme === "basic")
      ? savedColorScheme
      : "brand";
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
    root.classList.remove("brand-scheme", "basic-scheme", "ocean-scheme", "forest-scheme", "sunset-scheme", "galaxy-scheme", "coral-scheme", "monochrome-scheme");
    root.classList.add(`${colorScheme}-scheme`);
  }, [colorScheme]);

  const value = { theme, setTheme, colorScheme, setColorScheme };
  
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
