/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShoppingBag, ArrowRight } from 'lucide-react';

export default function Header() {
  const currentUtcString = new Date().toISOString();

  return (
    <header className="bg-[#0A0A0A] border-b border-white/10 py-5 px-6 md:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4 sticky top-0 z-50">
      <div className="flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-sm shrink-0">
          <ShoppingBag className="w-5 h-5 stroke-[2.2]" />
        </div>
        <div>
          <h1 className="text-lg md:text-xl font-bold tracking-tight text-white">
            Customer Behavior <span className="text-blue-500">& Sales Analytics</span>
          </h1>
          <p className="text-[10px] text-gray-400 uppercase tracking-widest mt-0.5 font-mono">
            Business Intelligence Dashboard • Retail Insights Suite
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div className="px-3 py-1 bg-blue-500/10 border border-blue-500/35 rounded-full text-blue-400 font-medium text-[11px] select-none">
          Source: In-Memory DB
        </div>
        <div className="px-3 py-1 bg-green-500/10 border border-green-500/35 rounded-full text-green-400 font-medium text-[11px] flex items-center gap-1.5 select-none">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          Status: Live Analysis
        </div>
        <div className="text-gray-500 font-mono text-[11px] ml-1">
          UTC: {currentUtcString.split('T')[0]}
        </div>
      </div>
    </header>
  );
}
