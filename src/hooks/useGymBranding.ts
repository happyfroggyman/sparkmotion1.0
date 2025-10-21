import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { applyBrandingToDocument } from "@/utils/brandingUtils";

interface GymBranding {
  primary_color: string;
  secondary_color: string;
  mobile_color: string;
  logo_url: string | null;
  background_image_url: string | null;
  background_transparency: boolean;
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

      const { data: gymData, error: gymError } = await supabase
        .from("gyms")
        .select(
          `
          id,
          name,
          street,
          city,
          state,
          postal_code,
          phone_number,
          portal_branding (
            primary_color,
            secondary_color,
            mobile_color,
            logo_url,
            background_image_url,
            background_transparency,
            splash_image_url,
            splash_title
          )
        `
        )
        .eq("slug", gymSlug)
        .single();

      if (gymError) throw gymError;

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
        branding: gymData.portal_branding?.[0] || null,
      };

      // Cache the result
      setCachedBranding(gymSlug, result);

      return result;
    },
    enabled: !!gymSlug,
    staleTime: CACHE_DURATION,
  });

  // Apply branding when fresh data arrives
  useEffect(() => {
    if (data?.branding && !brandingApplied) {
      applyBrandingToDocument(data.branding);
      setBrandingApplied(true);
    }
  }, [data?.branding, brandingApplied]);

  // Return cached data immediately if available, otherwise wait for query
  return {
    gymDetails: cachedData?.gymDetails || data?.gymDetails || null,
    branding: cachedData?.branding || data?.branding || null,
    isLoading: !cachedData && isLoading,
    error,
  };
}
