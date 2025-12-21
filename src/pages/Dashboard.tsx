import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Pencil, Save, Plus } from 'lucide-react';
import { availableWidgets, WidgetDefinition } from '@/components/dashboard/WidgetTypes';
import { AddWidgetDialog } from '@/components/dashboard/AddWidgetDialog';
import { Responsive, WidthProvider, Layout } from 'react-grid-layout';
import { WidgetWrapper } from '@/components/dashboard/WidgetWrapper';
import { TrialBanner } from '@/components/dashboard/TrialBanner';
import { useSubscriptionInfo } from '@/hooks/useSubscriptionInfo';
import { GroupMessagingTest } from '@/components/messaging/GroupMessagingTest';
import 'react-grid-layout/css/styles.css';

// Create a responsive grid layout with width provider
const ResponsiveGridLayout = WidthProvider(Responsive);

// Define the type for the config property
export interface WidgetConfig {
  [key: string]: string | number | boolean | null | WidgetConfig | WidgetConfig[];
}

// Interface for widget instance with unique ID and position
export interface WidgetInstance {
  instanceId: string;
  widgetId: string;
  position?: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

// Define dashboard config interface to match Supabase table structure
interface DashboardConfig {
  user_id: string;
  config: WidgetInstance[];
  updated_at: string;
}

// Default widget IDs that should be included for new accounts
const defaultWidgetIds = [
  'total_students',
  'classes_this_week', 
  'monthly_revenue',
  'new_enrollments',
  'quick_actions',
  'staff_invitation_code',
  'parent_signup_link',
  'class_distribution',
  'top_classes',
  'enrollment_trends',
  'class_capacity'
];

const Dashboard = () => {
  const { profile, loading: authLoading, gymData, showTutorial, setShowTutorial } = useAuth();
  const { toast } = useToast();
  const { subscriptionInfo, loading: subscriptionLoading } = useSubscriptionInfo();
  const firstLoad = useRef(true); // Track first load to suppress initial error
  const [widgetInstances, setWidgetInstances] = useState<WidgetInstance[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingWidget, setIsAddingWidget] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ctrl+S to save
      if ((event.ctrlKey || event.metaKey) && event.key === 's') {
        event.preventDefault();
        if (isEditing) {
          saveConfig();
        }
      }
      
      // Escape to exit edit mode
      if (event.key === 'Escape') {
        if (isEditing) {
          setIsEditing(false);
          toast({
            title: "Edit mode disabled",
            description: "Dashboard editing has been cancelled."
          });
        }
        if (isAddingWidget) {
          setIsAddingWidget(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEditing, isAddingWidget, toast]);
  
  // Tutorial functions
  const startTutorial = () => {
    setShowTutorial(false);
    // Placeholder for tutorial route navigation
    console.log('Tutorial would start here');
    toast({
      title: "Tutorial Starting",
      description: "Tutorial functionality will be implemented soon!"
    });
  };

  const skipTutorial = () => {
    setShowTutorial(false);
    toast({
      title: "Tutorial Skipped",
      description: "You can always access help from the support section."
    });
  };
  
  // Grid layout configuration constants
  const rowHeight = 100;
  const margin = [16, 16];
  const marginY = margin[1];

  // Default layout configuration for widgets - this is now the standard default
  const defaultLayout = [
    { i: 'total_students', x: 0, y: 0, w: 3, h: 2 },
    { i: 'classes_this_week', x: 3, y: 0, w: 3, h: 2 },
    { i: 'monthly_revenue', x: 6, y: 0, w: 3, h: 2 },
    { i: 'new_enrollments', x: 9, y: 0, w: 3, h: 2 },
    { i: 'quick_actions', x: 0, y: 2, w: 6, h: 3 },
    { i: 'staff_invitation_code', x: 6, y: 2, w: 6, h: 3 },
    { i: 'parent_signup_link', x: 0, y: 5, w: 12, h: 5 },
    { i: 'class_distribution', x: 0, y: 10, w: 4, h: 4 },
    { i: 'top_classes', x: 4, y: 10, w: 4, h: 4 },
    { i: 'enrollment_trends', x: 8, y: 10, w: 4, h: 4 },
    { i: 'class_capacity', x: 0, y: 14, w: 12, h: 2 }
  ];

  // Function to create default widget instances for new accounts
  const createDefaultWidgetInstances = (): WidgetInstance[] => {
    return defaultWidgetIds.map((widgetId, index) => {
      const normalizedWidgetId = normalizeWidgetId(widgetId);
      const defaultPosition = defaultLayout.find(layout => layout.i === normalizedWidgetId);
      
      return {
        instanceId: `${normalizedWidgetId}-${Date.now()}-${index}`,
        widgetId: normalizedWidgetId,
        position: defaultPosition ? {
          x: defaultPosition.x,
          y: defaultPosition.y,
          w: defaultPosition.w,
          h: defaultPosition.h
        } : {
          x: (index % 3) * 4,
          y: Math.floor(index / 3) * 4,
          w: 4,
          h: 4
        }
      };
    });
  };

  // Function to normalize widgetId values
  const normalizeWidgetId = (widgetId: string): string => {
    // First convert dashes to underscores
    let normalized = widgetId.toLowerCase().replace(/-/g, '_');
    
    // Then handle special case conversions
    switch (normalized) {
      case 'stats':
        return 'total_students';
      case 'quick_actions':
      case 'quick-actions':
        return 'quick_actions';
      case 'staff_invitation':
      case 'staff-invitation':
        return 'staff_invitation_code';
      case 'parent_signup':
      case 'parent-signup':
        return 'parent_signup_link';
      default:
        return normalized;
    }
  };

  // Function to check and prevent overlaps in the layout
  const preventOverlaps = (widgets: WidgetInstance[]): WidgetInstance[] => {
    // Sort by y position first, then by x
    const sortedWidgets = [...widgets].sort((a, b) => {
      const yA = a.position?.y || 0;
      const yB = b.position?.y || 0;
      
      if (yA === yB) {
        return (a.position?.x || 0) - (b.position?.x || 0);
      }
      
      return yA - yB;
    });
    
    // Keep track of taken spaces
    const grid: { [key: string]: boolean } = {};
    const adjustedWidgets: WidgetInstance[] = [];
    
    sortedWidgets.forEach(widget => {
      const x = widget.position?.x || 0;
      let y = widget.position?.y || 0;
      const w = widget.position?.w || 4;
      const h = widget.position?.h || 4;
      
      // Find the first available y position
      let newY = y;
      let foundSpace = false;
      
      while (!foundSpace) {
        foundSpace = true;
        
        // Check if this space is available
        for (let xi = x; xi < x + w; xi++) {
          for (let yi = newY; yi < newY + h; yi++) {
            if (grid[`${xi},${yi}`]) {
              foundSpace = false;
              break;
            }
          }
          if (!foundSpace) break;
        }
        
        if (!foundSpace) {
          newY++;
        }
      }
      
      // Mark the space as taken
      for (let xi = x; xi < x + w; xi++) {
        for (let yi = newY; yi < newY + h; yi++) {
          grid[`${xi},${yi}`] = true;
        }
      }
      
      adjustedWidgets.push({
        ...widget,
        position: {
          ...(widget.position || { x: 0, y: 0, w: 4, h: 4 }),
          y: newY
        }
      });
    });
    
    return adjustedWidgets;
  };

  // Check for profile errors and gym_id availability
  useEffect(() => {
    // Only check for gym_id after auth is fully loaded and we have a profile
    if (!authLoading && profile) {
      console.log('Dashboard checking profile:', { 
        authLoading, 
        profileId: profile.id, 
        gymId: profile.gym_id,
        role: profile.role,
        gymName: gymData?.name,
        firstLoad: firstLoad.current
      });
      
      if (!profile.gym_id) {
        const errorMsg = 'No gym ID found for current user. Please refresh the page.';
        console.error(errorMsg, 'Profile:', profile, 'firstLoad:', firstLoad.current);
        setProfileError(errorMsg);
        
        // Only show error toast if not on first load
        if (!firstLoad.current) {
          toast({
            variant: 'destructive',
            title: 'Profile Error',
            description: errorMsg,
          });
        }
      } else {
        console.log('Profile validated successfully with gym_id:', profile.gym_id);
        setProfileError(null);
      }
    } else if (!authLoading && !profile) {
      console.log('Dashboard: No profile found after auth loading completed');
      setProfileError('Profile not found. Please try signing in again.');
    }
    
    // Set firstLoad to false after first effect run
    if (firstLoad.current) {
      firstLoad.current = false;
    }
  }, [profile, authLoading, gymData, toast]);

  // Cache management for dashboard config
  const getCacheKey = (userId: string) => `dashboard_config_${userId}`;
  const DASHBOARD_CACHE_DURATION = 300000; // 5 minutes

  const getCachedDashboard = (userId: string) => {
    try {
      const cached = localStorage.getItem(getCacheKey(userId));
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < DASHBOARD_CACHE_DURATION) {
          console.log('📦 Using cached dashboard config');
          return data;
        }
      }
    } catch (error) {
      console.error('Error reading dashboard cache:', error);
    }
    return null;
  };

  const setCachedDashboard = (userId: string, data: WidgetInstance[]) => {
    try {
      localStorage.setItem(getCacheKey(userId), JSON.stringify({
        data,
        timestamp: Date.now()
      }));
      console.log('💾 Dashboard config cached successfully');
    } catch (error) {
      console.error('Error caching dashboard config:', error);
    }
  };

  // Fetch widget configuration from Supabase
  useEffect(() => {
    const fetchConfig = async () => {
      console.log('🔄 fetchConfig START:', { 
        authLoading, 
        profileId: profile?.id, 
        gymId: profile?.gym_id,
        timestamp: new Date().toISOString()
      });

      // Wait for auth to finish loading and ensure we have profile with gym_id
      if (authLoading || !profile?.id || !profile?.gym_id) {
        console.log('⏸️ fetchConfig WAITING for auth/profile data...', { 
          authLoading, 
          profileId: profile?.id, 
          gymId: profile?.gym_id 
        });
        
        // Don't set loading to false yet if we're still waiting for profile data
        if (!authLoading && profile?.id && !profile?.gym_id) {
          console.warn('⚠️ Profile loaded but missing gym_id, keeping loading state');
        }
        return;
      }
      
      console.log('✅ fetchConfig PROCEEDING with profile:', profile);
      
      // Try to load from cache first and display immediately
      const cachedData = getCachedDashboard(profile.id);
      if (cachedData) {
        console.log('🚀 Loading dashboard from cache');
        setWidgetInstances(cachedData);
        setIsLoading(false);
      }

      // Create a promise that races between the Supabase query and a timeout
      const supabaseQuery = async () => {
        console.log('🔍 Starting Supabase query for dashboard_config...');
        
        const { data, error } = await supabase
          .from('dashboard_config')
          .select('config')
          .eq('user_id', profile.id)
          .maybeSingle();
          
        return { data, error };
      };

      const timeoutPromise = new Promise<{ data: null; error: Error }>((_, reject) => {
        setTimeout(() => {
          reject(new Error('Dashboard config query timeout'));
        }, 20000); // 20 second timeout for slow networks
      });

      try {
        // Race the Supabase query against timeout
        const result = await Promise.race([
          supabaseQuery(),
          timeoutPromise
        ]);

        const { data, error } = result;
        console.log('📊 Supabase query completed:', { data, error });
        
        let initialWidgets: WidgetInstance[] = [];
        
        if (error) {
          console.error('❌ Error fetching dashboard config:', error);
          if (!cachedData) {
            toast({
              title: 'Error loading dashboard',
              description: 'Failed to load dashboard configuration. Using default layout.',
              variant: 'destructive'
            });
          }
          console.log('🔄 Creating default widgets due to error...');
          initialWidgets = createDefaultWidgetInstances();
          console.log('✅ Default widgets created:', initialWidgets.length, 'widgets');
        } else if (data?.config) {
          console.log('📁 Processing existing config data...');
          
          // Parse existing config data
          let configData: WidgetInstance[] = [];
          try {
            console.log('🔧 Parsing config data, type:', typeof data.config);
            configData = Array.isArray(data.config) 
              ? data.config as unknown as WidgetInstance[]
              : typeof data.config === 'string' 
                ? JSON.parse(data.config) 
                : [];
            console.log('✅ Config data parsed successfully:', configData.length, 'items');
          } catch (e) {
            console.error('❌ Error parsing config data:', e);
            configData = [];
          }
          
          console.log('📊 Processing fetched widget data:', configData);
          
          // Normalize widget IDs and apply default positions
          console.log('🔄 Normalizing widget IDs and positions...');
          initialWidgets = configData.map((widget, index) => {
            console.log(`Processing widget ${index + 1}/${configData.length}:`, widget.widgetId);
            const normalizedWidgetId = normalizeWidgetId(widget.widgetId);
            const defaultPosition = defaultLayout.find(layout => layout.i === normalizedWidgetId);
            
            const processedWidget = {
              ...widget,
              widgetId: normalizedWidgetId,
              instanceId: widget.instanceId || `${normalizedWidgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              position: widget.position || defaultPosition && {
                x: defaultPosition.x,
                y: defaultPosition.y,
                w: defaultPosition.w,
                h: defaultPosition.h
              } || {
                x: 0, y: 0, w: 4, h: 4
              }
            };
            console.log(`✅ Processed widget ${index + 1}:`, processedWidget);
            return processedWidget;
          });
          console.log('✅ Widget normalization completed');
        } else {
          console.log('🆕 No existing config found, creating default widget layout');
          
          console.log('🔄 Creating default widget instances...');
          initialWidgets = createDefaultWidgetInstances();
          console.log('✅ Default widgets created:', initialWidgets.length, 'widgets');
          
          // Save the default configuration immediately for new accounts
          console.log('💾 Saving default configuration for new account...');
          try {
            const { error: saveError } = await supabase
              .from('dashboard_config')
              .upsert({
                user_id: profile.id,
                config: initialWidgets as unknown as any,
                updated_at: new Date().toISOString()
              }, {
                onConflict: 'user_id'
              });
              
            if (saveError) {
              console.error('❌ Error saving default dashboard config:', saveError);
            } else {
              console.log('✅ Default dashboard configuration saved successfully');
            }
          } catch (saveErr) {
            console.error('❌ Exception saving default config:', saveErr);
          }
        }
        
        console.log('🔄 Preventing overlaps...');
        // Adjust positions to prevent overlaps
        const adjustedWidgets = preventOverlaps(initialWidgets);
        console.log('✅ Overlap prevention completed');
        console.log('📊 Final processed widgets:', adjustedWidgets);
        console.log('🎯 Setting widget instances - gymId available:', !!profile?.gym_id);
        
        // Update UI and cache only if we got fresh data (not cached)
        if (!cachedData || JSON.stringify(adjustedWidgets) !== JSON.stringify(cachedData)) {
          setWidgetInstances(adjustedWidgets);
          setCachedDashboard(profile.id, adjustedWidgets);
          console.log('✅ Widget instances updated with fresh data');
        } else {
          console.log('📦 Using cached data, no update needed');
        }
        
      } catch (error: any) {
        console.error('❌ EXCEPTION in fetchConfig:', error);
        
        // If we have cached data, keep using it; otherwise fallback to defaults
        if (!cachedData) {
          console.log('🔄 Creating fallback default widgets...');
          const fallbackWidgets = createDefaultWidgetInstances();
          setWidgetInstances(fallbackWidgets);
          setCachedDashboard(profile.id, fallbackWidgets);
        } else {
          console.log('📦 Query failed but cached data available, keeping current state');
        }
      } finally {
        console.log('🏁 fetchConfig FINALLY block - setting isLoading to false');
        setIsLoading(false);
        console.log('✅ fetchConfig COMPLETED at:', new Date().toISOString());
      }
    };
    
    fetchConfig();
  }, [profile?.id, profile?.gym_id, authLoading]);

  // Save widget configuration to Supabase
  const saveConfig = async () => {
    if (!profile?.id) return;
    
    try {
      setIsLoading(true);
      console.log('Saving widget configuration:', widgetInstances);
      
      // Create a properly structured object for the upsert operation
      const dashboardConfig = {
        user_id: profile.id,
        config: widgetInstances,
        updated_at: new Date().toISOString()
      };
      
      const { error } = await supabase
        .from('dashboard_config')
        .upsert({
          user_id: dashboardConfig.user_id,
          config: dashboardConfig.config as unknown as any,
          updated_at: dashboardConfig.updated_at
        }, {
          onConflict: 'user_id'
        });
      
      if (error) {
        console.error('Error saving dashboard config:', error);
        toast({
          title: 'Error saving dashboard',
          description: 'Your changes could not be saved. Please try again.',
          variant: 'destructive'
        });
        return;
      }
      
      // Update cache after successful save
      setCachedDashboard(profile.id, widgetInstances);
      
      toast({
        title: 'Dashboard saved',
        description: 'Your dashboard layout has been saved successfully.'
      });
      
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving config:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle layout change for the grid
  const onLayoutChange = (layout: Layout[]) => {
    if (!layout || layout.length === 0) return;
    
    const updatedWidgets = widgetInstances.map(widget => {
      const layoutItem = layout.find(item => item.i === widget.instanceId);
      
      if (layoutItem) {
        return {
          ...widget,
          position: {
            x: layoutItem.x,
            y: layoutItem.y,
            w: layoutItem.w,
            h: layoutItem.h
          }
        };
      }
      
      return widget;
    });
    
    // Prevent overlaps when the layout changes
    const adjustedWidgets = preventOverlaps(updatedWidgets);
    setWidgetInstances(adjustedWidgets);
  };

  // Handle widget height changes with debouncing
  const handleWidgetHeightChange = useCallback((instanceId: string, height: number) => {
    setWidgetInstances(prev => {
      const updated = prev.map(widget => {
        if (widget.instanceId === instanceId && widget.position) {
          // Only update if the height has actually changed
          if (widget.position.h !== height) {
            return {
              ...widget,
              position: {
                ...widget.position,
                h: height
              }
            };
          }
        }
        return widget;
      });
      
      return updated;
    });
  }, []);

  // Add a new widget
  const addWidget = (widgetId: string) => {
    console.log(`Adding widget with ID: ${widgetId}`);
    
    // First normalize the widget ID
    const normalizedWidgetId = normalizeWidgetId(widgetId);
    console.log(`Normalized widget ID: ${normalizedWidgetId}`);
    
    // Get the default position for this widget
    const defaultPosition = defaultLayout.find(layout => layout.i === normalizedWidgetId);
    console.log('Default position:', defaultPosition);
    
    // Check if widget exists in availableWidgets
    const widgetExists = availableWidgets.some(w => normalizeWidgetId(w.id) === normalizedWidgetId);
    console.log(`Widget exists in availableWidgets: ${widgetExists}`);
    
    // All available widget IDs for debugging
    console.log('Available widget IDs:', availableWidgets.map(w => w.id));
    
    if (!widgetExists) {
      console.error(`Widget with ID ${normalizedWidgetId} not found in availableWidgets`);
      toast({
        title: 'Error adding widget',
        description: `Widget ${widgetId} could not be found`,
        variant: 'destructive'
      });
      return;
    }
    
    const newInstance: WidgetInstance = {
      instanceId: `${normalizedWidgetId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      widgetId: normalizedWidgetId,
      position: defaultPosition ? {
        x: defaultPosition.x,
        y: defaultPosition.y,
        w: defaultPosition.w,
        h: defaultPosition.h
      } : {
        x: (widgetInstances.length % 3) * 4,
        y: Math.floor(widgetInstances.length / 3) * 4,
        w: 4,
        h: 4
      }
    };
    
    // Add the widget and prevent any overlaps
    const updatedWidgets = [...widgetInstances, newInstance];
    const adjustedWidgets = preventOverlaps(updatedWidgets);
    console.log('New widget instance:', newInstance);
    console.log('Adjusted widgets after adding:', adjustedWidgets);
    setWidgetInstances(adjustedWidgets);
  };

  // Delete a widget
  const deleteWidget = (instanceId: string) => {
    const updatedWidgets = widgetInstances.filter(widget => widget.instanceId !== instanceId);
    const adjustedWidgets = preventOverlaps(updatedWidgets);
    setWidgetInstances(adjustedWidgets);
  };

  // Convert widgets to grid layout
  const getLayoutItems = () => {
    return widgetInstances.map(widget => ({
      i: widget.instanceId,
      x: widget.position?.x || 0,
      y: widget.position?.y || 0,
      w: widget.position?.w || 4,
      h: widget.position?.h || 4,
      static: !isEditing
    }));
  };

  // Render widgets with height measurement
  const renderWidgets = () => {
    return widgetInstances.map((instance) => {
      // Find the widget definition by ID - handle normalization
      const widget = availableWidgets.find(w => normalizeWidgetId(w.id) === instance.widgetId);
      
      if (!widget) {
        // Silently skip missing widgets instead of logging repeatedly
        return null;
      }
      
      // Render the component as ReactNode
      const WidgetComponent = widget.component;
      
      return (
        <div key={instance.instanceId}>
          <WidgetWrapper
            isEditing={isEditing}
            onDelete={() => deleteWidget(instance.instanceId)}
            onHeightChange={(height) => handleWidgetHeightChange(instance.instanceId, height)}
            rowHeight={rowHeight}
            marginY={marginY}
          >
            <Suspense fallback={
              <div className="p-4 h-full flex items-center justify-center">
                <div className="animate-pulse text-muted-foreground">Loading...</div>
              </div>
            }>
              <WidgetComponent />
            </Suspense>
          </WidgetWrapper>
        </div>
      );
    });
  };

  // Show loading spinner while auth is loading
  if (authLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex items-center gap-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span>Loading your dashboard...</span>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Show error if profile has issues
  if (profileError) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center space-y-4">
            <div className="text-red-500 text-lg font-semibold">Profile Error</div>
            <p className="text-muted-foreground">{profileError}</p>
            <Button onClick={() => window.location.reload()}>
              Refresh Page
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Show loading if we don't have the required profile data yet
  if (!profile?.id || !profile?.gym_id) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex items-center gap-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span>Setting up your profile...</span>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 mt-2">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {profile?.first_name || 'Admin'}</p>
        </div>
        
        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <Button
                variant="outline"
                onClick={() => setIsAddingWidget(true)}
              >
                <Plus className="h-4 w-4 mr-1" /> Add Widget
              </Button>
              
              <Button onClick={saveConfig} disabled={isLoading}>
                <Save className="h-4 w-4 mr-1" /> Save Layout
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => setIsEditing(true)}>
              <Pencil className="h-4 w-4 mr-1" /> Edit Dashboard
            </Button>
          )}
        </div>
      </div>
      
      {/* Trial Banner */}
      {!subscriptionLoading && subscriptionInfo.status === 'trialing' && subscriptionInfo.daysLeft !== undefined && (
        <TrialBanner daysLeft={subscriptionInfo.daysLeft} />
      )}
      
      {isLoading ? (
        <div className="flex justify-center items-center p-12">
          <div className="text-center">
            <p className="text-muted-foreground">Loading your dashboard...</p>
          </div>
        </div>
      ) : (
        <ResponsiveGridLayout
          className="layout"
          layouts={{ lg: getLayoutItems() }}
          breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
          cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
          rowHeight={rowHeight}
          margin={margin}
          containerPadding={[0, 0]}
          isDraggable={isEditing}
          isResizable={isEditing}
          onLayoutChange={onLayoutChange}
          useCSSTransforms={true}
          transformScale={1}
          preventCollision={false}
          compactType="vertical"
          resizeHandles={isEditing ? ['se'] : []}
        >
          {renderWidgets()}
        </ResponsiveGridLayout>
      )}
      
      <AddWidgetDialog
        open={isAddingWidget}
        onOpenChange={setIsAddingWidget}
        availableWidgets={availableWidgets}
        onAddWidget={addWidget}
      />
      
      {/* Tutorial Dialog */}
      <Dialog open={showTutorial} onOpenChange={setShowTutorial}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              Welcome to SparkMotion! 🎯
            </DialogTitle>
            <DialogDescription className="space-y-2">
              <div className="text-center py-2">
                I'm your AI assistant Sparky. Since you're new, I can walk you through how to use SparkMotion.
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={skipTutorial}
              className="w-full sm:w-auto"
            >
              Skip
            </Button>
            <Button 
              onClick={startTutorial}
              className="w-full sm:w-auto"
            >
              Start Tutorial
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Dashboard;
