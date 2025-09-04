"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from "sonner";
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import StockGrid from '@/components/StockGrid';
import StockChart from '@/components/StockChart';
import StockDetailPanel from '@/components/StockDetailPanel';
import ProPromoCard from '@/components/ProPromoCard';

interface DashboardState {
  selectedSymbol: string | null;
  activeNavItem: string;
  sidebarCollapsed: boolean;
  isDetailPanelOpen: boolean;
  isMobile: boolean;
}

export default function DashboardPage() {
  const [state, setState] = useState<DashboardState>({
    selectedSymbol: null,
    activeNavItem: 'dashboard',
    sidebarCollapsed: false,
    isDetailPanelOpen: false,
    isMobile: false,
  });

  // Handle responsive behavior
  useEffect(() => {
    const checkScreenSize = () => {
      const width = window.innerWidth;
      setState(prev => ({
        ...prev,
        isMobile: width < 768,
        sidebarCollapsed: width < 1024 && width >= 768
      }));
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Stable callback references to prevent infinite loops
  const stableCallbacks = useRef({
    handleSymbolSelect: (symbol: string) => {
      setState(prev => ({
        ...prev,
        selectedSymbol: symbol,
        isDetailPanelOpen: true
      }));
      toast.success(`Opened ${symbol} details`);
    },
    handleChartFocus: (symbol: string) => {
      setState(prev => ({
        ...prev,
        selectedSymbol: symbol
      }));
      toast.success(`Focused chart on ${symbol}`);
    },
    handleNavSelect: (itemId: string) => {
      setState(prev => ({
        ...prev,
        activeNavItem: itemId
      }));
    },
    handleDetailPanelClose: () => {
      setState(prev => ({
        ...prev,
        isDetailPanelOpen: false
      }));
    }
  });

  // Handle symbol selection from various components
  const handleSymbolSelect = useCallback((symbol: string) => {
    stableCallbacks.current.handleSymbolSelect(symbol);
  }, []);

  // Handle chart focus
  const handleChartFocus = useCallback((symbol: string) => {
    stableCallbacks.current.handleChartFocus(symbol);
  }, []);

  // Handle navigation selection
  const handleNavSelect = useCallback((itemId: string) => {
    stableCallbacks.current.handleNavSelect(itemId);
  }, []);

  // Handle detail panel close
  const handleDetailPanelClose = useCallback(() => {
    stableCallbacks.current.handleDetailPanelClose();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header - spans full width */}
      <Header className="sticky top-0 z-50" />
      
      <div className="flex">
        {/* Sidebar */}
        <Sidebar
          className={`${state.isMobile ? 'fixed' : 'sticky'} top-16 h-[calc(100vh-4rem)] z-40`}
          activeNavItem={state.activeNavItem}
          onNavSelect={handleNavSelect}
          onTickerSelect={(ticker) => handleSymbolSelect(ticker.symbol)}
        />

        {/* Main Content Area */}
        <div className="flex-1 min-w-0">
          {/* Main Content Grid */}
          <div className="container mx-auto p-4">
            <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
              {/* Primary Content Area - Left Column */}
              <div className="xl:col-span-3 space-y-6">
                {/* Stock Chart */}
                <div className="w-full">
                  <StockChart
                    symbol={state.selectedSymbol || 'AAPL'}
                    onDataPointClick={(data) => {
                      toast.info(`Price: $${data.close.toFixed(2)} at ${new Date(data.time).toLocaleString()}`);
                    }}
                  />
                </div>

                {/* Stock Grid */}
                <div className="w-full">
                  <StockGrid
                    onChartFocus={handleChartFocus}
                    onOpenDetail={handleSymbolSelect}
                    virtualized={true}
                  />
                </div>
              </div>

              {/* Secondary Content Area - Right Column */}
              <div className="xl:col-span-1 space-y-6">
                {/* Pro Promotion Card */}
                <ProPromoCard />

                {/* Additional Widgets */}
                <div className="space-y-4">
                  {/* Market News Widget */}
                  <div className="p-4 bg-card border border-border rounded-lg">
                    <h3 className="font-semibold mb-3">Market News</h3>
                    <div className="space-y-2 text-sm">
                      <div className="border-b border-border pb-2">
                        <p className="font-medium">Markets Rally on Fed Decision</p>
                        <p className="text-muted-foreground text-xs">2 hours ago</p>
                      </div>
                      <div className="border-b border-border pb-2">
                        <p className="font-medium">Tech Stocks Lead Gains</p>
                        <p className="text-muted-foreground text-xs">4 hours ago</p>
                      </div>
                      <div>
                        <p className="font-medium">Earnings Season Preview</p>
                        <p className="text-muted-foreground text-xs">6 hours ago</p>
                      </div>
                    </div>
                  </div>

                  {/* Market Calendar Widget */}
                  <div className="p-4 bg-card border border-border rounded-lg">
                    <h3 className="font-semibold mb-3">Market Calendar</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>AAPL Earnings</span>
                        <span className="text-muted-foreground">Oct 26</span>
                      </div>
                      <div className="flex justify-between">
                        <span>GOOGL Earnings</span>
                        <span className="text-muted-foreground">Oct 27</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Fed Meeting</span>
                        <span className="text-muted-foreground">Nov 1</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stock Detail Panel - Slide-over */}
      <StockDetailPanel
        isOpen={state.isDetailPanelOpen}
        onClose={handleDetailPanelClose}
        symbol={state.selectedSymbol || undefined}
        onOpenSymbol={handleSymbolSelect}
      />
    </div>
  );
}