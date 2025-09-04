"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { toast } from 'sonner';
import { 
  ListPlus, 
  Menu, 
  TriangleAlert, 
  CirclePlus, 
  File, 
  SearchX,
  ListX,
  ListCheck,
  ListFilter
} from 'lucide-react';

interface Ticker {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
}

interface Alert {
  id: string;
  symbol: string;
  type: 'above' | 'below';
  price: number;
  triggered: boolean;
}

interface Watchlist {
  id: string;
  name: string;
  tickers: Ticker[];
  alerts: Alert[];
  createdAt: number;
}

interface WatchlistManagerProps {
  className?: string;
  onWatchlistChange?: (watchlists: Watchlist[]) => void;
  onOpenTicker?: (symbol: string) => void;
  onWatchlistExport?: (watchlist: Watchlist, format: 'csv' | 'link') => void;
  isMobile?: boolean;
}

// Mock stock data for demonstration
const generateMockTicker = (symbol: string): Ticker => {
  const basePrice = Math.random() * 200 + 50;
  const change = (Math.random() - 0.5) * 20;
  return {
    symbol: symbol.toUpperCase(),
    price: basePrice,
    change,
    changePercent: (change / basePrice) * 100
  };
};

const validateSymbol = (symbol: string): boolean => {
  return /^[A-Z]{1,5}$/.test(symbol.toUpperCase());
};

const mockFetchSymbol = async (symbol: string): Promise<boolean> => {
  // Simulate network validation
  await new Promise(resolve => setTimeout(resolve, 500));
  return validateSymbol(symbol);
};

export default function WatchlistManager({
  className = "",
  onWatchlistChange,
  onOpenTicker,
  onWatchlistExport,
  isMobile = false
}: WatchlistManagerProps) {
  const [watchlists, setWatchlists] = useState<Watchlist[]>([]);
  const [activeWatchlistId, setActiveWatchlistId] = useState<string>("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  const [isAddTickerDialogOpen, setIsAddTickerDialogOpen] = useState(false);
  const [isAlertDialogOpen, setIsAlertDialogOpen] = useState(false);
  const [newWatchlistName, setNewWatchlistName] = useState("");
  const [newTickerSymbol, setNewTickerSymbol] = useState("");
  const [selectedTickerForAlert, setSelectedTickerForAlert] = useState<Ticker | null>(null);
  const [alertPrice, setAlertPrice] = useState("");
  const [alertType, setAlertType] = useState<'above' | 'below'>('above');
  const [isValidatingSymbol, setIsValidatingSymbol] = useState(false);
  const [draggedTicker, setDraggedTicker] = useState<Ticker | null>(null);
  const [importText, setImportText] = useState("");
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('watchlists');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setWatchlists(parsed);
        if (parsed.length > 0) {
          setActiveWatchlistId(parsed[0].id);
        }
      } catch (error) {
        console.error('Failed to parse stored watchlists:', error);
        createDefaultWatchlist();
      }
    } else {
      createDefaultWatchlist();
    }
  }, []);

  // Save to localStorage when watchlists change
  useEffect(() => {
    if (watchlists.length > 0) {
      localStorage.setItem('watchlists', JSON.stringify(watchlists));
      onWatchlistChange?.(watchlists);
    }
  }, [watchlists, onWatchlistChange]);

  // Check alerts periodically
  useEffect(() => {
    const interval = setInterval(() => {
      checkAlerts();
    }, 5000);
    return () => clearInterval(interval);
  }, [watchlists]);

  const createDefaultWatchlist = useCallback(() => {
    const defaultList: Watchlist = {
      id: 'default',
      name: 'My Watchlist',
      tickers: [
        generateMockTicker('AAPL'),
        generateMockTicker('GOOGL'),
        generateMockTicker('MSFT')
      ],
      alerts: [],
      createdAt: Date.now()
    };
    setWatchlists([defaultList]);
    setActiveWatchlistId(defaultList.id);
  }, []);

  const activeWatchlist = useMemo(() => 
    watchlists.find(w => w.id === activeWatchlistId), 
    [watchlists, activeWatchlistId]
  );

  const createWatchlist = useCallback(() => {
    if (!newWatchlistName.trim()) return;
    
    const newList: Watchlist = {
      id: Date.now().toString(),
      name: newWatchlistName.trim(),
      tickers: [],
      alerts: [],
      createdAt: Date.now()
    };
    
    setWatchlists(prev => [...prev, newList]);
    setActiveWatchlistId(newList.id);
    setNewWatchlistName("");
    setIsCreateDialogOpen(false);
    toast.success(`Watchlist "${newList.name}" created`);
  }, [newWatchlistName]);

  const renameWatchlist = useCallback(() => {
    if (!newWatchlistName.trim() || !activeWatchlist) return;
    
    setWatchlists(prev => prev.map(w => 
      w.id === activeWatchlistId 
        ? { ...w, name: newWatchlistName.trim() }
        : w
    ));
    setNewWatchlistName("");
    setIsRenameDialogOpen(false);
    toast.success('Watchlist renamed');
  }, [activeWatchlistId, activeWatchlist, newWatchlistName]);

  const duplicateWatchlist = useCallback(() => {
    if (!activeWatchlist) return;
    
    const duplicated: Watchlist = {
      ...activeWatchlist,
      id: Date.now().toString(),
      name: `${activeWatchlist.name} (Copy)`,
      createdAt: Date.now()
    };
    
    setWatchlists(prev => [...prev, duplicated]);
    setActiveWatchlistId(duplicated.id);
    toast.success('Watchlist duplicated');
  }, [activeWatchlist]);

  const deleteWatchlist = useCallback(() => {
    if (!activeWatchlist || watchlists.length <= 1) return;
    
    const remaining = watchlists.filter(w => w.id !== activeWatchlistId);
    setWatchlists(remaining);
    setActiveWatchlistId(remaining[0]?.id || "");
    toast.success('Watchlist deleted');
  }, [activeWatchlist, activeWatchlistId, watchlists]);

  const addTicker = useCallback(async () => {
    if (!newTickerSymbol.trim() || !activeWatchlist) return;
    
    const symbol = newTickerSymbol.trim().toUpperCase();
    
    // Check if already exists
    if (activeWatchlist.tickers.some(t => t.symbol === symbol)) {
      toast.error('Ticker already in watchlist');
      return;
    }
    
    setIsValidatingSymbol(true);
    
    try {
      const isValid = await mockFetchSymbol(symbol);
      if (!isValid) {
        toast.error('Invalid ticker symbol');
        return;
      }
      
      const newTicker = generateMockTicker(symbol);
      setWatchlists(prev => prev.map(w => 
        w.id === activeWatchlistId 
          ? { ...w, tickers: [...w.tickers, newTicker] }
          : w
      ));
      
      setNewTickerSymbol("");
      setIsAddTickerDialogOpen(false);
      toast.success(`${symbol} added to watchlist`);
    } catch (error) {
      toast.error('Failed to validate symbol');
    } finally {
      setIsValidatingSymbol(false);
    }
  }, [newTickerSymbol, activeWatchlist, activeWatchlistId]);

  const removeTicker = useCallback((symbol: string) => {
    if (!activeWatchlist) return;
    
    setWatchlists(prev => prev.map(w => 
      w.id === activeWatchlistId 
        ? { 
            ...w, 
            tickers: w.tickers.filter(t => t.symbol !== symbol),
            alerts: w.alerts.filter(a => a.symbol !== symbol)
          }
        : w
    ));
    
    toast.success(`${symbol} removed from watchlist`);
  }, [activeWatchlist, activeWatchlistId]);

  const moveTickerToWatchlist = useCallback((symbol: string, targetWatchlistId: string) => {
    const ticker = activeWatchlist?.tickers.find(t => t.symbol === symbol);
    if (!ticker) return;
    
    setWatchlists(prev => prev.map(w => {
      if (w.id === activeWatchlistId) {
        return {
          ...w,
          tickers: w.tickers.filter(t => t.symbol !== symbol),
          alerts: w.alerts.filter(a => a.symbol !== symbol)
        };
      } else if (w.id === targetWatchlistId) {
        return {
          ...w,
          tickers: [...w.tickers, ticker]
        };
      }
      return w;
    }));
    
    const targetList = watchlists.find(w => w.id === targetWatchlistId);
    toast.success(`${symbol} moved to ${targetList?.name}`);
  }, [activeWatchlist, activeWatchlistId, watchlists]);

  const createAlert = useCallback(() => {
    if (!selectedTickerForAlert || !alertPrice || !activeWatchlist) return;
    
    const price = parseFloat(alertPrice);
    if (isNaN(price) || price <= 0) {
      toast.error('Invalid price');
      return;
    }
    
    const newAlert: Alert = {
      id: Date.now().toString(),
      symbol: selectedTickerForAlert.symbol,
      type: alertType,
      price,
      triggered: false
    };
    
    setWatchlists(prev => prev.map(w => 
      w.id === activeWatchlistId 
        ? { ...w, alerts: [...w.alerts, newAlert] }
        : w
    ));
    
    setSelectedTickerForAlert(null);
    setAlertPrice("");
    setIsAlertDialogOpen(false);
    toast.success(`Alert created for ${selectedTickerForAlert.symbol}`);
  }, [selectedTickerForAlert, alertPrice, alertType, activeWatchlist, activeWatchlistId]);

  const checkAlerts = useCallback(() => {
    setWatchlists(prev => prev.map(watchlist => ({
      ...watchlist,
      alerts: watchlist.alerts.map(alert => {
        if (alert.triggered) return alert;
        
        const ticker = watchlist.tickers.find(t => t.symbol === alert.symbol);
        if (!ticker) return alert;
        
        const shouldTrigger = alert.type === 'above' 
          ? ticker.price >= alert.price
          : ticker.price <= alert.price;
          
        if (shouldTrigger) {
          toast.success(
            `Alert: ${alert.symbol} is ${alert.type} $${alert.price.toFixed(2)}`,
            { description: `Current price: $${ticker.price.toFixed(2)}` }
          );
          return { ...alert, triggered: true };
        }
        
        return alert;
      })
    })));
  }, []);

  const reorderTickers = useCallback((startIndex: number, endIndex: number) => {
    if (!activeWatchlist) return;
    
    const newTickers = [...activeWatchlist.tickers];
    const [removed] = newTickers.splice(startIndex, 1);
    newTickers.splice(endIndex, 0, removed);
    
    setWatchlists(prev => prev.map(w => 
      w.id === activeWatchlistId 
        ? { ...w, tickers: newTickers }
        : w
    ));
  }, [activeWatchlist, activeWatchlistId]);

  const exportWatchlist = useCallback((format: 'csv' | 'link') => {
    if (!activeWatchlist) return;
    
    if (format === 'csv') {
      const csv = [
        'Symbol,Price,Change,Change%',
        ...activeWatchlist.tickers.map(t => 
          `${t.symbol},${t.price.toFixed(2)},${t.change.toFixed(2)},${t.changePercent.toFixed(2)}%`
        )
      ].join('\n');
      
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeWatchlist.name}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast.success('Watchlist exported as CSV');
    } else {
      const mockLink = `https://app.example.com/watchlist/${activeWatchlist.id}`;
      navigator.clipboard.writeText(mockLink);
      toast.success('Shareable link copied to clipboard');
    }
    
    onWatchlistExport?.(activeWatchlist, format);
  }, [activeWatchlist, onWatchlistExport]);

  const importWatchlist = useCallback(() => {
    if (!importText.trim()) return;
    
    try {
      const lines = importText.trim().split('\n');
      const symbols = lines
        .slice(1) // Skip header
        .map(line => line.split(',')[0])
        .filter(symbol => validateSymbol(symbol))
        .map(symbol => generateMockTicker(symbol));
      
      if (symbols.length === 0) {
        toast.error('No valid symbols found');
        return;
      }
      
      const newList: Watchlist = {
        id: Date.now().toString(),
        name: 'Imported Watchlist',
        tickers: symbols,
        alerts: [],
        createdAt: Date.now()
      };
      
      setWatchlists(prev => [...prev, newList]);
      setActiveWatchlistId(newList.id);
      setImportText("");
      setIsImportDialogOpen(false);
      toast.success(`Imported ${symbols.length} symbols`);
    } catch (error) {
      toast.error('Failed to import watchlist');
    }
  }, [importText]);

  const handleDragStart = useCallback((ticker: Ticker) => {
    setDraggedTicker(ticker);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, targetTicker: Ticker) => {
    e.preventDefault();
    if (!draggedTicker || !activeWatchlist) return;
    
    const startIndex = activeWatchlist.tickers.findIndex(t => t.symbol === draggedTicker.symbol);
    const endIndex = activeWatchlist.tickers.findIndex(t => t.symbol === targetTicker.symbol);
    
    if (startIndex !== -1 && endIndex !== -1 && startIndex !== endIndex) {
      reorderTickers(startIndex, endIndex);
    }
    
    setDraggedTicker(null);
  }, [draggedTicker, activeWatchlist, reorderTickers]);

  const renderTickerRow = useCallback((ticker: Ticker) => {
    const isPositive = ticker.change >= 0;
    const activeAlerts = activeWatchlist?.alerts.filter(a => a.symbol === ticker.symbol && !a.triggered) || [];
    
    return (
      <div
        key={ticker.symbol}
        className="flex items-center justify-between p-3 rounded-lg border border-border bg-card/50 hover:bg-card transition-colors group cursor-move"
        draggable
        onDragStart={() => handleDragStart(ticker)}
        onDragOver={handleDragOver}
        onDrop={(e) => handleDrop(e, ticker)}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onOpenTicker?.(ticker.symbol)}
              className="font-medium text-foreground hover:text-primary transition-colors"
            >
              {ticker.symbol}
            </button>
            {activeAlerts.length > 0 && (
              <Badge variant="outline" className="text-xs">
                {activeAlerts.length} alert{activeAlerts.length > 1 ? 's' : ''}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-4 mt-1">
            <span className="text-sm font-medium">
              ${ticker.price.toFixed(2)}
            </span>
            <span className={`text-xs flex items-center gap-1 ${
              isPositive ? 'text-success' : 'text-destructive'
            }`}>
              {isPositive ? '+' : ''}{ticker.change.toFixed(2)} 
              ({isPositive ? '+' : ''}{ticker.changePercent.toFixed(2)}%)
            </span>
          </div>
        </div>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
              <Menu className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => {
                setSelectedTickerForAlert(ticker);
                setIsAlertDialogOpen(true);
              }}
            >
              <TriangleAlert className="h-4 w-4 mr-2" />
              Create Alert
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {watchlists.filter(w => w.id !== activeWatchlistId).map(watchlist => (
              <DropdownMenuItem
                key={watchlist.id}
                onClick={() => moveTickerToWatchlist(ticker.symbol, watchlist.id)}
              >
                Move to {watchlist.name}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => removeTicker(ticker.symbol)}
              className="text-destructive focus:text-destructive"
            >
              <ListX className="h-4 w-4 mr-2" />
              Remove
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }, [activeWatchlist, activeWatchlistId, watchlists, onOpenTicker, handleDragStart, handleDragOver, handleDrop, moveTickerToWatchlist, removeTicker]);

  const renderWatchlistContent = useCallback(() => {
    if (!activeWatchlist) {
      return (
        <div className="text-center py-8">
          <div className="text-muted-foreground mb-4">No watchlist selected</div>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <ListPlus className="h-4 w-4 mr-2" />
            Create Watchlist
          </Button>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-heading text-lg font-semibold">{activeWatchlist.name}</h3>
            <Badge variant="secondary">{activeWatchlist.tickers.length}</Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddTickerDialogOpen(true)}
            >
              <CirclePlus className="h-4 w-4 mr-2" />
              Add
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <Menu className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() => {
                    setNewWatchlistName(activeWatchlist.name);
                    setIsRenameDialogOpen(true);
                  }}
                >
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem onClick={duplicateWatchlist}>
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => exportWatchlist('csv')}>
                  <File className="h-4 w-4 mr-2" />
                  Export CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => exportWatchlist('link')}>
                  Share Link
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {watchlists.length > 1 && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <DropdownMenuItem
                        onSelect={(e) => e.preventDefault()}
                        className="text-destructive focus:text-destructive"
                      >
                        Delete
                      </DropdownMenuItem>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Watchlist</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete "{activeWatchlist.name}"? This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={deleteWatchlist} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {activeWatchlist.tickers.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <div className="mb-4">No tickers in this watchlist</div>
            <Button
              variant="outline"
              onClick={() => setIsAddTickerDialogOpen(true)}
            >
              <CirclePlus className="h-4 w-4 mr-2" />
              Add Your First Ticker
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {activeWatchlist.tickers.map(renderTickerRow)}
          </div>
        )}
      </div>
    );
  }, [activeWatchlist, watchlists.length, duplicateWatchlist, exportWatchlist, deleteWatchlist, renderTickerRow]);

  if (isMobile) {
    return (
      <Card className={`bg-card border-border ${className}`}>
        <Accordion type="single" collapsible>
          <AccordionItem value="watchlist" className="border-none">
            <AccordionTrigger className="px-6 py-4 hover:no-underline">
              <div className="flex items-center gap-2">
                <ListFilter className="h-5 w-5" />
                <span className="font-heading font-semibold">Watchlists</span>
                {watchlists.length > 0 && (
                  <Badge variant="secondary">{watchlists.length}</Badge>
                )}
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-6">
              {watchlists.length > 1 && (
                <Tabs value={activeWatchlistId} onValueChange={setActiveWatchlistId} className="mb-4">
                  <TabsList className="grid w-full grid-cols-2 lg:grid-cols-3">
                    {watchlists.slice(0, 3).map(watchlist => (
                      <TabsTrigger
                        key={watchlist.id}
                        value={watchlist.id}
                        className="text-xs"
                      >
                        {watchlist.name}
                        <Badge variant="secondary" className="ml-2 text-xs">
                          {watchlist.tickers.length}
                        </Badge>
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              )}
              {renderWatchlistContent()}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        {/* Dialogs and other components remain the same */}
      </Card>
    );
  }

  return (
    <Card className={`bg-card border-border ${className}`}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="font-heading text-xl font-bold flex items-center gap-2">
            <ListFilter className="h-5 w-5" />
            Watchlists
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCreateDialogOpen(true)}
            >
              <ListPlus className="h-4 w-4 mr-2" />
              New
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsImportDialogOpen(true)}
            >
              <File className="h-4 w-4 mr-2" />
              Import
            </Button>
          </div>
        </div>
        
        {watchlists.length > 1 && (
          <Tabs value={activeWatchlistId} onValueChange={setActiveWatchlistId}>
            <TabsList className="grid w-full grid-cols-2 lg:grid-cols-3">
              {watchlists.slice(0, 3).map(watchlist => (
                <TabsTrigger
                  key={watchlist.id}
                  value={watchlist.id}
                  className="flex items-center gap-2"
                >
                  {watchlist.name}
                  <Badge variant="secondary" className="text-xs">
                    {watchlist.tickers.length}
                  </Badge>
                </TabsTrigger>
              ))}
              {watchlists.length > 3 && (
                <TabsTrigger value="more" disabled className="text-muted-foreground">
                  +{watchlists.length - 3} more
                </TabsTrigger>
              )}
            </TabsList>
          </Tabs>
        )}
      </CardHeader>

      <CardContent>
        {renderWatchlistContent()}
      </CardContent>

      {/* Create Watchlist Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Watchlist</DialogTitle>
            <DialogDescription>
              Give your watchlist a name to get started.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Watchlist name"
            value={newWatchlistName}
            onChange={(e) => setNewWatchlistName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && createWatchlist()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createWatchlist} disabled={!newWatchlistName.trim()}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Watchlist Dialog */}
      <Dialog open={isRenameDialogOpen} onOpenChange={setIsRenameDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Watchlist</DialogTitle>
            <DialogDescription>
              Enter a new name for your watchlist.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Watchlist name"
            value={newWatchlistName}
            onChange={(e) => setNewWatchlistName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && renameWatchlist()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRenameDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={renameWatchlist} disabled={!newWatchlistName.trim()}>
              Rename
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Ticker Dialog */}
      <Dialog open={isAddTickerDialogOpen} onOpenChange={setIsAddTickerDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Ticker</DialogTitle>
            <DialogDescription>
              Enter a stock symbol to add to your watchlist.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Enter symbol (e.g., AAPL)"
            value={newTickerSymbol}
            onChange={(e) => setNewTickerSymbol(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && addTicker()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddTickerDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={addTicker} disabled={!newTickerSymbol.trim() || isValidatingSymbol}>
              {isValidatingSymbol ? 'Validating...' : 'Add'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Alert Dialog */}
      <Dialog open={isAlertDialogOpen} onOpenChange={setIsAlertDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Price Alert</DialogTitle>
            <DialogDescription>
              Set up an alert for {selectedTickerForAlert?.symbol}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Select value={alertType} onValueChange={(value: 'above' | 'below') => setAlertType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="above">Price Above</SelectItem>
                  <SelectItem value="below">Price Below</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Input
              placeholder="Enter price"
              type="number"
              step="0.01"
              value={alertPrice}
              onChange={(e) => setAlertPrice(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && createAlert()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAlertDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createAlert} disabled={!alertPrice}>
              Create Alert
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Dialog */}
      <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import Watchlist</DialogTitle>
            <DialogDescription>
              Paste CSV data (Symbol,Price,Change,Change%) to import a watchlist.
            </DialogDescription>
          </DialogHeader>
          <textarea
            className="min-h-32 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            placeholder="Symbol,Price,Change,Change%&#10;AAPL,150.00,2.50,1.69%&#10;GOOGL,2800.00,-15.00,-0.53%"
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsImportDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={importWatchlist} disabled={!importText.trim()}>
              Import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}