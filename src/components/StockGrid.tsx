"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  Filter,
  Download,
  Plus,
  MoreHorizontal,
  TrendingUp,
  Settings,
  Play,
  Pause,
  Wifi,
  WifiOff,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';

// Types
interface StockData {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  sector: string;
  sparkline: number[];
  isActive: boolean;
  lastUpdate?: number;
}

interface SortConfig {
  key: keyof StockData | null;
  direction: 'asc' | 'desc';
}

interface FilterConfig {
  sector: string;
  marketCapRange: [number, number];
  priceRange: [number, number];
  search: string;
}

interface ColumnConfig {
  key: keyof StockData;
  label: string;
  visible: boolean;
  sortable: boolean;
  width?: string;
}

// Mock data
const MOCK_STOCKS: StockData[] = [
  {
    id: '1',
    symbol: 'AAPL',
    name: 'Apple Inc.',
    price: 182.52,
    change: 2.34,
    changePercent: 1.30,
    volume: 45231000,
    marketCap: 2847000000000,
    sector: 'Technology',
    sparkline: [178, 180, 179, 182, 181, 183, 182.52],
    isActive: true,
  },
  {
    id: '2',
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    price: 378.85,
    change: -3.45,
    changePercent: -0.90,
    volume: 23450000,
    marketCap: 2816000000000,
    sector: 'Technology',
    sparkline: [382, 380, 379, 381, 378, 377, 378.85],
    isActive: true,
  },
  {
    id: '3',
    symbol: 'GOOGL',
    name: 'Alphabet Inc.',
    price: 140.93,
    change: 1.85,
    changePercent: 1.33,
    volume: 18920000,
    marketCap: 1795000000000,
    sector: 'Technology',
    sparkline: [138, 139, 140, 141, 139, 140, 140.93],
    isActive: true,
  },
  {
    id: '4',
    symbol: 'TSLA',
    name: 'Tesla, Inc.',
    price: 248.42,
    change: 12.67,
    changePercent: 5.38,
    volume: 89450000,
    marketCap: 791000000000,
    sector: 'Consumer Discretionary',
    sparkline: [235, 240, 245, 250, 248, 246, 248.42],
    isActive: true,
  },
  {
    id: '5',
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    price: 875.30,
    change: -15.20,
    changePercent: -1.71,
    volume: 34560000,
    marketCap: 2158000000000,
    sector: 'Technology',
    sparkline: [890, 885, 880, 875, 870, 878, 875.30],
    isActive: true,
  },
];

const SECTORS = ['All', 'Technology', 'Healthcare', 'Finance', 'Consumer Discretionary', 'Energy'];
const WATCHLISTS = ['My Watchlist', 'Tech Stocks', 'Growth', 'Dividend'];

// Components
const Sparkline: React.FC<{ data: number[]; positive: boolean }> = ({ data, positive }) => {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min;
  
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = range === 0 ? 50 : ((max - value) / range) * 100;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="w-16 h-8 flex items-center">
      <svg width="64" height="32" className="overflow-visible">
        <polyline
          points={points}
          fill="none"
          stroke={positive ? "rgb(34, 197, 94)" : "rgb(239, 68, 68)"}
          strokeWidth="1.5"
          className="opacity-80"
        />
      </svg>
    </div>
  );
};

const StatusDot: React.FC<{ isActive: boolean }> = ({ isActive }) => (
  <div
    className={`w-2 h-2 rounded-full ${
      isActive ? 'bg-green-500' : 'bg-gray-500'
    } ${isActive ? 'animate-pulse' : ''}`}
  />
);

const formatNumber = (num: number, decimals = 2): string => {
  if (num >= 1e12) return `$${(num / 1e12).toFixed(1)}T`;
  if (num >= 1e9) return `$${(num / 1e9).toFixed(1)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(1)}M`;
  if (num >= 1e3) return `$${(num / 1e3).toFixed(1)}K`;
  return `$${num.toFixed(decimals)}`;
};

const formatVolume = (volume: number): string => {
  if (volume >= 1e9) return `${(volume / 1e9).toFixed(1)}B`;
  if (volume >= 1e6) return `${(volume / 1e6).toFixed(1)}M`;
  if (volume >= 1e3) return `${(volume / 1e3).toFixed(1)}K`;
  return volume.toString();
};

interface StockGridProps {
  onChartFocus?: (symbol: string) => void;
  onOpenDetail?: (symbol: string) => void;
  virtualized?: boolean;
  className?: string;
}

export default function StockGrid({
  onChartFocus,
  onOpenDetail,
  virtualized = false,
  className = '',
}: StockGridProps) {
  // State
  const [stocks, setStocks] = useState<StockData[]>(MOCK_STOCKS);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: null, direction: 'asc' });
  const [filters, setFilters] = useState<FilterConfig>({
    sector: 'All',
    marketCapRange: [0, 3000],
    priceRange: [0, 1000],
    search: '',
  });
  const [isLive, setIsLive] = useState(true);
  const [isConnected, setIsConnected] = useState(true);
  const [searchDebounced, setSearchDebounced] = useState('');
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [selectedStock, setSelectedStock] = useState<StockData | null>(null);
  const [columns, setColumns] = useState<ColumnConfig[]>([
    { key: 'symbol', label: 'Symbol', visible: true, sortable: true, width: '100px' },
    { key: 'name', label: 'Name', visible: true, sortable: true, width: '200px' },
    { key: 'price', label: 'Price', visible: true, sortable: true, width: '100px' },
    { key: 'change', label: 'Change', visible: true, sortable: true, width: '120px' },
    { key: 'volume', label: 'Volume', visible: true, sortable: true, width: '100px' },
    { key: 'marketCap', label: 'Market Cap', visible: true, sortable: true, width: '120px' },
  ]);
  const [updatedCells, setUpdatedCells] = useState<Set<string>>(new Set());
  const [isMobile, setIsMobile] = useState(false);

  // Refs
  const searchTimeoutRef = useRef<NodeJS.Timeout>();
  const tableRef = useRef<HTMLDivElement>(null);

  // Effects
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const savedColumns = localStorage.getItem('stockGrid_columns');
    if (savedColumns) {
      try {
        setColumns(JSON.parse(savedColumns));
      } catch {
        // Use default columns
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('stockGrid_columns', JSON.stringify(columns));
  }, [columns]);

  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    searchTimeoutRef.current = setTimeout(() => {
      setSearchDebounced(filters.search);
    }, 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [filters.search]);

  useEffect(() => {
    if (!isLive) return;

    const interval = setInterval(() => {
      if (!isConnected) return;

      setStocks(prevStocks => 
        prevStocks.map(stock => {
          const shouldUpdate = Math.random() > 0.7;
          if (!shouldUpdate) return stock;

          const priceChange = (Math.random() - 0.5) * 5;
          const newPrice = Math.max(0.01, stock.price + priceChange);
          const change = newPrice - stock.price;
          const changePercent = (change / stock.price) * 100;

          // Track updated cell
          setUpdatedCells(prev => new Set(prev).add(`${stock.id}-price`));
          setTimeout(() => {
            setUpdatedCells(prev => {
              const newSet = new Set(prev);
              newSet.delete(`${stock.id}-price`);
              return newSet;
            });
          }, 1000);

          return {
            ...stock,
            price: newPrice,
            change,
            changePercent,
            lastUpdate: Date.now(),
            sparkline: [...stock.sparkline.slice(1), newPrice],
          };
        })
      );
    }, 2000);

    return () => clearInterval(interval);
  }, [isLive, isConnected]);

  // Handlers
  const handleSort = useCallback((key: keyof StockData) => {
    setSortConfig(prevConfig => ({
      key,
      direction: prevConfig.key === key && prevConfig.direction === 'asc' ? 'desc' : 'asc',
    }));
  }, []);

  const handleSelectRow = useCallback((id: string, selected: boolean) => {
    setSelectedRows(prev => {
      const newSet = new Set(prev);
      if (selected) {
        newSet.add(id);
      } else {
        newSet.delete(id);
      }
      return newSet;
    });
  }, []);

  const handleSelectAll = useCallback((selected: boolean) => {
    if (selected) {
      setSelectedRows(new Set(filteredAndSortedStocks.map(stock => stock.id)));
    } else {
      setSelectedRows(new Set());
    }
  }, []);

  const handleAddToWatchlist = useCallback((stock: StockData, watchlist: string) => {
    toast.success(`${stock.symbol} added to ${watchlist}`);
  }, []);

  const handleQuickTrade = useCallback((stock: StockData) => {
    setSelectedStock(stock);
    setShowTradeModal(true);
  }, []);

  const handleKeyDown = useCallback((event: React.KeyboardEvent, stock: StockData) => {
    if (event.key === 'Enter') {
      onOpenDetail?.(stock.symbol);
    }
  }, [onOpenDetail]);

  const handleExport = useCallback(() => {
    const csvContent = [
      ['Symbol', 'Name', 'Price', 'Change %', 'Volume', 'Market Cap'].join(','),
      ...filteredAndSortedStocks.map(stock => [
        stock.symbol,
        `"${stock.name}"`,
        stock.price.toFixed(2),
        stock.changePercent.toFixed(2),
        stock.volume,
        stock.marketCap,
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stocks.csv';
    a.click();
    URL.revokeObjectURL(url);
    
    toast.success('Stock data exported successfully');
  }, []);

  // Computed values
  const filteredAndSortedStocks = useMemo(() => {
    let filtered = stocks.filter(stock => {
      const matchesSector = filters.sector === 'All' || stock.sector === filters.sector;
      const matchesMarketCap = stock.marketCap >= filters.marketCapRange[0] * 1e9 && 
                              stock.marketCap <= filters.marketCapRange[1] * 1e9;
      const matchesPrice = stock.price >= filters.priceRange[0] && 
                          stock.price <= filters.priceRange[1];
      const matchesSearch = searchDebounced === '' || 
                           stock.symbol.toLowerCase().includes(searchDebounced.toLowerCase()) ||
                           stock.name.toLowerCase().includes(searchDebounced.toLowerCase());
      
      return matchesSector && matchesMarketCap && matchesPrice && matchesSearch;
    });

    if (sortConfig.key) {
      filtered.sort((a, b) => {
        const aVal = a[sortConfig.key!];
        const bVal = b[sortConfig.key!];
        
        if (typeof aVal === 'string' && typeof bVal === 'string') {
          return sortConfig.direction === 'asc' 
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal);
        }
        
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
        }
        
        return 0;
      });
    }

    return filtered;
  }, [stocks, filters, searchDebounced, sortConfig]);

  const visibleColumns = columns.filter(col => col.visible);

  const renderSortIcon = (columnKey: keyof StockData) => {
    if (sortConfig.key !== columnKey) {
      return <ArrowUpDown className="w-4 h-4 opacity-50" />;
    }
    return sortConfig.direction === 'asc' 
      ? <ArrowUp className="w-4 h-4" />
      : <ArrowDown className="w-4 h-4" />;
  };

  const renderMobileCard = (stock: StockData) => (
    <Card 
      key={stock.id}
      className={`mb-3 ${selectedRows.has(stock.id) ? 'ring-2 ring-primary' : ''}`}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <Checkbox
              checked={selectedRows.has(stock.id)}
              onCheckedChange={(checked) => handleSelectRow(stock.id, checked as boolean)}
            />
            <StatusDot isActive={stock.isActive} />
            <div>
              <div className="font-semibold">{stock.symbol}</div>
              <div className="text-sm text-muted-foreground">{stock.name}</div>
            </div>
          </div>
          <Sparkline data={stock.sparkline} positive={stock.change >= 0} />
        </div>
        
        <div className="grid grid-cols-2 gap-4 mb-3">
          <div>
            <div className="text-sm text-muted-foreground">Price</div>
            <div className="font-semibold">${stock.price.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Change</div>
            <div className={`font-semibold ${stock.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {stock.change >= 0 ? '+' : ''}${stock.change.toFixed(2)} ({stock.changePercent.toFixed(2)}%)
            </div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Volume</div>
            <div>{formatVolume(stock.volume)}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Market Cap</div>
            <div>{formatNumber(stock.marketCap)}</div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => onChartFocus?.(stock.symbol)}>
            Chart
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <Plus className="w-4 h-4 mr-1" />
                Watchlist
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {WATCHLISTS.map(watchlist => (
                <DropdownMenuItem 
                  key={watchlist}
                  onClick={() => handleAddToWatchlist(stock, watchlist)}
                >
                  {watchlist}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="sm" onClick={() => handleQuickTrade(stock)}>
            Trade
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-semibold">Stock Grid</h2>
          <Badge variant={isConnected ? "default" : "destructive"} className="ml-2">
            {isConnected ? <Wifi className="w-3 h-3 mr-1" /> : <WifiOff className="w-3 h-3 mr-1" />}
            {isConnected ? 'Connected' : 'Disconnected'}
          </Badge>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Switch
              checked={isLive}
              onCheckedChange={setIsLive}
              id="live-toggle"
            />
            <label htmlFor="live-toggle" className="text-sm">
              {isLive ? <Play className="w-4 h-4 inline mr-1" /> : <Pause className="w-4 h-4 inline mr-1" />}
              {isLive ? 'Live' : 'Paused'}
            </label>
          </div>
          
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="w-4 h-4 mr-1" />
            Export
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 p-4 bg-card rounded-lg border">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search stocks..."
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="pl-10"
            />
          </div>
        </div>
        
        <Select
          value={filters.sector}
          onValueChange={(value) => setFilters(prev => ({ ...prev, sector: value }))}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SECTORS.map(sector => (
              <SelectItem key={sector} value={sector}>{sector}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2 min-w-48">
          <span className="text-sm whitespace-nowrap">Market Cap:</span>
          <Slider
            value={filters.marketCapRange}
            onValueChange={(value) => setFilters(prev => ({ ...prev, marketCapRange: value as [number, number] }))}
            max={3000}
            step={100}
            className="flex-1"
          />
        </div>
      </div>

      {/* Selection Info */}
      {selectedRows.size > 0 && (
        <div className="flex items-center justify-between p-3 bg-accent/10 rounded-lg border">
          <span className="text-sm">
            {selectedRows.size} stock{selectedRows.size !== 1 ? 's' : ''} selected
          </span>
          <div className="flex gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Plus className="w-4 h-4 mr-1" />
                  Add to Watchlist
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {WATCHLISTS.map(watchlist => (
                  <DropdownMenuItem key={watchlist}>
                    {watchlist}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" size="sm" onClick={handleExport}>
              Export Selected
            </Button>
          </div>
        </div>
      )}

      {/* Table/Cards */}
      {isMobile ? (
        <div className="space-y-3">
          {filteredAndSortedStocks.map(renderMobileCard)}
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden" ref={tableRef}>
          <Table>
            <TableHeader className="sticky top-0 bg-card z-10">
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={selectedRows.size === filteredAndSortedStocks.length && filteredAndSortedStocks.length > 0}
                    onCheckedChange={handleSelectAll}
                  />
                </TableHead>
                <TableHead className="w-8"></TableHead>
                {visibleColumns.map(column => (
                  <TableHead 
                    key={column.key}
                    className={`${column.width ? `w-[${column.width}]` : ''} ${column.sortable ? 'cursor-pointer hover:bg-muted/50' : ''}`}
                    onClick={column.sortable ? () => handleSort(column.key) : undefined}
                  >
                    <div className="flex items-center gap-2">
                      {column.label}
                      {column.sortable && renderSortIcon(column.key)}
                    </div>
                  </TableHead>
                ))}
                <TableHead className="w-16"></TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence>
                {filteredAndSortedStocks.map((stock, index) => (
                  <motion.tr
                    key={stock.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={`
                      hover:bg-muted/50 cursor-pointer group
                      ${selectedRows.has(stock.id) ? 'bg-accent/10' : ''}
                      ${index % 2 === 0 ? 'bg-muted/20' : ''}
                    `}
                    onClick={() => handleSelectRow(stock.id, !selectedRows.has(stock.id))}
                    onKeyDown={(e) => handleKeyDown(e, stock)}
                    tabIndex={0}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selectedRows.has(stock.id)}
                        onCheckedChange={(checked) => handleSelectRow(stock.id, checked as boolean)}
                      />
                    </TableCell>
                    <TableCell>
                      <StatusDot isActive={stock.isActive} />
                    </TableCell>
                    {visibleColumns.map(column => (
                      <TableCell 
                        key={column.key}
                        className={updatedCells.has(`${stock.id}-${column.key}`) ? 'animate-pulse bg-accent/20' : ''}
                      >
                        {column.key === 'symbol' && (
                          <div className="font-semibold">{stock.symbol}</div>
                        )}
                        {column.key === 'name' && (
                          <div className="truncate max-w-48">{stock.name}</div>
                        )}
                        {column.key === 'price' && (
                          <div className="font-mono">${stock.price.toFixed(2)}</div>
                        )}
                        {column.key === 'change' && (
                          <div className="flex items-center gap-2">
                            <div className={`font-mono ${stock.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                              {stock.change >= 0 ? '+' : ''}${stock.change.toFixed(2)}
                            </div>
                            <Badge 
                              variant={stock.change >= 0 ? "default" : "destructive"}
                              className="text-xs"
                            >
                              {stock.changePercent.toFixed(2)}%
                            </Badge>
                          </div>
                        )}
                        {column.key === 'volume' && (
                          <div className="font-mono">{formatVolume(stock.volume)}</div>
                        )}
                        {column.key === 'marketCap' && (
                          <div className="font-mono">{formatNumber(stock.marketCap)}</div>
                        )}
                      </TableCell>
                    ))}
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Sparkline data={stock.sparkline} positive={stock.change >= 0} />
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => onChartFocus?.(stock.symbol)}>
                            <TrendingUp className="w-4 h-4 mr-2" />
                            View Chart
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {WATCHLISTS.map(watchlist => (
                            <DropdownMenuItem 
                              key={watchlist}
                              onClick={() => handleAddToWatchlist(stock, watchlist)}
                            >
                              <Plus className="w-4 h-4 mr-2" />
                              Add to {watchlist}
                            </DropdownMenuItem>
                          ))}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleQuickTrade(stock)}>
                            Quick Trade
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </TableBody>
          </Table>
        </div>
      )}

      {/* Trade Modal */}
      <Dialog open={showTradeModal} onOpenChange={setShowTradeModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Quick Trade - {selectedStock?.symbol}</DialogTitle>
            <DialogDescription>
              Current price: ${selectedStock?.price.toFixed(2)}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Button variant="default" className="bg-green-600 hover:bg-green-700">
                Buy
              </Button>
              <Button variant="destructive">
                Sell
              </Button>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTradeModal(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}