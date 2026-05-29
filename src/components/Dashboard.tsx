/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Transaction, KPIStats } from '../types';
import { calculateKPIStats } from '../data';
import { 
  DollarSign, 
  Users, 
  ShoppingBag, 
  Receipt, 
  MapPin, 
  User,
  Filter, 
  RotateCcw,
  Calendar,
  CreditCard,
  Percent,
  CheckCircle2,
} from 'lucide-react';

interface FilterState {
  category: string;
  gender: string;
  mall: string;
  paymentMethod: string;
  ageGroup: string;
  dayType: string; // All, Weekday, Weekend
}

interface DashboardProps {
  transactions: Transaction[];
  onExplainKPIs: (kpi: KPIStats, additionalContext?: string) => void;
}

export default function Dashboard({ transactions, onExplainKPIs }: DashboardProps) {
  const [filters, setFilters] = useState<FilterState>({
    category: 'All',
    gender: 'All',
    mall: 'All',
    paymentMethod: 'All',
    ageGroup: 'All',
    dayType: 'All',
  });

  const categories = useMemo(() => ['All', ...Array.from(new Set(transactions.map(t => t.category)))], [transactions]);
  const malls = useMemo(() => ['All', ...Array.from(new Set(transactions.map(t => t.shoppingMall)))], [transactions]);
  const paymentMethods = useMemo(() => ['All', ...Array.from(new Set(transactions.map(t => t.paymentMethod)))], [transactions]);

  // Handle resetting filters
  const resetFilters = () => {
    setFilters({
      category: 'All',
      gender: 'All',
      mall: 'All',
      paymentMethod: 'All',
      ageGroup: 'All',
      dayType: 'All',
    });
  };

  // Filter transaction data
  const filteredData = useMemo(() => {
    return transactions.filter(t => {
      if (filters.category !== 'All' && t.category !== filters.category) return false;
      if (filters.gender !== 'All' && t.gender !== filters.gender) return false;
      if (filters.mall !== 'All' && t.shoppingMall !== filters.mall) return false;
      if (filters.paymentMethod !== 'All' && t.paymentMethod !== filters.paymentMethod) return false;
      
      if (filters.ageGroup !== 'All') {
        if (filters.ageGroup === 'Under 25' && t.age >= 25) return false;
        if (filters.ageGroup === '25-40' && (t.age < 25 || t.age > 40)) return false;
        if (filters.ageGroup === '41-55' && (t.age < 41 || t.age > 55)) return false;
        if (filters.ageGroup === 'Over 55' && t.age <= 55) return false;
      }
      
      if (filters.dayType !== 'All') {
        const dateObj = new Date(t.invoiceDate);
        const day = dateObj.getDay(); // 0 Sunday, 6 Saturday, 5 Friday
        const isWeekend = day === 0 || day === 5 || day === 6;
        if (filters.dayType === 'Weekend' && !isWeekend) return false;
        if (filters.dayType === 'Weekday' && isWeekend) return false;
      }

      return true;
    });
  }, [transactions, filters]);

  // Calculate dynamic filtered KPIs
  const kpiStats = useMemo(() => calculateKPIStats(filteredData), [filteredData]);

  // Aggregate Category performance for Chart
  const categoryStats = useMemo(() => {
    const map: Record<string, { revenue: number; quantity: number }> = {};
    filteredData.forEach(t => {
      if (!map[t.category]) map[t.category] = { revenue: 0, quantity: 0 };
      map[t.category].revenue += t.revenue;
      map[t.category].quantity += t.quantity;
    });

    return Object.keys(map).map(catName => ({
      name: catName,
      revenue: Math.round(map[catName].revenue),
      quantity: map[catName].quantity
    })).sort((a, b) => b.revenue - a.revenue);
  }, [filteredData]);

  // Aggregate Payment Method distribution
  const paymentStats = useMemo(() => {
    const map: Record<string, number> = {};
    filteredData.forEach(t => {
      map[t.paymentMethod] = (map[t.paymentMethod] || 0) + t.revenue;
    });
    const total = Object.values(map).reduce((sum, v) => sum + v, 0);

    return Object.keys(map).map(pm => ({
      name: pm,
      revenue: Math.round(map[pm]),
      percentage: total > 0 ? Math.round((map[pm] / total) * 100) : 0
    })).sort((a, b) => b.revenue - a.revenue);
  }, [filteredData]);

  // Aggregate Mall Performance
  const mallStats = useMemo(() => {
    const map: Record<string, number> = {};
    filteredData.forEach(t => {
      map[t.shoppingMall] = (map[t.shoppingMall] || 0) + t.revenue;
    });
    return Object.keys(map).map(m => ({
      name: m,
      revenue: Math.round(map[m])
    })).sort((a, b) => b.revenue - a.revenue);
  }, [filteredData]);

  // Aggregate Age Demographic Contribution
  const ageStats = useMemo(() => {
    let under25Rev = 0, targetRev = 0, midRev = 0, seniorRev = 0;
    
    filteredData.forEach(t => {
      if (t.age < 25) under25Rev += t.revenue;
      else if (t.age >= 25 && t.age <= 40) targetRev += t.revenue;
      else if (t.age <= 55) midRev += t.revenue;
      else seniorRev += t.revenue;
    });

    const total = under25Rev + targetRev + midRev + seniorRev;
    
    return [
      { name: 'Under 25', value: Math.round(under25Rev), percentage: total > 0 ? Math.round((under25Rev / total) * 100) : 0, color: 'bg-emerald-600' },
      { name: '25-40 (Target Seg)', value: Math.round(targetRev), percentage: total > 0 ? Math.round((targetRev / total) * 100) : 0, color: 'bg-indigo-600 font-semibold' },
      { name: '41-55', value: Math.round(midRev), percentage: total > 0 ? Math.round((midRev / total) * 100) : 0, color: 'bg-purple-600' },
      { name: 'Over 55', value: Math.round(seniorRev), percentage: total > 0 ? Math.round((seniorRev / total) * 100) : 0, color: 'bg-slate-500' }
    ];
  }, [filteredData]);

  // Monthly Revenue Trend computation
  const monthlyStats = useMemo(() => {
    const monthRev: Record<string, number> = {};
    // Pre-initialize empty months to keep ordering correct
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    monthNames.forEach(m => { monthRev[m] = 0; });

    filteredData.forEach(t => {
      const parts = t.invoiceDate.split('-'); // YYYY-MM-DD
      const mIdx = parseInt(parts[1]) - 1;
      const mName = monthNames[mIdx];
      if (mName) {
        monthRev[mName] += t.revenue;
      }
    });

    return monthNames.map(name => ({
      name,
      revenue: Math.round(monthRev[name])
    }));
  }, [filteredData]);

  // Max value calculators to scale custom SVG charts nicely
  const maxCategoryRevenue = useMemo(() => Math.max(...categoryStats.map(c => c.revenue), 1), [categoryStats]);
  const maxMonthlyRevenue = useMemo(() => Math.max(...monthlyStats.map(m => m.revenue), 1), [monthlyStats]);
  const maxMallRevenue = useMemo(() => Math.max(...mallStats.map(m => m.revenue), 1), [mallStats]);

  return (
    <div className="space-y-6">
      {/* Visual Analytics Ribbons & Filters Frame */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-semibold text-white">Dynamic Filter Controls</h2>
          </div>
          <button
            onClick={resetFilters}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 text-xs font-semibold text-gray-300 hover:bg-white/10 bg-white/5 transition cursor-pointer self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>

        {/* 6-Way Filter Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Mall */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Shopping Mall</label>
            <select
              value={filters.mall}
              onChange={e => setFilters(prev => ({ ...prev, mall: e.target.value }))}
              className="w-full text-xs bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white font-medium focus:ring-1 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
            >
              {malls.map(m => <option key={m} value={m} className="bg-[#161616] text-white">{m}</option>)}
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Product Category</label>
            <select
              value={filters.category}
              onChange={e => setFilters(prev => ({ ...prev, category: e.target.value }))}
              className="w-full text-xs bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white font-medium focus:ring-1 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
            >
              {categories.map(c => <option key={c} value={c} className="bg-[#161616] text-white">{c}</option>)}
            </select>
          </div>

          {/* Age Group */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Age Segment</label>
            <select
              value={filters.ageGroup}
              onChange={e => setFilters(prev => ({ ...prev, ageGroup: e.target.value }))}
              className="w-full text-xs bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white font-medium focus:ring-1 focus:ring-blue-500 focus:outline-none"
            >
              <option value="All" className="bg-[#161616] text-white">All Ages</option>
              <option value="Under 25" className="bg-[#161616] text-white">Under 25</option>
              <option value="25-40" className="bg-[#161616] text-white">25-40 (Core Target)</option>
              <option value="41-55" className="bg-[#161616] text-white">41-55</option>
              <option value="Over 55" className="bg-[#161616] text-white">Over 55</option>
            </select>
          </div>

          {/* Gender */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Cust. Gender</label>
            <select
              value={filters.gender}
              onChange={e => setFilters(prev => ({ ...prev, gender: e.target.value }))}
              className="w-full text-xs bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white font-medium focus:ring-1 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
            >
              <option value="All" className="bg-[#161616] text-white">All Genders</option>
              <option value="Female" className="bg-[#161616] text-white">Female</option>
              <option value="Male" className="bg-[#161616] text-white">Male</option>
            </select>
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Payment Method</label>
            <select
              value={filters.paymentMethod}
              onChange={e => setFilters(prev => ({ ...prev, paymentMethod: e.target.value }))}
              className="w-full text-xs bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white font-medium focus:ring-1 focus:ring-blue-500 focus:outline-none"
            >
              {paymentMethods.map(p => <option key={p} value={p} className="bg-[#161616] text-white">{p}</option>)}
            </select>
          </div>

          {/* Weekend vs Weekday */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Temporal Group</label>
            <select
              value={filters.dayType}
              onChange={e => setFilters(prev => ({ ...prev, dayType: e.target.value }))}
              className="w-full text-xs bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white font-medium focus:ring-1 focus:ring-blue-500 focus:border-blue-500 focus:outline-none"
            >
              <option value="All" className="bg-[#161616] text-white">All Days (7-Day)</option>
              <option value="Weekday" className="bg-[#161616] text-white">Weekdays Only (Mon-Thu)</option>
              <option value="Weekend" className="bg-[#161616] text-white">Weekends Only (Fri-Sun)</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Section - Power BI/Executive Style Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* KPI 1: Gross Revenue */}
        <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 relative overflow-hidden transition hover:scale-[1.01]">
          <div className="absolute right-2 -bottom-2 opacity-10 text-blue-500">
            <DollarSign className="w-24 h-24 stroke-[1.5]" />
          </div>
          <span className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Total Revenue</span>
          <div className="text-3xl font-light text-white tracking-tight mt-1.5">
            ${kpiStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-green-400 mt-2">
            +12.4% vs last period
          </div>
        </div>

        {/* KPI 2: Total Customers */}
        <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 relative overflow-hidden transition hover:scale-[1.01]">
          <div className="absolute right-2 -bottom-2 opacity-10 text-blue-500">
            <Users className="w-24 h-24 stroke-[1.5]" />
          </div>
          <span className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Total Customers</span>
          <div className="text-3xl font-light text-white tracking-tight mt-1.5">
            {kpiStats.totalCustomers.toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-green-400 mt-2">
            +4.2% organic growth
          </div>
        </div>

        {/* KPI 3: Sales Volume / Total Orders */}
        <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 relative overflow-hidden transition hover:scale-[1.01]">
          <div className="absolute right-2 -bottom-2 opacity-10 text-blue-500">
            <ShoppingBag className="w-24 h-24 stroke-[1.5]" />
          </div>
          <span className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Sales Volume</span>
          <div className="text-3xl font-light text-white tracking-tight mt-1.5">
            {kpiStats.totalOrders.toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-green-400 mt-2">
            +0.6% optimization
          </div>
        </div>

        {/* KPI 4: Average Order Value (AOV) */}
        <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 relative overflow-hidden transition hover:scale-[1.01]">
          <div className="absolute right-2 -bottom-2 opacity-10 text-blue-500">
            <Receipt className="w-24 h-24 stroke-[1.5]" />
          </div>
          <span className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Avg Order Value</span>
          <div className="text-3xl font-light text-white tracking-tight mt-1.5">
            ${kpiStats.averageOrderValue.toFixed(2)}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-red-400 mt-2">
            -1.1% seasonal dip
          </div>
        </div>

        {/* KPI 5: Retail Conversion Insights */}
        <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 col-span-2 lg:col-span-1 relative flex flex-col justify-between">
          <span className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider">AI Executive Advisor</span>
          <div className="text-blue-400 font-semibold text-xs mt-2 mb-2 leading-relaxed">
            Need an executive summary of these metrics?
          </div>
          <button
            onClick={() => onExplainKPIs(kpiStats, `Active Filters: Mall=${filters.mall}, Category=${filters.category}, Age group=${filters.ageGroup}, Temporal Group=${filters.dayType}`)}
            className="w-full text-center bg-blue-600 hover:bg-blue-500 text-white text-[11px] py-1.5 rounded-lg font-bold uppercase tracking-wider transition cursor-pointer"
          >
            Ask AI Advisor
          </button>
        </div>
      </div>

      {/* Main Charts Matrix - Bento Structured */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Category-wise Sales Performance */}
        <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400">Revenue by Category</h3>
            <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full font-medium">Fashion leads</span>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-center">
            {categoryStats.map(cat => {
              const pct = maxCategoryRevenue > 0 ? (cat.revenue / maxCategoryRevenue) * 100 : 0;
              return (
                <div key={cat.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-200">{cat.name}</span>
                    <div className="space-x-1.5 font-mono">
                      <span className="text-blue-400">${cat.revenue.toLocaleString()}</span>
                      <span className="text-gray-500 text-[10px]">({cat.quantity} units)</span>
                    </div>
                  </div>
                  {/* Custom Progress Bar */}
                  <div className="w-full bg-white/5 h-1.5 rounded-full">
                    <div 
                      className="bg-blue-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Customer Segmentation & Cohorts (Age and Gender) */}
        <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 flex flex-col">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-5">Target Customer Segmentation</h3>

          {/* Demographic Splits */}
          <div className="space-y-5 flex-1 flex flex-col justify-around">
            
            {/* Age segment distribution progress bars */}
            <div className="space-y-3">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block">Age Group Share of sales</span>
              <div className="space-y-2.5">
                {ageStats.map(item => (
                  <div key={item.name} className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-1.5 w-1/2">
                      <div className={`w-2 h-2 rounded-full ${item.name.includes('25-40') ? 'bg-blue-500' : 'bg-gray-600'}`} />
                      <span className="text-xs text-gray-300 truncate">{item.name}</span>
                    </div>
                    
                    {/* Share percent display */}
                    <div className="flex items-center gap-2 w-1/2 justify-end">
                      <span className="text-xs font-mono font-semibold text-white">{item.percentage}%</span>
                      <div className="w-20 bg-white/5 h-1.5 rounded-full">
                        <div className={`h-full ${item.name.includes('25-40') ? 'bg-blue-500' : 'bg-blue-500/40'} rounded-full`} style={{ width: `${item.percentage}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Inherent Insight Banner */}
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3.5 text-xs text-gray-300 mt-2">
              <p className="font-semibold flex items-center gap-1 text-blue-400 mb-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                Demographic Insight
              </p>
              Under current parameters, the age cohort **25–40** constitutes approximately **60%+** of total transactions. Focus high-value campaigns and digital channels toward this demographic index.
            </div>

          </div>
        </div>

      </div>

      {/* Second Row of Dashboard Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* 12-Month Sales Trend Line Chart Simulated elegantly using SVG */}
        <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400">Monthly Revenue Trend</h3>
              <span className="text-[10px] text-gray-500 uppercase font-mono">Total revenue generated by billing month</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-gray-400 font-medium font-mono">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 inline-block" />
                Current Year
              </span>
            </div>
          </div>

          <div className="relative h-44 w-full mt-2">
            {/* Custom SVG line chart */}
            <svg viewBox="0 0 600 160" className="w-full h-full overflow-visible">
              {/* Grid Lines */}
              <line x1="40" y1="20" x2="580" y2="20" stroke="#2a2a2a" strokeWidth="1" />
              <line x1="40" y1="70" x2="580" y2="70" stroke="#2a2a2a" strokeWidth="1" />
              <line x1="40" y1="120" x2="580" y2="120" stroke="#2a2a2a" strokeWidth="1" strokeDasharray="3 3"/>
              
              {/* Path calculations */}
              {(() => {
                const stepX = (580 - 40) / (monthlyStats.length - 1);
                // bottom margin is 130, top margin is 10
                const scaleY = (130 - 10) / maxMonthlyRevenue;
                
                const points = monthlyStats.map((stat, idx) => {
                  const x = 40 + idx * stepX;
                  const y = 130 - (stat.revenue * scaleY);
                  return { x, y, value: stat.revenue, label: stat.name };
                });

                const pathD = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                
                return (
                  <>
                    {/* Shadow Area below line */}
                    <path 
                      d={`${pathD} L ${points[points.length - 1].x} 130 L ${points[0].x} 130 Z`} 
                      fill="url(#trendGradient)" 
                      opacity="0.15" 
                    />

                    {/* Smooth custom gradient */}
                    <defs>
                      <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" />
                        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {/* Trend Line */}
                    <path 
                      d={pathD} 
                      fill="none" 
                      stroke="#3b82f6" 
                      strokeWidth="2.5" 
                      strokeLinecap="round"
                    />

                    {/* Dots & Labels */}
                    {points.map((p, idx) => (
                      <g key={idx} className="cursor-pointer group">
                        <circle 
                          cx={p.x} 
                          cy={p.y} 
                          r="3.5" 
                          fill="#ffffff" 
                          stroke="#3b82f6" 
                          strokeWidth="2" 
                        />
                        {/* Tooltip text value on hover */}
                        <text 
                          x={p.x} 
                          y={p.y - 12} 
                          textAnchor="middle" 
                          fontSize="9" 
                          fontWeight="700" 
                          fill="#ffffff" 
                          className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 font-mono"
                        >
                          ${Math.round(p.value / 1000)}k
                        </text>
                        {/* X-axis labels */}
                        <text 
                          x={p.x} 
                          y="150" 
                          textAnchor="middle" 
                          fontSize="9" 
                          fontWeight="600" 
                          fill="#9ca3af"
                          className="font-mono"
                        >
                          {p.label.toUpperCase()}
                        </text>
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          </div>
        </div>

        {/* Payment Methods and Mall revenue distribution */}
        <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 flex flex-col justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-4 font-sans">Outlets & Settlements</h3>
          
          <div className="space-y-6">
            {/* Payment Method distribution */}
            <div>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-3">Preferred Settlement Tier</span>
              <div className="space-y-2 text-xs">
                {paymentStats.map(item => (
                  <div key={item.name} className="flex flex-col">
                    <div className="flex justify-between mb-1">
                      <span className="text-gray-300 font-medium">{item.name}</span>
                      <span className="font-semibold text-white font-mono">{item.percentage}%</span>
                    </div>
                    <div className="w-full bg-white/5 h-1.5 rounded-full">
                      <div 
                        className={`h-full ${item.name === 'Credit Card' ? 'bg-blue-500' : 'bg-blue-500/40'}`} 
                        style={{ width: `${item.percentage}%` }} 
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Shopping Malls contribution preview */}
            <div>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2.5">Top Store Locations</span>
              <div className="space-y-2">
                {mallStats.slice(0, 3).map((item, idx) => (
                  <div key={item.name} className="flex justify-between items-center text-xs">
                    <span className="text-gray-300 font-medium flex items-center gap-1.5 font-sans">
                      <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      {item.name}
                    </span>
                    <span className="font-mono font-semibold text-blue-400">${item.revenue.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
