'use client';

import * as React from 'react';

type DashboardContextType = {
  showServices: boolean;
  setShowServices: (val: boolean) => void;
  showIncidents: boolean;
  setShowIncidents: (val: boolean) => void;
  showBanner: boolean;
  setShowBanner: (val: boolean) => void;
  showComponents: boolean;
  setShowComponents: (val: boolean) => void;
  showMetrics: boolean;
  setShowMetrics: (val: boolean) => void;
  toggleBanner: () => void;
  toggleComponents: () => void;
  toggleIncidents: () => void;
  toggleMetrics: () => void;
};

export const DashboardContext = React.createContext<DashboardContextType | null>(null);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [showServices, setShowServices] = React.useState(true);
  const [showIncidents, setShowIncidents] = React.useState(true);
  const [showBanner, setShowBanner] = React.useState(true);
  const [showComponents, setShowComponents] = React.useState(true);
  const [showMetrics, setShowMetrics] = React.useState(true);

  // Load from local storage on mount
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem('uptiq_dashboard_prefs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.showServices === 'boolean') setShowServices(parsed.showServices);
        if (typeof parsed.showIncidents === 'boolean') setShowIncidents(parsed.showIncidents);
        if (typeof parsed.showBanner === 'boolean') setShowBanner(parsed.showBanner);
        if (typeof parsed.showComponents === 'boolean') setShowComponents(parsed.showComponents);
        if (typeof parsed.showMetrics === 'boolean') setShowMetrics(parsed.showMetrics);
      }
    } catch (e) {}
  }, []);

  // Save to local storage on change
  React.useEffect(() => {
    localStorage.setItem('uptiq_dashboard_prefs', JSON.stringify({ 
      showServices, 
      showIncidents, 
      showBanner,
      showComponents,
      showMetrics
    }));
  }, [showServices, showIncidents, showBanner, showComponents, showMetrics]);

  const toggleBanner = React.useCallback(() => setShowBanner(prev => !prev), []);
  const toggleComponents = React.useCallback(() => setShowComponents(prev => !prev), []);
  const toggleIncidents = React.useCallback(() => setShowIncidents(prev => !prev), []);
  const toggleMetrics = React.useCallback(() => setShowMetrics(prev => !prev), []);

  return (
    <DashboardContext.Provider value={{ 
      showServices, setShowServices, 
      showIncidents, setShowIncidents,
      showBanner, setShowBanner,
      showComponents, setShowComponents,
      showMetrics, setShowMetrics,
      toggleBanner, toggleComponents, toggleIncidents, toggleMetrics
    }}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = React.useContext(DashboardContext);
  if (!context) throw new Error('useDashboard must be used within DashboardProvider');
  return context;
}

// Section Wrappers
export function ServicesSection({ children }: { children: React.ReactNode }) {
  const { showServices } = useDashboard();
  if (!showServices) return null;
  return <>{children}</>;
}

export function IncidentsSection({ children }: { children: React.ReactNode }) {
  const { showIncidents } = useDashboard();
  if (!showIncidents) return null;
  return <>{children}</>;
}

export function MetricsSection({ children }: { children: React.ReactNode }) {
  const { showMetrics } = useDashboard();
  if (!showMetrics) return null;
  return <>{children}</>;
}

export function BannerSection({ children }: { children: React.ReactNode }) {
  const { showBanner } = useDashboard();
  if (!showBanner) return null;
  return <>{children}</>;
}
