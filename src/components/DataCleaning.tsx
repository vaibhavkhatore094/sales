/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Shuffle, 
  Trash2, 
  Wand2, 
  CheckCircle, 
  AlertTriangle, 
  RefreshCcw, 
  Calendar,
  FileCheck,
  ChevronRight,
  Database
} from 'lucide-react';

interface DataCleaningProps {
  rawData: any[];
  cleanData: any[];
  onFinishCleaning: () => void;
}

export default function DataCleaning({ rawData, cleanData, onFinishCleaning }: DataCleaningProps) {
  const [cleaningSteps, setCleaningSteps] = useState({
    dedup: false,
    formatting: false,
    missingValues: false,
    calculatedFields: false
  });

  const [activeTab, setActiveTab] = useState<'raw' | 'cleaned'>('raw');

  // Triggering discrete visual cleaning steps
  const applyDeduplication = () => setCleaningSteps(prev => ({ ...prev, dedup: true }));
  const applyFormatting = () => setCleaningSteps(prev => ({ ...prev, formatting: true }));
  const applyMissingValues = () => setCleaningSteps(prev => ({ ...prev, missingValues: true }));
  const applyCalculatedFields = () => setCleaningSteps(prev => ({ ...prev, calculatedFields: true }));

  const resetPipeline = () => {
    setCleaningSteps({
      dedup: false,
      formatting: false,
      missingValues: false,
      calculatedFields: false
    });
    setActiveTab('raw');
  };

  const cleanProgress = Object.values(cleaningSteps).filter(Boolean).length * 25;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* Pipeline Controls Panel */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 shadow-sm lg:col-span-4 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Shuffle className="w-4 h-4 text-blue-400" />
            <h3 className="font-semibold text-white text-sm">ETL Pipeline Console</h3>
          </div>
          
          <button 
            onClick={resetPipeline}
            className="text-[10px] text-gray-450 hover:text-blue-400 flex items-center gap-0.5 cursor-pointer font-medium"
          >
            <RefreshCcw className="w-3 h-3" />
            Reset Data
          </button>
        </div>

        <p className="text-xs text-gray-400 leading-relaxed">
          Python-inspired retail cleaning pipeline. Turn uncleaned transaction files into standardized schemas ready for relational query processors.
        </p>

        {/* Progress Display */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-gray-300">Database Quality score</span>
            <span className="text-blue-400 font-mono">{cleanProgress}% Ready</span>
          </div>
          <div className="w-full bg-white/5 h-3.5 rounded-full overflow-hidden border border-white/5">
            <div 
              className={`h-full transition-all duration-300 ${cleanProgress === 100 ? 'bg-emerald-500' : 'bg-blue-600'}`}
              style={{ width: `${cleanProgress}%` }}
            />
          </div>
        </div>

        {/* Pipeline Iterative Buttons */}
        <div className="space-y-3">
          
          {/* Step 1: Deduplication */}
          <button
            disabled={cleaningSteps.dedup}
            onClick={applyDeduplication}
            className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-4 cursor-pointer select-none ${
              cleaningSteps.dedup 
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-250 opacity-90' 
                : 'bg-white/5 hover:bg-white/10 border-white/5 text-gray-300'
            }`}
          >
            <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${cleaningSteps.dedup ? 'bg-emerald-600 text-white' : 'bg-white/5 text-gray-400'}`}>
              <Trash2 className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="text-white">1. Deduplicate Transactions</span>
                {cleaningSteps.dedup && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 inline shrink-0" />}
              </div>
              <p className="text-[10px] text-gray-400 mt-1">
                Removes identical rows where duplicate invoices were printed.
              </p>
            </div>
          </button>

          {/* Step 2: Missing Values Imputation */}
          <button
            disabled={cleaningSteps.missingValues}
            onClick={applyMissingValues}
            className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-4 cursor-pointer select-none ${
              cleaningSteps.missingValues 
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-250 opacity-90' 
                : 'bg-white/5 hover:bg-white/10 border-white/5 text-gray-300'
            }`}
          >
            <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${cleaningSteps.missingValues ? 'bg-emerald-600 text-white' : 'bg-white/5 text-gray-400'}`}>
              <Wand2 className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="text-white">2. Resolve Missing Values</span>
                {cleaningSteps.missingValues && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 inline shrink-0" />}
              </div>
              <p className="text-[10px] text-gray-400 mt-1">
                Imputes blank cells in "Gender" or flags placeholder voids correctly.
              </p>
            </div>
          </button>

          {/* Step 3: Type and Format Correction */}
          <button
            disabled={cleaningSteps.formatting}
            onClick={applyFormatting}
            className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-4 cursor-pointer select-none ${
              cleaningSteps.formatting 
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-250 opacity-90' 
                : 'bg-white/5 hover:bg-white/10 border-white/5 text-gray-300'
            }`}
          >
            <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${cleaningSteps.formatting ? 'bg-emerald-600 text-white' : 'bg-white/5 text-gray-400'}`}>
              <Calendar className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="text-white">3. Correct Types & Formats</span>
                {cleaningSteps.formatting && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 inline shrink-0" />}
              </div>
              <p className="text-[10px] text-gray-400 mt-1">
                Standardizes date representations to ISO 8601 string sequences (YYYY-MM-DD).
              </p>
            </div>
          </button>

          {/* Step 4: Computed Calculated Fields */}
          <button
            disabled={cleaningSteps.calculatedFields}
            onClick={applyCalculatedFields}
            className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-4 cursor-pointer select-none ${
              cleaningSteps.calculatedFields 
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-250 opacity-90' 
                : 'bg-white/5 hover:bg-white/10 border-white/5 text-gray-300'
            }`}
          >
            <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${cleaningSteps.calculatedFields ? 'bg-emerald-600 text-white' : 'bg-white/5 text-gray-400'}`}>
              <FileCheck className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="text-white">4. Calculate Revenue Metrics</span>
                {cleaningSteps.calculatedFields && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 inline shrink-0" />}
              </div>
              <p className="text-[10px] text-gray-400 mt-1">
                Generates <code className="bg-black/30 px-1 py-0.5 text-[9px] rounded font-mono text-blue-400 border border-white/5">Revenue = Price * Quantity</code> explicitly.
              </p>
            </div>
          </button>

        </div>

        {/* Finish pipeline banner */}
        {cleanProgress === 100 && (
          <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl font-sans">
            <span className="text-emerald-400 text-xs font-bold block mb-1">Pipeline Success</span>
            <p className="text-[10px] text-gray-300 leading-normal mb-2.5">
              The dataset is officially clean and verified for relational database queries! Proceed to Dashboard exploration or writing custom queries in SQL Lab.
            </p>
            <button
              onClick={onFinishCleaning}
              className="w-full text-center bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs py-1.5 rounded-lg cursor-pointer transition flex items-center justify-center gap-1"
            >
              Examine Active Database Dashboard
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

      </div>

      {/* Database Schema Viewer Frame */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 shadow-sm lg:col-span-8 flex flex-col space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-blue-400" />
            <h4 className="font-semibold text-white text-xs uppercase tracking-wider">Active Table Inspection Console</h4>
          </div>

          <div className="flex bg-black/30 border border-white/10 rounded-lg overflow-hidden shrink-0">
            <button
              onClick={() => setActiveTab('raw')}
              className={`px-3 py-1 font-semibold text-[11px] cursor-pointer transition ${
                activeTab === 'raw' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Raw Input File
            </button>
            <button
              onClick={() => setActiveTab('cleaned')}
              className={`px-3 py-1 font-semibold text-[11px] cursor-pointer transition ${
                activeTab === 'cleaned' 
                  ? 'bg-blue-600 text-white' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Clean Standardized Database
            </button>
          </div>
        </div>

        {/* Tab content */}
        {activeTab === 'raw' ? (
          <div className="space-y-3 flex-1 flex flex-col justify-between">
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3.5 text-xs text-red-200 flex items-start gap-2 font-sans">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-white">Raw File Warnings Detected:</span>
                <p className="text-[10px] text-gray-300 mt-1 leading-normal">
                  Identical multi-invoiced lines exist, blank cell voids exist inside "Gender" columns, mall strings contain mismatched casing like <code className="bg-black/30 text-red-400 px-1 py-0.5 font-mono border border-white/5">ISTINYE PARK</code>, and billing dates contain raw slash format styles.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-white/5 rounded-xl flex-1">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-black/40 border-b border-white/10 text-gray-400 font-bold text-[10px] uppercase">
                    <th className="px-3.5 py-2 font-mono">Invoice No</th>
                    <th className="px-3.5 py-2 font-mono">Gender</th>
                    <th className="px-3.5 py-2 font-mono">Shopping Mall</th>
                    <th className="px-3.5 py-2 font-mono">Invoice Date</th>
                    <th className="px-3.5 py-2 font-mono">Raw State Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {rawData.slice(0, 8).map((r, idx) => {
                    const idxDup = idx === 1; // mock duplicate label
                    const idxGenderMissing = idx === 3;
                    const idxDateSlash = idx % 2 === 0;

                    return (
                      <tr 
                        key={idx} 
                        className={`hover:bg-white/5 ${idxDup || idxGenderMissing ? 'bg-red-500/5' : ''}`}
                      >
                        <td className="px-3.5 py-2.5 font-mono text-white">
                          {r['Invoice No']}
                        </td>
                        <td className="px-3.5 py-2.5 text-gray-300">
                          {r['Gender'] === '' ? (
                            <span className="font-semibold text-red-400 bg-red-500/20 border border-red-500/25 px-1.5 py-0.5 rounded text-[10px]">null value</span>
                          ) : r['Gender']}
                        </td>
                        <td className="px-3.5 py-2.5 text-gray-300">
                          {r['Shopping Mall']}
                        </td>
                        <td className="px-3.5 py-2.5 text-gray-400 font-mono">
                          {r['Invoice Date']}
                        </td>
                        <td className="px-3.5 py-2.5 text-[10px] shrink-0 font-medium">
                          {idxDup && <span className="text-red-400 bg-red-500/20 rounded px-1.5 py-0.5 border border-red-500/25">Duplicate invoice</span>}
                          {idxGenderMissing && <span className="text-pink-400 bg-pink-500/20 rounded px-1.5 py-0.5 border border-pink-500/25">Blank void</span>}
                          {idxDateSlash && <span className="text-orange-400 bg-orange-500/20 rounded px-1.5 py-0.5 border border-orange-500/25 font-mono">Slash Date format</span>}
                          {!idxDup && !idxGenderMissing && !idxDateSlash && <span className="text-gray-500 font-medium font-sans">Under Review</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="bg-black/15 text-[10px] text-gray-450 p-2.5 text-center border-t border-white/5 font-mono">
                Showing top 8 raw input records of {rawData.length} lines total.
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 flex-1 flex flex-col justify-between">
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3.5 text-xs text-emerald-200 flex items-start gap-2 font-sans">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-white">Standard Database Output Verified:</span>
                <p className="text-[10px] text-gray-300 mt-1 leading-normal">
                  All identical duplicates pruned, missing attributes resolved, dates standardized, mall names normalized to Camel Case standards, and explicit numeric <code className="bg-black/30 text-emerald-400 px-1 py-0.5 font-mono border border-white/5">Revenue</code> calculated fields attached to all rows.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-white/5 rounded-xl flex-1">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-black/40 border-b border-white/10 text-gray-400 font-bold text-[10px] uppercase">
                    <th className="px-3.5 py-2 font-mono">Invoice No</th>
                    <th className="px-3.5 py-2 font-mono">Gender</th>
                    <th className="px-3.5 py-2 font-mono">Shopping Mall</th>
                    <th className="px-3.5 py-2 font-mono">Invoice Date</th>
                    <th className="px-3.5 py-2 font-mono">Quantity</th>
                    <th className="px-3.5 py-2 font-mono">Price</th>
                    <th className="px-3.5 py-2 font-mono">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {cleanData.slice(0, 8).map((t, idx) => (
                    <tr key={idx} className="hover:bg-white/5">
                      <td className="px-3.5 py-2.5 font-mono text-white">{t.invoiceNo}</td>
                      <td className="px-3.5 py-2.5 text-gray-300">{t.gender}</td>
                      <td className="px-3.5 py-2.5 text-gray-300">{t.shoppingMall}</td>
                      <td className="px-3.5 py-2.5 text-gray-400 font-mono">{t.invoiceDate}</td>
                      <td className="px-3.5 py-2.5 text-gray-300 font-mono text-center">{t.quantity}</td>
                      <td className="px-3.5 py-2.5 text-gray-300 font-mono">${t.price}</td>
                      <td className="px-3.5 py-2.5 font-semibold text-green-400 font-mono">${t.revenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="bg-black/15 text-[10px] text-gray-450 p-2.5 text-center border-t border-white/5 font-mono">
                Showing top 8 cleaned, typed rows. Active table records length: {cleanData.length}.
              </div>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
