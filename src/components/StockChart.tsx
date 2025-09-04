"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  ChartCandlestick, 
  ChartSpline, 
  ChartBar, 
  ChartArea,
  ChartNoAxesCombined
} from 'lucide-react';
import { toast } from 'sonner';

interface CandlestickData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface Indicator {
  id: string;
  name: string;
  type: 'sma' | 'ema' | 'rsi' | 'bollinger';
  period: number;
  visible: boolean;
  color: string;
  data: Array<{ time: number; value: number | { upper?: number; lower?: number; middle?: number } }>;
}

interface StockChartProps {
  symbol?: string;
  className?: string;
  onDataPointClick?: (data: CandlestickData) => void;
}

const TIME_RANGES = [
  { label: '1D', value: '1D', days: 1 },
  { label: '5D', value: '5D', days: 5 },
  { label: '1M', value: '1M', days: 30 },
  { label: '3M', value: '3M', days: 90 },
  { label: '1Y', value: '1Y', days: 365 },
  { label: 'All', value: 'ALL', days: null }
];

const CHART_TYPES = [
  { label: 'Candlesticks', value: 'candlestick', icon: ChartCandlestick },
  { label: 'Line', value: 'line', icon: ChartSpline },
  { label: 'Area', value: 'area', icon: ChartArea },
  { label: 'Volume', value: 'volume', icon: ChartBar }
];

const INDICATOR_PRESETS = [
  { name: 'SMA(20)', type: 'sma' as const, period: 20 },
  { name: 'SMA(50)', type: 'sma' as const, period: 50 },
  { name: 'EMA(12)', type: 'ema' as const, period: 12 },
  { name: 'EMA(26)', type: 'ema' as const, period: 26 },
  { name: 'RSI(14)', type: 'rsi' as const, period: 14 },
  { name: 'Bollinger Bands', type: 'bollinger' as const, period: 20 }
];

// Mock data generator
const generateMockData = (days: number = 365): CandlestickData[] => {
  const data: CandlestickData[] = [];
  const now = Date.now();
  let price = 100 + Math.random() * 100;
  
  for (let i = days; i >= 0; i--) {
    const time = now - (i * 24 * 60 * 60 * 1000);
    const volatility = 0.02;
    const change = (Math.random() - 0.5) * volatility * price;
    
    const open = price;
    const close = price + change;
    const high = Math.max(open, close) + Math.random() * 0.01 * price;
    const low = Math.min(open, close) - Math.random() * 0.01 * price;
    const volume = Math.floor(Math.random() * 1000000) + 100000;
    
    data.push({ time, open, high, low, close, volume });
    price = close;
  }
  
  return data;
};

// Calculate indicators
const calculateSMA = (data: CandlestickData[], period: number): Array<{ time: number; value: number }> => {
  const result = [];
  for (let i = period - 1; i < data.length; i++) {
    const sum = data.slice(i - period + 1, i + 1).reduce((acc, d) => acc + d.close, 0);
    result.push({ time: data[i].time, value: sum / period });
  }
  return result;
};

const calculateEMA = (data: CandlestickData[], period: number): Array<{ time: number; value: number }> => {
  const result = [];
  const multiplier = 2 / (period + 1);
  let ema = data[0].close;
  
  result.push({ time: data[0].time, value: ema });
  
  for (let i = 1; i < data.length; i++) {
    ema = (data[i].close * multiplier) + (ema * (1 - multiplier));
    result.push({ time: data[i].time, value: ema });
  }
  
  return result;
};

const calculateRSI = (data: CandlestickData[], period: number): Array<{ time: number; value: number }> => {
  const result = [];
  
  for (let i = period; i < data.length; i++) {
    let gains = 0;
    let losses = 0;
    
    for (let j = i - period + 1; j <= i; j++) {
      const change = data[j].close - data[j - 1].close;
      if (change > 0) gains += change;
      else losses -= change;
    }
    
    const avgGain = gains / period;
    const avgLoss = losses / period;
    const rs = avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));
    
    result.push({ time: data[i].time, value: rsi });
  }
  
  return result;
};

export default function StockChart({ symbol = 'AAPL', className, onDataPointClick }: StockChartProps) {
  const [chartData, setChartData] = useState<CandlestickData[]>([]);
  const [selectedRange, setSelectedRange] = useState('1M');
  const [chartType, setChartType] = useState('candlestick');
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [isRealtime, setIsRealtime] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [crosshairData, setCrosshairData] = useState<CandlestickData | null>(null);
  const [crosshairPosition, setCrosshairPosition] = useState<{ x: number; y: number } | null>(null);
  const [selectedIndicator, setSelectedIndicator] = useState<Indicator | null>(null);
  const [customPeriod, setCustomPeriod] = useState(20);
  
  const chartRef = useRef<HTMLDivElement>(null);
  const realtimeInterval = useRef<NodeJS.Timeout>();

  // Load chart data based on selected range
  const loadChartData = useCallback(async (range: string) => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const rangeConfig = TIME_RANGES.find(r => r.value === range);
      const days = rangeConfig?.days || 365;
      const data = generateMockData(days);
      
      setChartData(data);
      
      // Recalculate all indicators
      setIndicators(prev => prev.map(indicator => ({
        ...indicator,
        data: calculateIndicatorData(data, indicator)
      })));
      
    } catch (error) {
      toast.error('Failed to load chart data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Calculate indicator data
  const calculateIndicatorData = (data: CandlestickData[], indicator: Indicator) => {
    switch (indicator.type) {
      case 'sma':
        return calculateSMA(data, indicator.period);
      case 'ema':
        return calculateEMA(data, indicator.period);
      case 'rsi':
        return calculateRSI(data, indicator.period);
      case 'bollinger':
        const sma = calculateSMA(data, indicator.period);
        return sma.map(point => {
          const dataSlice = data.slice(
            Math.max(0, data.findIndex(d => d.time === point.time) - indicator.period + 1),
            data.findIndex(d => d.time === point.time) + 1
          );
          const variance = dataSlice.reduce((acc, d) => acc + Math.pow(d.close - point.value, 2), 0) / indicator.period;
          const stdDev = Math.sqrt(variance);
          return {
            time: point.time,
            value: {
              upper: point.value + (2 * stdDev),
              middle: point.value,
              lower: point.value - (2 * stdDev)
            }
          };
        });
      default:
        return [];
    }
  };

  // Add indicator
  const addIndicator = (preset: typeof INDICATOR_PRESETS[0], customPeriod?: number) => {
    const period = customPeriod || preset.period;
    const id = `${preset.type}-${period}-${Date.now()}`;
    const colors = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))'];
    
    const newIndicator: Indicator = {
      id,
      name: `${preset.name.split('(')[0]}(${period})`,
      type: preset.type,
      period,
      visible: true,
      color: colors[indicators.length % colors.length],
      data: calculateIndicatorData(chartData, { ...preset, period } as Indicator)
    };
    
    setIndicators(prev => [...prev, newIndicator]);
    toast.success(`Added ${newIndicator.name} indicator`);
  };

  // Remove indicator
  const removeIndicator = (id: string) => {
    setIndicators(prev => prev.filter(ind => ind.id !== id));
    toast.success('Indicator removed');
  };

  // Toggle indicator visibility
  const toggleIndicator = (id: string) => {
    setIndicators(prev => prev.map(ind => 
      ind.id === id ? { ...ind, visible: !ind.visible } : ind
    ));
  };

  // Handle mouse move for crosshair
  const handleMouseMove = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (!chartRef.current || chartData.length === 0) return;
    
    const rect = chartRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Calculate which data point based on mouse position
    const dataIndex = Math.floor((x / rect.width) * chartData.length);
    const dataPoint = chartData[Math.max(0, Math.min(dataIndex, chartData.length - 1))];
    
    setCrosshairData(dataPoint);
    setCrosshairPosition({ x, y });
  }, [chartData]);

  // Handle chart click
  const handleChartClick = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (crosshairData && onDataPointClick) {
      onDataPointClick(crosshairData);
    }
  }, [crosshairData, onDataPointClick]);

  // Export functions
  const exportToPNG = useCallback(() => {
    // Simulate export
    toast.success('Chart exported as PNG');
  }, []);

  const exportToCSV = useCallback(() => {
    const csvContent = [
      'Time,Open,High,Low,Close,Volume',
      ...chartData.map(d => 
        `${new Date(d.time).toISOString()},${d.open},${d.high},${d.low},${d.close},${d.volume}`
      )
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${symbol}-${selectedRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast.success('Data exported as CSV');
  }, [chartData, symbol, selectedRange]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey) {
        switch (event.key) {
          case '1':
            event.preventDefault();
            setSelectedRange('1D');
            break;
          case '5':
            event.preventDefault();
            setSelectedRange('5D');
            break;
          case 'm':
            event.preventDefault();
            setSelectedRange('1M');
            break;
          case 'r':
            event.preventDefault();
            setIsRealtime(prev => !prev);
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Realtime data simulation
  useEffect(() => {
    if (isRealtime && chartData.length > 0) {
      realtimeInterval.current = setInterval(() => {
        setChartData(prev => {
          const lastPoint = prev[prev.length - 1];
          const newPrice = lastPoint.close + (Math.random() - 0.5) * 2;
          const newPoint: CandlestickData = {
            time: Date.now(),
            open: lastPoint.close,
            high: Math.max(lastPoint.close, newPrice),
            low: Math.min(lastPoint.close, newPrice),
            close: newPrice,
            volume: Math.floor(Math.random() * 100000) + 50000
          };
          return [...prev.slice(-999), newPoint]; // Keep last 1000 points
        });
      }, 1000);
    } else if (realtimeInterval.current) {
      clearInterval(realtimeInterval.current);
    }

    return () => {
      if (realtimeInterval.current) {
        clearInterval(realtimeInterval.current);
      }
    };
  }, [isRealtime, chartData.length]);

  // Initial data load
  useEffect(() => {
    loadChartData(selectedRange);
  }, [selectedRange, loadChartData]);

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center h-96">
          <div className="text-center space-y-4">
            <ChartNoAxesCombined className="h-12 w-12 mx-auto text-muted-foreground animate-pulse" />
            <p className="text-muted-foreground">Loading chart data...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (chartData.length === 0) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center h-96">
          <div className="text-center space-y-4">
            <ChartNoAxesCombined className="h-12 w-12 mx-auto text-muted-foreground" />
            <div>
              <p className="text-lg font-medium">No chart data available</p>
              <p className="text-muted-foreground">Search for a symbol to view its chart</p>
            </div>
            <Button onClick={() => loadChartData(selectedRange)}>
              Retry Loading
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <TooltipProvider>
      <Card className={className}>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div>
                <h3 className="text-lg font-semibold">{symbol}</h3>
                <p className="text-sm text-muted-foreground">
                  {chartData.length > 0 && (
                    <>
                      ${chartData[chartData.length - 1]?.close.toFixed(2)}
                      <span className={`ml-2 ${
                        chartData[chartData.length - 1]?.close > chartData[chartData.length - 1]?.open 
                          ? 'text-success' 
                          : 'text-danger'
                      }`}>
                        {chartData[chartData.length - 1]?.close > chartData[chartData.length - 1]?.open ? '+' : ''}
                        {((chartData[chartData.length - 1]?.close - chartData[chartData.length - 1]?.open) / chartData[chartData.length - 1]?.open * 100).toFixed(2)}%
                      </span>
                    </>
                  )}
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                <Label htmlFor="realtime">Realtime</Label>
                <Switch
                  id="realtime"
                  checked={isRealtime}
                  onCheckedChange={setIsRealtime}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Time Range Selector */}
              <div className="flex rounded-lg border bg-muted/50 p-1">
                {TIME_RANGES.map((range) => (
                  <Button
                    key={range.value}
                    variant={selectedRange === range.value ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setSelectedRange(range.value)}
                    className="h-7 px-3"
                  >
                    {range.label}
                  </Button>
                ))}
              </div>

              {/* Chart Type Selector */}
              <Select value={chartType} onValueChange={setChartType}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHART_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center gap-2">
                        <type.icon className="h-4 w-4" />
                        {type.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Export Buttons */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="sm" onClick={exportToPNG}>
                    PNG
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Export as PNG</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="sm" onClick={exportToCSV}>
                    CSV
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Export as CSV</TooltipContent>
              </Tooltip>
            </div>
          </div>

          {/* Indicators */}
          <div className="flex flex-wrap items-center gap-2">
            <Select onValueChange={(value) => {
              const preset = INDICATOR_PRESETS.find(p => p.name === value);
              if (preset) addIndicator(preset);
            }}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Add Indicator" />
              </SelectTrigger>
              <SelectContent>
                {INDICATOR_PRESETS.map((preset) => (
                  <SelectItem key={preset.name} value={preset.name}>
                    {preset.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {indicators.map((indicator) => (
              <Badge
                key={indicator.id}
                variant={indicator.visible ? "default" : "secondary"}
                className="cursor-pointer select-none"
                style={{ borderColor: indicator.color }}
              >
                <span onClick={() => toggleIndicator(indicator.id)}>
                  {indicator.name}
                </span>
                <button
                  onClick={() => removeIndicator(indicator.id)}
                  className="ml-2 hover:text-destructive"
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>
        </CardHeader>

        <CardContent>
          <div className="relative">
            {/* Chart Area */}
            <div
              ref={chartRef}
              className="relative h-96 bg-surface-1/50 rounded-lg border cursor-crosshair overflow-hidden"
              onMouseMove={handleMouseMove}
              onMouseLeave={() => {
                setCrosshairData(null);
                setCrosshairPosition(null);
              }}
              onClick={handleChartClick}
            >
              {/* Simplified Chart Visualization */}
              <div className="absolute inset-0 p-4">
                <svg className="w-full h-full">
                  {/* Grid Lines */}
                  <defs>
                    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="hsl(var(--border))" strokeWidth="0.5" opacity="0.3"/>
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                  
                  {/* Price Line */}
                  {chartData.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="hsl(var(--primary))"
                      strokeWidth="2"
                      points={chartData.map((d, i) => {
                        const x = (i / (chartData.length - 1)) * 100;
                        const minPrice = Math.min(...chartData.map(d => d.low));
                        const maxPrice = Math.max(...chartData.map(d => d.high));
                        const y = 100 - ((d.close - minPrice) / (maxPrice - minPrice)) * 80 - 10;
                        return `${x}%,${y}%`;
                      }).join(' ')}
                    />
                  )}
                  
                  {/* Indicator Lines */}
                  {indicators.filter(ind => ind.visible).map((indicator) => (
                    <polyline
                      key={indicator.id}
                      fill="none"
                      stroke={indicator.color}
                      strokeWidth="1.5"
                      opacity="0.8"
                      points={indicator.data.map((d, i) => {
                        const dataIndex = chartData.findIndex(cd => cd.time === d.time);
                        if (dataIndex === -1) return '';
                        const x = (dataIndex / (chartData.length - 1)) * 100;
                        const value = typeof d.value === 'number' ? d.value : (d.value as any).middle || 0;
                        const minPrice = Math.min(...chartData.map(d => d.low));
                        const maxPrice = Math.max(...chartData.map(d => d.high));
                        const y = 100 - ((value - minPrice) / (maxPrice - minPrice)) * 80 - 10;
                        return `${x}%,${y}%`;
                      }).filter(p => p).join(' ')}
                    />
                  ))}
                </svg>
                
                {/* Crosshair */}
                {crosshairPosition && (
                  <>
                    <div
                      className="absolute top-0 bottom-0 w-px bg-muted-foreground/50"
                      style={{ left: crosshairPosition.x }}
                    />
                    <div
                      className="absolute left-0 right-0 h-px bg-muted-foreground/50"
                      style={{ top: crosshairPosition.y }}
                    />
                  </>
                )}
              </div>
            </div>

            {/* Crosshair Tooltip */}
            {crosshairData && crosshairPosition && (
              <div
                className="absolute z-10 bg-popover border rounded-lg p-3 shadow-lg min-w-48"
                style={{
                  left: Math.min(crosshairPosition.x + 10, chartRef.current?.clientWidth || 0 - 200),
                  top: Math.max(crosshairPosition.y - 10, 0)
                }}
              >
                <div className="text-sm space-y-1">
                  <div className="font-medium">
                    {new Date(crosshairData.time).toLocaleDateString()}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>Open: ${crosshairData.open.toFixed(2)}</div>
                    <div>High: ${crosshairData.high.toFixed(2)}</div>
                    <div>Low: ${crosshairData.low.toFixed(2)}</div>
                    <div>Close: ${crosshairData.close.toFixed(2)}</div>
                  </div>
                  <div className="text-xs border-t pt-1">
                    Volume: {crosshairData.volume.toLocaleString()}
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>

        {/* Indicator Settings Dialog */}
        <Dialog open={!!selectedIndicator} onOpenChange={() => setSelectedIndicator(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Indicator Settings</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="period">Period</Label>
                <Input
                  id="period"
                  type="number"
                  value={customPeriod}
                  onChange={(e) => setCustomPeriod(parseInt(e.target.value))}
                  min="1"
                  max="200"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setSelectedIndicator(null)}>
                  Cancel
                </Button>
                <Button onClick={() => {
                  // Apply settings logic here
                  setSelectedIndicator(null);
                }}>
                  Apply
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </Card>
    </TooltipProvider>
  );
}