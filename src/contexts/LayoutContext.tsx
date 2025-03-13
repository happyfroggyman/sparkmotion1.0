
import React, { createContext, useContext, useEffect, useState } from "react";

type LayoutDensity = "compact" | "comfortable" | "expanded";

interface LayoutContextType {
  density: LayoutDensity;
  setDensity: (density: LayoutDensity) => void;
}

const LayoutContext = createContext<LayoutContextType | undefined>(undefined);

export function LayoutProvider({ children }: { children: React.ReactNode }) {
  const [density, setDensity] = useState<LayoutDensity>(() => {
    // Get saved density from localStorage or default to expanded
    const savedDensity = localStorage.getItem("layoutDensity") as LayoutDensity;
    return savedDensity && ["compact", "comfortable", "expanded"].includes(savedDensity)
      ? savedDensity
      : "expanded";
  });

  useEffect(() => {
    // Save density preference to localStorage
    localStorage.setItem("layoutDensity", density);
    
    // Apply layout density classes to the document
    const root = window.document.documentElement;
    root.classList.remove("layout-compact", "layout-comfortable", "layout-expanded");
    root.classList.add(`layout-${density}`);
  }, [density]);

  const value = { density, setDensity };
  
  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
}

export function useLayout() {
  const context = useContext(LayoutContext);
  if (context === undefined) {
    throw new Error("useLayout must be used within a LayoutProvider");
  }
  return context;
}
