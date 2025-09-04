"use client";

import { useState, useEffect, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Search, Menu, PanelLeft } from 'lucide-react';
import { toast } from "sonner";

interface MarketIndex {
  symbol: string;
  value: number;
  change: number;
  changePercent: number;
  sparklineData: number[];
}

interface SearchSuggestion {
  symbol: string;
  name: string;
  type: 'stock' | 'command';
}

interface HeaderProps {
  className?: string;
}

const mockIndices: MarketIndex[] = [
  { symbol: 'SPX', value: 4785.32, change: 12.45, changePercent: 0.26, sparklineData: [4770, 4775, 4780, 4785, 4790, 4785] },
  { symbol: 'NDX', value: 16842.11, change: -24.67, changePercent: -0.15, sparklineData: [16860, 16850, 16845, 16840, 16838, 16842] },
  { symbol: 'DJI', value: 37689.54, change: 156.78, changePercent: 0.42, sparklineData: [37650, 37670, 37680, 37690, 37695, 37690] }
];

const mockSuggestions: SearchSuggestion[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', type: 'stock' },
  { symbol: 'MSFT', name: 'Microsoft Corporation', type: 'stock' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', type: 'stock' },
  { symbol: 'TSLA', name: 'Tesla, Inc.', type: 'stock' },
  { symbol: '/watchlist', name: 'Open Watchlist', type: 'command' },
  { symbol: '/portfolio', name: 'View Portfolio', type: 'command' },
];

export default function Header({ className }: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSuggestions, setSearchSuggestions] = useState<SearchSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const [marketIndices, setMarketIndices] = useState<MarketIndex[]>(mockIndices);
  const [isOnline, setIsOnline] = useState(true);
  const [notificationCount, setNotificationCount] = useState(3);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        const searchInput = document.getElementById('header-search');
        if (searchInput) {
          searchInput.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Mock market data updates
  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.1) { // 90% success rate
        setMarketIndices(prev => prev.map(index => ({
          ...index,
          value: index.value + (Math.random() - 0.5) * 10,
          change: index.change + (Math.random() - 0.5) * 2,
          changePercent: index.changePercent + (Math.random() - 0.5) * 0.1,
          sparklineData: [...index.sparklineData.slice(1), index.value + (Math.random() - 0.5) * 5]
        })));
        setIsOnline(true);
      } else {
        setIsOnline(false);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Search functionality
  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
    
    if (value.trim()) {
      const filtered = mockSuggestions.filter(
        item => 
          item.symbol.toLowerCase().includes(value.toLowerCase()) ||
          item.name.toLowerCase().includes(value.toLowerCase())
      );
      setSearchSuggestions(filtered);
      setShowSuggestions(true);
      setSelectedSuggestionIndex(-1);
    } else {
      setShowSuggestions(false);
      setSearchSuggestions([]);
    }
  }, []);

  const handleSearchKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!showSuggestions || searchSuggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedSuggestionIndex(prev => 
          prev < searchSuggestions.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedSuggestionIndex(prev => 
          prev > 0 ? prev - 1 : searchSuggestions.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedSuggestionIndex >= 0) {
          handleSuggestionSelect(searchSuggestions[selectedSuggestionIndex]);
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setSelectedSuggestionIndex(-1);
        break;
    }
  }, [showSuggestions, searchSuggestions, selectedSuggestionIndex]);

  const handleSuggestionSelect = useCallback((suggestion: SearchSuggestion) => {
    setSearchQuery('');
    setShowSuggestions(false);
    setSelectedSuggestionIndex(-1);
    setIsMobileSearchOpen(false);

    // Emit custom event for page to handle
    window.dispatchEvent(new CustomEvent('openSymbol', { 
      detail: { symbol: suggestion.symbol, type: suggestion.type } 
    }));

    toast.success(`Opening ${suggestion.symbol}`);
  }, []);

  const MiniSparkline = ({ data }: { data: number[] }) => {
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min;
    
    return (
      <svg width="32" height="16" className="opacity-60">
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          points={data
            .map((value, index) => {
              const x = (index / (data.length - 1)) * 32;
              const y = 16 - ((value - min) / range) * 16;
              return `${x},${y}`;
            })
            .join(' ')}
        />
      </svg>
    );
  };

  const SearchInput = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={isMobile ? "mobile-header-search" : "header-search"}
          placeholder="Search symbols, companies... (Press / to focus)"
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          onKeyDown={handleSearchKeyDown}
          onFocus={() => searchQuery && setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          className="pl-10 pr-4 h-9 bg-surface-1 border-border focus:ring-primary focus:border-primary"
          autoComplete="off"
        />
      </div>
      
      {showSuggestions && searchSuggestions.length > 0 && (
        <div className="absolute top-full mt-1 w-full bg-popover border border-border rounded-lg shadow-lg z-50 overflow-hidden">
          {searchSuggestions.map((suggestion, index) => (
            <button
              key={suggestion.symbol}
              className={`w-full px-3 py-2 text-left hover:bg-accent hover:text-accent-foreground transition-colors ${
                index === selectedSuggestionIndex ? 'bg-accent text-accent-foreground' : ''
              }`}
              onClick={() => handleSuggestionSelect(suggestion)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">{suggestion.symbol}</div>
                  <div className="text-sm text-muted-foreground">{suggestion.name}</div>
                </div>
                <Badge variant={suggestion.type === 'command' ? 'secondary' : 'outline'} className="text-xs">
                  {suggestion.type}
                </Badge>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <header className={`sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 ${className}`}>
      <div className="container flex h-16 items-center justify-between px-4">
        {/* Left: Mobile menu + Logo */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden h-8 w-8"
            aria-label="Toggle sidebar"
          >
            <PanelLeft className="h-4 w-4" />
          </Button>
          
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="font-heading font-bold text-primary-foreground text-sm">T</span>
            </div>
            <span className="font-heading font-semibold text-lg">TradingApp</span>
          </div>
        </div>

        {/* Center: Search (Desktop) */}
        <div className="hidden md:flex flex-1 max-w-md mx-8">
          <SearchInput />
        </div>

        {/* Right: Market summary + Search (Mobile) + Notifications + Profile */}
        <div className="flex items-center gap-3">
          {/* Market Summary */}
          <div className="hidden lg:flex items-center gap-1 px-3 py-1.5 bg-surface-1 border border-border rounded-full">
            {marketIndices.map((index, i) => (
              <div key={index.symbol} className="flex items-center gap-1.5 text-sm">
                {i > 0 && <div className="w-px h-4 bg-border" />}
                <div className="flex items-center gap-1">
                  <span className="font-medium">{index.symbol}</span>
                  <span className="text-xs text-muted-foreground">
                    {index.value.toFixed(0)}
                  </span>
                  <span className={`text-xs ${index.change >= 0 ? 'text-success' : 'text-danger'}`}>
                    {index.change >= 0 ? '+' : ''}{index.changePercent.toFixed(2)}%
                  </span>
                  <MiniSparkline data={index.sparklineData} />
                </div>
              </div>
            ))}
          </div>

          {/* Online/Offline Status */}
          {!isOnline && (
            <Badge variant="secondary" className="text-xs">
              Offline
            </Badge>
          )}

          {/* Mobile Search */}
          <Sheet open={isMobileSearchOpen} onOpenChange={setIsMobileSearchOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden h-8 w-8"
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="top" className="h-auto">
              <div className="pt-4">
                <SearchInput isMobile />
              </div>
            </SheetContent>
          </Sheet>

          {/* Notifications */}
          <Button
            variant="ghost"
            size="icon"
            className="relative h-8 w-8"
            aria-label={`Notifications ${notificationCount > 0 ? `(${notificationCount} unread)` : ''}`}
          >
            <Menu className="h-4 w-4" />
            {notificationCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 text-xs bg-accent text-accent-foreground">
                {notificationCount}
              </Badge>
            )}
          </Button>

          {/* Profile Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <Avatar className="h-8 w-8">
                  <AvatarImage src="/avatars/01.png" alt="Profile" />
                  <AvatarFallback className="bg-surface-1">JD</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuItem>
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <span>Sign out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}