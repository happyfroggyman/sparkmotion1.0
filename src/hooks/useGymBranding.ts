import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { applyBrandingToDocument, isValidHexColor, resetBrandingToDefault } from "@/utils/brandingUtils";

interface GymBranding {
  primary_color: string;
  secondary_color: string;
  mobile_color: string;
  logo_url: string | null;
  background_image_url: string | null;
  background_transparency: number;
  splash_image_url: string | null;
  splash_title: string | null;
}

interface GymDetails {
  id: string;
  name: string;
  street?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  phone_number?: string;
}

interface GymWithBranding {
  gymDetails: GymDetails;
  branding: GymBranding | null;
}

const CACHE_KEY_PREFIX = "gym_branding_";
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

function getCachedBranding(gymSlug: string): GymWithBranding | null {
  try {
    const cached = localStorage.getItem(`${CACHE_KEY_PREFIX}${gymSlug}`);
    if (!cached) return null;

    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp > CACHE_DURATION) {
      localStorage.removeItem(`${CACHE_KEY_PREFIX}${gymSlug}`);
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

function setCachedBranding(gymSlug: string, data: GymWithBranding): void {
  try {
    localStorage.setItem(
      `${CACHE_KEY_PREFIX}${gymSlug}`,
      JSON.stringify({ data, timestamp: Date.now() })
    );
  } catch {
    // Silently fail if localStorage is unavailable
  }
}

export function useGymBranding(gymSlug: string | undefined) {
  const [cachedData, setCachedData] = useState<GymWithBranding | null>(null);
  const [brandingApplied, setBrandingApplied] = useState(false);

  // Try to get cached data immediately
  useEffect(() => {
    if (gymSlug) {
      const cached = getCachedBranding(gymSlug);
      if (cached) {
        setCachedData(cached);
        // Apply cached branding immediately
        if (cached.branding) {
          applyBrandingToDocument(cached.branding);
          setBrandingApplied(true);
        }
      }
    }
  }, [gymSlug]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["gym-with-branding", gymSlug],
    queryFn: async () => {
      if (!gymSlug) throw new Error("Gym slug is required");

      console.log("[useGymBranding] Fetching branding for gymSlug:", gymSlug);

      // First fetch the gym details
      const { data: gymData, error: gymError } = await supabase
        .from("gyms")
        .select("id, name, street, city, state, postal_code, phone_number")
        .eq("slug", gymSlug)
        .single();

      if (gymError) {
        console.error("[useGymBranding] Error fetching gym:", gymError);
        throw gymError;
      }

      console.log("[useGymBranding] Gym data fetched:", gymData);

      // Then fetch the branding separately
      const { data: brandingData, error: brandingError } = await supabase
        .from("portal_branding")
        .select(
          "primary_color, secondary_color, mobile_color, logo_url, background_image_url, background_transparency, splash_image_url, splash_title"
        )
        .eq("gym_id", gymData.id)
        .maybeSingle();

      if (brandingError) {
        console.error("[useGymBranding] Error fetching branding:", brandingError);
      }

      // Normalize legacy defaults so they don't override the design system
      const LEGACY_BLUE = "#1E40AF";
      const LEGACY_RED = "#DC2626";
      const normalize = (hex: string, legacy: string) =>
        isValidHexColor(hex) && hex.toUpperCase() !== legacy ? hex : "";

      const cleanedBranding = brandingData
        ? {
            ...brandingData,
            primary_color: normalize(brandingData.primary_color, LEGACY_BLUE),
            secondary_color: normalize(brandingData.secondary_color, LEGACY_BLUE),
            mobile_color: normalize(brandingData.mobile_color, LEGACY_RED),
          }
        : null;

      const result: GymWithBranding = {
        gymDetails: {
          id: gymData.id,
          name: gymData.name,
          street: gymData.street,
          city: gymData.city,
          state: gymData.state,
          postal_code: gymData.postal_code,
          phone_number: gymData.phone_number,
        },
        branding: cleanedBranding,
      };

      // Cache the result
      setCachedBranding(gymSlug, result);

      console.log("[useGymBranding] Final result:", result);

      return result;
    },
    enabled: !!gymSlug,
    staleTime: CACHE_DURATION,
  });

  // Apply branding when fresh data arrives
  useEffect(() => {
    if (!data) return;
    const b = data.branding;
    const hasValid = !!(
      b && (isValidHexColor(b.primary_color) || isValidHexColor(b.secondary_color) || isValidHexColor(b.mobile_color))
    );

    if (hasValid && !brandingApplied) {
      applyBrandingToDocument(b);
      setBrandingApplied(true);
    } else if (!hasValid && brandingApplied) {
      resetBrandingToDefault();
      setBrandingApplied(false);
    }
  }, [data, brandingApplied]);

  // Return cached data immediately if available, otherwise wait for query
  return {
    gymDetails: cachedData?.gymDetails || data?.gymDetails || null,
    branding: cachedData?.branding || data?.branding || null,
    isLoading: !cachedData && isLoading,
    error,
  };
}
