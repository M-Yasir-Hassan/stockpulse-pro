"use client";

import React from 'react';

interface LiveTickerProps {
  className?: string;
  onTickerSelect?: (symbol: string) => void;
}

export default function LiveTicker({
  className = '',
  onTickerSelect,
}: LiveTickerProps) {
  const staticTickers = [
    { symbol: 'AAPL', name: 'Apple Inc.', price: 150.25, change: 2.5, changePercent: 1.69 },
    { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 2800.75, change: -15.25, changePercent: -0.54 },
    { symbol: 'MSFT', name: 'Microsoft Corp.', price: 340.80, change: 8.20, changePercent: 2.47 },
    { symbol: 'TSLA', name: 'Tesla Inc.', price: 220.45, change: -5.30, changePercent: -2.35 },
  ];
  
  return (
    <div className={`bg-gray-900/50 border-b border-gray-800 ${className}`}>
      <div className="container mx-auto">
        <div className="flex items-center gap-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm font-medium text-green-500">Live</span>
          </div>
          
          <div className="flex-1 overflow-x-auto">
            <div className="flex gap-3" style={{ minWidth: 'max-content' }}>
              {staticTickers.map((ticker) => {
                const isPositive = ticker.change >= 0;
                return (
                  <div
                    key={ticker.symbol}
                    className="flex-shrink-0 p-3 cursor-pointer bg-gray-800/50 border border-gray-700 rounded hover:bg-gray-800"
                    onClick={() => onTickerSelect?.(ticker.symbol)}
                  >
                    <div className="flex items-center gap-3">
                      <div>
                        <div className="font-medium text-sm text-white">
                          {ticker.symbol}
                        </div>
                        <div className="text-xs text-gray-400">
                          {ticker.name}
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className="font-medium text-sm text-white">
                          ${ticker.price.toFixed(2)}
                        </div>
                        <div className={`text-xs ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                          {isPositive ? '+' : ''}{ticker.changePercent.toFixed(2)}%
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}