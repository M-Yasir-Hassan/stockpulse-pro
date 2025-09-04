"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  X,
  Pin,
  PinOff,
  Heart,
  HeartOff,
  Share2,
  TrendingUp,
  TrendingDown,
  Activity,
  Clock,
  DollarSign,
  Volume2,
  BarChart3,
  AlertCircle,
  Plus,
  Minus,
  CheckCircle
} from "lucide-react";
import { toast } from "sonner";

interface StockData {
  symbol: string;
  company: string;
  price: number;
  change: number;
  changePercent: number;
  volume: string;
  marketCap: string;
  pe: number;
  eps: number;
  high52: number;
  low52: number;
  dayHigh: number;
  dayLow: number;
  avgVolume: string;
  dividend: number;
  yield: number;
}

interface OrderBookEntry {
  price: number;
  quantity: number;
  total: number;
}

interface Trade {
  id: string;
  price: number;
  quantity: number;
  timestamp: string;
  side: 'buy' | 'sell';
}

interface NewsItem {
  id: string;
  title: string;
  source: string;
  timestamp: string;
  summary: string;
}

interface StockDetailPanelProps {
  isOpen: boolean;
  onClose: () => void;
  symbol?: string;
  onOpenSymbol?: (symbol: string) => void;
}

export default function StockDetailPanel({ 
  isOpen, 
  onClose, 
  symbol = 'AAPL',
  onOpenSymbol 
}: StockDetailPanelProps) {
  const [stockData, setStockData] = useState<StockData>({
    symbol: 'AAPL',
    company: 'Apple Inc.',
    price: 175.43,
    change: 2.34,
    changePercent: 1.35,
    volume: '45.2M',
    marketCap: '2.85T',
    pe: 28.4,
    eps: 6.18,
    high52: 199.62,
    low52: 164.08,
    dayHigh: 176.89,
    dayLow: 173.12,
    avgVolume: '52.8M',
    dividend: 0.96,
    yield: 0.55
  });

  const [orderBook, setOrderBook] = useState({
    bids: [
      { price: 175.42, quantity: 500, total: 87710 },
      { price: 175.41, quantity: 750, total: 131557.50 },
      { price: 175.40, quantity: 1200, total: 210480 },
      { price: 175.39, quantity: 900, total: 157851 },
      { price: 175.38, quantity: 650, total: 113997 }
    ],
    asks: [
      { price: 175.44, quantity: 400, total: 70176 },
      { price: 175.45, quantity: 850, total: 149132.50 },
      { price: 175.46, quantity: 600, total: 105276 },
      { price: 175.47, quantity: 1100, total: 193017 },
      { price: 175.48, quantity: 750, total: 131610 }
    ]
  });

  const [recentTrades, setRecentTrades] = useState<Trade[]>([
    { id: '1', price: 175.43, quantity: 100, timestamp: '14:23:45', side: 'buy' },
    { id: '2', price: 175.42, quantity: 250, timestamp: '14:23:43', side: 'sell' },
    { id: '3', price: 175.44, quantity: 150, timestamp: '14:23:41', side: 'buy' },
    { id: '4', price: 175.41, quantity: 300, timestamp: '14:23:39', side: 'sell' },
    { id: '5', price: 175.43, quantity: 200, timestamp: '14:23:37', side: 'buy' }
  ]);

  const [news, setNews] = useState<NewsItem[]>([
    {
      id: '1',
      title: 'Apple Reports Strong Q4 Earnings Beat Expectations',
      source: 'Reuters',
      timestamp: '2 hours ago',
      summary: 'Apple Inc. reported quarterly earnings that exceeded analyst expectations, driven by strong iPhone sales...'
    },
    {
      id: '2',
      title: 'New iPhone Models Drive Revenue Growth',
      source: 'Bloomberg',
      timestamp: '4 hours ago',
      summary: 'The tech giant sees increased demand for its latest iPhone lineup, contributing to revenue growth...'
    },
    {
      id: '3',
      title: 'Analyst Upgrades Apple Price Target to $200',
      source: 'MarketWatch',
      timestamp: '6 hours ago',
      summary: 'Leading analyst firm raises price target citing strong fundamentals and market position...'
    }
  ]);

  const [orderType, setOrderType] = useState<'market' | 'limit'>('market');
  const [orderSide, setOrderSide] = useState<'buy' | 'sell'>('buy');
  const [quantity, setQuantity] = useState('');
  const [limitPrice, setLimitPrice] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [alertPrice, setAlertPrice] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [selectedTimeframe, setSelectedTimeframe] = useState('1D');

  // Simulate real-time updates
  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      const priceChange = (Math.random() - 0.5) * 0.5;
      const newPrice = Math.max(0, stockData.price + priceChange);
      const change = newPrice - (stockData.price - stockData.change);
      const changePercent = (change / (newPrice - change)) * 100;

      setStockData(prev => ({
        ...prev,
        price: Number(newPrice.toFixed(2)),
        change: Number(change.toFixed(2)),
        changePercent: Number(changePercent.toFixed(2))
      }));

      // Add new trade
      const newTrade: Trade = {
        id: Date.now().toString(),
        price: Number(newPrice.toFixed(2)),
        quantity: Math.floor(Math.random() * 500) + 50,
        timestamp: new Date().toLocaleTimeString('en-US', { 
          hour12: false, 
          hour: '2-digit', 
          minute: '2-digit', 
          second: '2-digit' 
        }),
        side: Math.random() > 0.5 ? 'buy' : 'sell'
      };

      setRecentTrades(prev => [newTrade, ...prev.slice(0, 9)]);
    }, 3000);

    return () => clearInterval(interval);
  }, [isOpen, stockData.price, stockData.change]);

  const handlePlaceOrder = useCallback(() => {
    setShowConfirmDialog(false);
    toast.success(
      `${orderSide.toUpperCase()} order placed for ${quantity} shares of ${stockData.symbol}`,
      {
        description: orderType === 'market' ? 
          `Market order at ~$${stockData.price}` : 
          `Limit order at $${limitPrice}`,
        duration: 3000,
      }
    );
    setQuantity('');
    setLimitPrice('');
  }, [orderSide, quantity, stockData.symbol, stockData.price, orderType, limitPrice]);

  const handleCreateAlert = useCallback(() => {
    if (!alertPrice) return;
    toast.success(`Price alert created for ${stockData.symbol} at $${alertPrice}`);
    setAlertPrice('');
  }, [alertPrice, stockData.symbol]);

  const handleTogglePin = useCallback(() => {
    setIsPinned(prev => !prev);
    toast.success(isPinned ? 'Unpinned from dashboard' : 'Pinned to dashboard');
  }, [isPinned]);

  const handleToggleWatchlist = useCallback(() => {
    setIsInWatchlist(prev => !prev);
    toast.success(isInWatchlist ? 'Removed from watchlist' : 'Added to watchlist');
  }, [isInWatchlist]);

  const handleShare = useCallback(() => {
    navigator.clipboard.writeText(`${window.location.origin}/stocks/${stockData.symbol}`);
    toast.success('Stock URL copied to clipboard');
  }, [stockData.symbol]);

  const formatCurrency = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatPercent = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;

  return (
    <TooltipProvider>
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="right" className="w-full sm:max-w-2xl p-0 flex flex-col">
          <SheetHeader className="p-6 pb-4 border-b border-border">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <SheetTitle className="text-2xl font-heading">{stockData.symbol}</SheetTitle>
                  <Badge 
                    variant={stockData.change >= 0 ? "default" : "destructive"}
                    className={stockData.change >= 0 ? "bg-success/20 text-success" : "bg-danger/20 text-danger"}
                  >
                    {stockData.change >= 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                    {formatPercent(stockData.changePercent)}
                  </Badge>
                </div>
                <SheetDescription className="text-sm text-muted-foreground">
                  {stockData.company}
                </SheetDescription>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-heading">{formatCurrency(stockData.price)}</span>
                  <span className={`text-sm ${stockData.change >= 0 ? 'text-success' : 'text-danger'}`}>
                    {stockData.change >= 0 ? '+' : ''}{formatCurrency(stockData.change)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleTogglePin}
                      className={isPinned ? "text-primary" : ""}
                    >
                      {isPinned ? <Pin className="w-4 h-4" /> : <PinOff className="w-4 h-4" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {isPinned ? 'Unpin from dashboard' : 'Pin to dashboard'}
                  </TooltipContent>
                </Tooltip>
                
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleToggleWatchlist}
                      className={isInWatchlist ? "text-primary" : ""}
                    >
                      {isInWatchlist ? <Heart className="w-4 h-4 fill-current" /> : <HeartOff className="w-4 h-4" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {isInWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
                  </TooltipContent>
                </Tooltip>
                
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="sm" onClick={handleShare}>
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Share stock</TooltipContent>
                </Tooltip>
                
                <Button variant="ghost" size="sm" onClick={onClose}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </SheetHeader>

          <ScrollArea className="flex-1">
            <div className="p-6 space-y-6">
              {/* Key Metrics */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Key Metrics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Market Cap</span>
                      <span>{stockData.marketCap}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Volume</span>
                      <span>{stockData.volume}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">P/E Ratio</span>
                      <span>{stockData.pe}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">EPS</span>
                      <span>{formatCurrency(stockData.eps)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">52W High</span>
                      <span>{formatCurrency(stockData.high52)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">52W Low</span>
                      <span>{formatCurrency(stockData.low52)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Day High</span>
                      <span>{formatCurrency(stockData.dayHigh)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Day Low</span>
                      <span>{formatCurrency(stockData.dayLow)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Price Chart Placeholder */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Price Chart
                  </CardTitle>
                  <Select value={selectedTimeframe} onValueChange={setSelectedTimeframe}>
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1D">1D</SelectItem>
                      <SelectItem value="5D">5D</SelectItem>
                      <SelectItem value="1M">1M</SelectItem>
                      <SelectItem value="3M">3M</SelectItem>
                      <SelectItem value="1Y">1Y</SelectItem>
                    </SelectContent>
                  </Select>
                </CardHeader>
                <CardContent>
                  <div className="h-64 bg-muted/20 rounded-lg flex items-center justify-center border-2 border-dashed border-muted">
                    <div className="text-center space-y-2">
                      <Activity className="w-12 h-12 mx-auto text-muted-foreground" />
                      <p className="text-muted-foreground">Chart visualization ({selectedTimeframe})</p>
                      <p className="text-xs text-muted-foreground">Integration with charting library required</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Order Book */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Order Book</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-sm font-medium text-success mb-2">Bids</h4>
                      <div className="space-y-1">
                        {orderBook.bids.map((bid, index) => (
                          <div key={index} className="flex justify-between text-xs">
                            <span className="text-success">{formatCurrency(bid.price)}</span>
                            <span className="text-muted-foreground">{bid.quantity}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-danger mb-2">Asks</h4>
                      <div className="space-y-1">
                        {orderBook.asks.map((ask, index) => (
                          <div key={index} className="flex justify-between text-xs">
                            <span className="text-danger">{formatCurrency(ask.price)}</span>
                            <span className="text-muted-foreground">{ask.quantity}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Trades */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Activity className="w-5 h-5" />
                    Recent Trades
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {recentTrades.map((trade) => (
                      <div key={trade.id} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${trade.side === 'buy' ? 'bg-success' : 'bg-danger'}`} />
                          <span className={trade.side === 'buy' ? 'text-success' : 'text-danger'}>
                            {formatCurrency(trade.price)}
                          </span>
                          <span className="text-muted-foreground">{trade.quantity}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">{trade.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* News Feed */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">News & Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {news.map((item) => (
                      <div key={item.id} className="space-y-2 p-3 rounded-lg bg-muted/20">
                        <div className="flex items-start justify-between">
                          <h4 className="text-sm font-medium leading-relaxed">{item.title}</h4>
                        </div>
                        <p className="text-xs text-muted-foreground">{item.summary}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{item.source}</span>
                          <span>•</span>
                          <span>{item.timestamp}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Price Alerts */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    Price Alerts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Alert price"
                      value={alertPrice}
                      onChange={(e) => setAlertPrice(e.target.value)}
                      type="number"
                      step="0.01"
                    />
                    <Button onClick={handleCreateAlert} disabled={!alertPrice}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </ScrollArea>

          {/* Trading Footer */}
          <div className="p-6 border-t border-border bg-card">
            <div className="space-y-4">
              <div className="flex gap-2">
                <Button
                  variant={orderSide === 'buy' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setOrderSide('buy')}
                  className={orderSide === 'buy' ? 'bg-success hover:bg-success/80 text-white' : ''}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Buy
                </Button>
                <Button
                  variant={orderSide === 'sell' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setOrderSide('sell')}
                  className={orderSide === 'sell' ? 'bg-danger hover:bg-danger/80 text-white' : ''}
                >
                  <Minus className="w-4 h-4 mr-1" />
                  Sell
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Select value={orderType} onValueChange={(value: 'market' | 'limit') => setOrderType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="market">Market</SelectItem>
                    <SelectItem value="limit">Limit</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Quantity"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  type="number"
                />
              </div>

              {orderType === 'limit' && (
                <Input
                  placeholder="Limit price"
                  value={limitPrice}
                  onChange={(e) => setLimitPrice(e.target.value)}
                  type="number"
                  step="0.01"
                />
              )}

              <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <DialogTrigger asChild>
                  <Button 
                    className="w-full" 
                    disabled={!quantity || (orderType === 'limit' && !limitPrice)}
                  >
                    <DollarSign className="w-4 h-4 mr-2" />
                    Place {orderSide.toUpperCase()} Order
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirm Order</DialogTitle>
                    <DialogDescription>
                      Please review your order details before placing.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-3 py-4">
                    <div className="flex justify-between">
                      <span>Symbol:</span>
                      <span className="font-medium">{stockData.symbol}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Side:</span>
                      <span className={`font-medium ${orderSide === 'buy' ? 'text-success' : 'text-danger'}`}>
                        {orderSide.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Quantity:</span>
                      <span className="font-medium">{quantity} shares</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Order Type:</span>
                      <span className="font-medium capitalize">{orderType}</span>
                    </div>
                    {orderType === 'limit' && (
                      <div className="flex justify-between">
                        <span>Limit Price:</span>
                        <span className="font-medium">{formatCurrency(Number(limitPrice))}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-medium">
                      <span>Estimated Total:</span>
                      <span>
                        {formatCurrency(
                          Number(quantity) * (orderType === 'limit' ? Number(limitPrice) : stockData.price)
                        )}
                      </span>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handlePlaceOrder}>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Confirm Order
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </TooltipProvider>
  );
}