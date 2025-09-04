"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { 
  LayoutDashboard, 
  PanelLeft, 
  PanelLeftClose,
  Star,
  Plus,
  X,
  Settings,
  FileText,
  TrendingUp,
  List,
  ShoppingCart,
  Crown,
  GripVertical,
  Edit,
  Trash2,
  MoreHorizontal
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Ticker {
  id: string;
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  isPinned: boolean;
}

interface Watchlist {
  id: string;
  name: string;
  tickers: Ticker[];
  isExpanded: boolean;
}

interface NavItem {
  id: string;
  label: string;
  icon: any;
  badge?: number;
  href?: string;
}

interface SidebarProps {
  className?: string;
  activeNavItem?: string;
  onNavSelect?: (itemId: string) => void;
  onWatchlistSelect?: (watchlistId: string) => void;
  onTickerSelect?: (ticker: Ticker) => void;
}

const defaultNavItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "markets", label: "Markets", icon: TrendingUp, badge: 3 },
  { id: "watchlists", label: "Watchlists", icon: List },
  { id: "orders", label: "Orders", icon: ShoppingCart, badge: 2 },
  { id: "news", label: "News", icon: FileText },
  { id: "settings", label: "Settings", icon: Settings }
];

const defaultWatchlists: Watchlist[] = [
  {
    id: "1",
    name: "Tech Stocks",
    isExpanded: true,
    tickers: [
      { id: "1", symbol: "AAPL", price: 175.23, change: 2.45, changePercent: 1.42, isPinned: true },
      { id: "2", symbol: "GOOGL", price: 2847.50, change: -15.20, changePercent: -0.53, isPinned: false },
      { id: "3", symbol: "MSFT", price: 342.11, change: 5.67, changePercent: 1.68, isPinned: false },
      { id: "4", symbol: "TSLA", price: 245.67, change: -8.90, changePercent: -3.49, isPinned: true }
    ]
  },
  {
    id: "2",
    name: "Blue Chips",
    isExpanded: false,
    tickers: [
      { id: "5", symbol: "SPY", price: 445.23, change: 1.23, changePercent: 0.28, isPinned: false },
      { id: "6", symbol: "QQQ", price: 378.45, change: -2.15, changePercent: -0.56, isPinned: false }
    ]
  }
];

export default function Sidebar({ 
  className, 
  activeNavItem = "dashboard",
  onNavSelect,
  onWatchlistSelect,
  onTickerSelect 
}: SidebarProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [watchlists, setWatchlists] = useState<Watchlist[]>(defaultWatchlists);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newWatchlistName, setNewWatchlistName] = useState("");
  const [editingWatchlist, setEditingWatchlist] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [draggedTicker, setDraggedTicker] = useState<string | null>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);

  // Load watchlists from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("sidebar-watchlists");
    if (saved) {
      try {
        setWatchlists(JSON.parse(saved));
      } catch (error) {
        console.error("Failed to parse saved watchlists:", error);
      }
    }
  }, []);

  // Save watchlists to localStorage when they change
  useEffect(() => {
    localStorage.setItem("sidebar-watchlists", JSON.stringify(watchlists));
  }, [watchlists]);

  // Handle responsive behavior
  useEffect(() => {
    const checkScreenSize = () => {
      const width = window.innerWidth;
      setIsMobile(width < 768);
      if (width >= 1024) {
        setIsExpanded(true);
      } else if (width >= 768) {
        setIsExpanded(false);
      }
    };

    checkScreenSize();
    window.addEventListener("resize", checkScreenSize);
    return () => window.removeEventListener("resize", checkScreenSize);
  }, []);

  // Keyboard shortcut to focus sidebar
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === "g" || e.key === "G") {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          sidebarRef.current?.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyPress);
    return () => document.removeEventListener("keydown", handleKeyPress);
  }, []);

  const handleNavSelect = useCallback((itemId: string) => {
    onNavSelect?.(itemId);
    // Emit custom event
    window.dispatchEvent(new CustomEvent("selectNav", { detail: { itemId } }));
  }, [onNavSelect]);

  const handleWatchlistSelect = useCallback((watchlistId: string) => {
    onWatchlistSelect?.(watchlistId);
    window.dispatchEvent(new CustomEvent("openWatchlist", { detail: { watchlistId } }));
  }, [onWatchlistSelect]);

  const handleTickerSelect = useCallback((ticker: Ticker) => {
    onTickerSelect?.(ticker);
    window.dispatchEvent(new CustomEvent("selectTicker", { detail: { ticker } }));
  }, [onTickerSelect]);

  const createWatchlist = () => {
    if (!newWatchlistName.trim()) return;
    
    const newWatchlist: Watchlist = {
      id: Date.now().toString(),
      name: newWatchlistName.trim(),
      tickers: [],
      isExpanded: true
    };
    
    setWatchlists(prev => [...prev, newWatchlist]);
    setNewWatchlistName("");
    setIsCreateDialogOpen(false);
    toast.success(`Watchlist "${newWatchlist.name}" created`);
  };

  const deleteWatchlist = (watchlistId: string) => {
    const watchlist = watchlists.find(w => w.id === watchlistId);
    setWatchlists(prev => prev.filter(w => w.id !== watchlistId));
    toast.success(`Watchlist "${watchlist?.name}" deleted`);
  };

  const renameWatchlist = (watchlistId: string) => {
    if (!editName.trim()) return;
    
    setWatchlists(prev => prev.map(w => 
      w.id === watchlistId ? { ...w, name: editName.trim() } : w
    ));
    setEditingWatchlist(null);
    setEditName("");
    toast.success("Watchlist renamed");
  };

  const toggleWatchlistExpanded = (watchlistId: string) => {
    setWatchlists(prev => prev.map(w => 
      w.id === watchlistId ? { ...w, isExpanded: !w.isExpanded } : w
    ));
  };

  const toggleTickerPin = (watchlistId: string, tickerId: string) => {
    setWatchlists(prev => prev.map(w => 
      w.id === watchlistId 
        ? {
            ...w, 
            tickers: w.tickers.map(t => 
              t.id === tickerId ? { ...t, isPinned: !t.isPinned } : t
            )
          }
        : w
    ));
  };

  const removeTicker = (watchlistId: string, tickerId: string) => {
    const watchlist = watchlists.find(w => w.id === watchlistId);
    const ticker = watchlist?.tickers.find(t => t.id === tickerId);
    
    setWatchlists(prev => prev.map(w => 
      w.id === watchlistId 
        ? { ...w, tickers: w.tickers.filter(t => t.id !== tickerId) }
        : w
    ));
    
    toast.success(`${ticker?.symbol} removed from watchlist`);
  };

  const addToChart = (ticker: Ticker) => {
    window.dispatchEvent(new CustomEvent("addToChart", { detail: { ticker } }));
    toast.success(`${ticker.symbol} added to chart`);
  };

  const handleDragStart = (e: React.DragEvent, tickerId: string) => {
    setDraggedTicker(tickerId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, targetTickerId: string, watchlistId: string) => {
    e.preventDefault();
    if (!draggedTicker || draggedTicker === targetTickerId) return;

    setWatchlists(prev => prev.map(w => {
      if (w.id !== watchlistId) return w;
      
      const tickers = [...w.tickers];
      const draggedIndex = tickers.findIndex(t => t.id === draggedTicker);
      const targetIndex = tickers.findIndex(t => t.id === targetTickerId);
      
      if (draggedIndex === -1 || targetIndex === -1) return w;
      
      const [draggedItem] = tickers.splice(draggedIndex, 1);
      tickers.splice(targetIndex, 0, draggedItem);
      
      return { ...w, tickers };
    }));
    
    setDraggedTicker(null);
  };

  const renderNavItem = (item: NavItem, isCompact = false) => (
    <Button
      key={item.id}
      variant={activeNavItem === item.id ? "default" : "ghost"}
      size={isCompact ? "sm" : "default"}
      className={cn(
        "w-full justify-start gap-3 h-10",
        isCompact && "px-2",
        activeNavItem === item.id && "bg-sidebar-primary text-sidebar-primary-foreground"
      )}
      onClick={() => handleNavSelect(item.id)}
    >
      <item.icon className="h-4 w-4 shrink-0" />
      {!isCompact && (
        <>
          <span className="truncate">{item.label}</span>
          {item.badge && (
            <Badge variant="secondary" className="ml-auto h-5 px-1.5 text-xs">
              {item.badge}
            </Badge>
          )}
        </>
      )}
    </Button>
  );

  const renderTicker = (ticker: Ticker, watchlistId: string) => {
    const isPositive = ticker.change >= 0;
    
    return (
      <div
        key={ticker.id}
        draggable
        onDragStart={(e) => handleDragStart(e, ticker.id)}
        onDragOver={handleDragOver}
        onDrop={(e) => handleDrop(e, ticker.id, watchlistId)}
        className="group flex items-center gap-2 p-2 rounded-lg hover:bg-sidebar-accent/50 cursor-pointer transition-colors"
        onClick={() => handleTickerSelect(ticker)}
      >
        <GripVertical className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className="font-medium text-sm truncate">{ticker.symbol}</span>
            <span className="text-xs font-mono">${ticker.price.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between mt-0.5">
            <div className={cn(
              "text-xs px-1.5 py-0.5 rounded font-medium",
              isPositive ? "bg-success/20 text-success" : "bg-danger/20 text-danger"
            )}>
              {isPositive ? "+" : ""}{ticker.changePercent.toFixed(2)}%
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0"
            onClick={(e) => {
              e.stopPropagation();
              toggleTickerPin(watchlistId, ticker.id);
            }}
          >
            <Star className={cn("h-3 w-3", ticker.isPinned && "fill-current text-warning")} />
          </Button>
          
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0"
            onClick={(e) => {
              e.stopPropagation();
              addToChart(ticker);
            }}
          >
            <TrendingUp className="h-3 w-3" />
          </Button>
          
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                onClick={(e) => e.stopPropagation()}
              >
                <X className="h-3 w-3" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove {ticker.symbol}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will remove {ticker.symbol} from your watchlist. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => removeTicker(watchlistId, ticker.id)}
                  className="bg-destructive text-destructive-foreground"
                >
                  Remove
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    );
  };

  const renderWatchlist = (watchlist: Watchlist) => (
    <Collapsible
      key={watchlist.id}
      open={watchlist.isExpanded}
      onOpenChange={() => toggleWatchlistExpanded(watchlist.id)}
    >
      <div className="flex items-center justify-between">
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="flex-1 justify-start px-2 h-8 text-sm">
            <PanelLeft className={cn(
              "h-3 w-3 transition-transform",
              watchlist.isExpanded && "rotate-90"
            )} />
            <span className="ml-2 truncate">{watchlist.name}</span>
            <Badge variant="outline" className="ml-auto h-4 px-1 text-xs">
              {watchlist.tickers.length}
            </Badge>
          </Button>
        </CollapsibleTrigger>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
              <MoreHorizontal className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => {
                setEditingWatchlist(watchlist.id);
                setEditName(watchlist.name);
              }}
            >
              <Edit className="h-3 w-3 mr-2" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => handleWatchlistSelect(watchlist.id)}
            >
              <List className="h-3 w-3 mr-2" />
              Open
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => deleteWatchlist(watchlist.id)}
              className="text-destructive"
            >
              <Trash2 className="h-3 w-3 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      
      <CollapsibleContent className="space-y-1 mt-2">
        {watchlist.tickers.slice(0, 6).map(ticker => renderTicker(ticker, watchlist.id))}
        {watchlist.tickers.length > 6 && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs text-muted-foreground"
            onClick={() => handleWatchlistSelect(watchlist.id)}
          >
            +{watchlist.tickers.length - 6} more
          </Button>
        )}
      </CollapsibleContent>
    </Collapsible>
  );

  const sidebarContent = (
    <div 
      ref={sidebarRef}
      className={cn(
        "flex flex-col h-full bg-sidebar text-sidebar-foreground",
        className
      )}
      tabIndex={-1}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
        {(!isExpanded && !isMobile) ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(true)}
            className="p-2"
          >
            <PanelLeft className="h-4 w-4" />
          </Button>
        ) : (
          <>
            <h2 className="font-heading font-semibold text-lg">Navigation</h2>
            {!isMobile && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExpanded(false)}
                className="p-2"
              >
                <PanelLeftClose className="h-4 w-4" />
              </Button>
            )}
          </>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Navigation */}
          <div className="space-y-1">
            {!isExpanded && !isMobile ? (
              <div className="space-y-2">
                {defaultNavItems.map((item) => renderNavItem(item, true))}
              </div>
            ) : (
              <>
                <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
                  Main
                </h3>
                <div className="space-y-1">
                  {defaultNavItems.map((item) => renderNavItem(item))}
                </div>
              </>
            )}
          </div>

          {(isExpanded || isMobile) && (
            <>
              <Separator className="bg-sidebar-border" />

              {/* Watchlists */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Watchlists
                  </h3>
                  <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                        <Plus className="h-3 w-3" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create New Watchlist</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="name">Watchlist Name</Label>
                          <Input
                            id="name"
                            value={newWatchlistName}
                            onChange={(e) => setNewWatchlistName(e.target.value)}
                            placeholder="Enter watchlist name"
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                createWatchlist();
                              }
                            }}
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={createWatchlist} disabled={!newWatchlistName.trim()}>
                            Create
                          </Button>
                          <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>

                {/* Create Watchlist CTA */}
                {watchlists.length === 0 && (
                  <div className="p-4 bg-sidebar-accent rounded-lg border border-sidebar-border">
                    <p className="text-sm text-sidebar-accent-foreground mb-2">
                      Create your first watchlist to track your favorite stocks.
                    </p>
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => setIsCreateDialogOpen(true)}
                      className="w-full"
                    >
                      <Plus className="h-3 w-3 mr-2" />
                      Create Watchlist
                    </Button>
                  </div>
                )}

                {/* Watchlist Items */}
                <div className="space-y-3">
                  {watchlists.map(renderWatchlist)}
                </div>

                {/* Edit Watchlist Dialog */}
                {editingWatchlist && (
                  <Dialog open={!!editingWatchlist} onOpenChange={() => setEditingWatchlist(null)}>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Rename Watchlist</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="editName">New Name</Label>
                          <Input
                            id="editName"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            placeholder="Enter new name"
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                renameWatchlist(editingWatchlist);
                              }
                            }}
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={() => renameWatchlist(editingWatchlist)} disabled={!editName.trim()}>
                            Save
                          </Button>
                          <Button variant="outline" onClick={() => setEditingWatchlist(null)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </>
          )}
        </div>
      </ScrollArea>

      {/* Footer */}
      {(isExpanded || isMobile) && (
        <div className="p-4 border-t border-sidebar-border">
          <Button variant="default" className="w-full" size="sm">
            <Crown className="h-3 w-3 mr-2" />
            Upgrade to Pro
          </Button>
        </div>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="sm" className="fixed top-4 left-4 z-50 lg:hidden">
            <PanelLeft className="h-4 w-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-80">
          {sidebarContent}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div className={cn(
      "bg-sidebar border-r border-sidebar-border transition-all duration-200",
      isExpanded ? "w-80" : "w-16"
    )}>
      {sidebarContent}
    </div>
  );
}