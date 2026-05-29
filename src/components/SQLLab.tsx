/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Transaction, SQLResult } from '../types';
import { SQL_TEMPLATES } from '../data';
import { executeSQLQuery } from '../sqlEngine';
import { 
  Play, 
  Terminal, 
  Database,
  FileText,
  Search,
  BookOpen,
  Sparkles,
  Download,
  AlertCircle,
  HelpCircle
} from 'lucide-react';

interface SQLLabProps {
  transactions: Transaction[];
  onAskAI: (prompt: string, contextResults?: Record<string, any>[]) => void;
  aiLoading: boolean;
}

export default function SQLLab({ transactions, onAskAI, aiLoading }: SQLLabProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(SQL_TEMPLATES[0].id);
  const [queryText, setQueryText] = useState<string>(SQL_TEMPLATES[0].query);
  const [sqlResult, setSqlResult] = useState<SQLResult | null>(null);

  // Sync state to pre-selected template
  const handleSelectTemplate = (id: string) => {
    setSelectedTemplateId(id);
    const template = SQL_TEMPLATES.find(t => t.id === id);
    if (template) {
      setQueryText(template.query);
      // Automatically execute on click to make it snappy
      const result = executeSQLQuery(template.query, transactions);
      setSqlResult(result);
    }
  };

  // Run the user's custom query
  const handleRunQuery = () => {
    const result = executeSQLQuery(queryText, transactions);
    setSqlResult(result);
  };

  // Run default query on mount if result is empty
  useMemo(() => {
    if (!sqlResult && transactions.length > 0) {
      const result = executeSQLQuery(queryText, transactions);
      setSqlResult(result);
    }
  }, [transactions]);

  // Export results to CSV helper
  const handleExportCSV = () => {
    if (!sqlResult || sqlResult.rows.length === 0) return;
    
    const headers = sqlResult.columns.join(',');
    const rows = sqlResult.rows.map(row => 
      sqlResult.columns.map(col => {
        const val = row[col];
        return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
      }).join(',')
    );

    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `sql_query_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Detect numeric columns from result to attempt drawing custom SQL response charts
  const chartConfig = useMemo(() => {
    if (!sqlResult || sqlResult.rows.length === 0 || sqlResult.columns.length < 2) return null;
    
    // First column is usually the key (string type)
    const keyColumn = sqlResult.columns[0];
    
    // Find a numeric column to aggregate/plot
    const possibleValueColumns = sqlResult.columns.slice(1).filter(col => {
      const val = sqlResult.rows[0][col];
      return typeof val === 'number';
    });

    if (possibleValueColumns.length === 0) return null;
    const valueColumn = possibleValueColumns[0]; // pick the first numerical column (Revenue, Purchases, Trans_Count, etc.)

    const rawData = sqlResult.rows.map(row => ({
      key: String(row[keyColumn] || ''),
      value: Number(row[valueColumn] || 0)
    }));

    const maxVal = Math.max(...rawData.map(d => d.value), 1);

    return {
      keyColumn,
      valueColumn,
      data: rawData,
      maxVal
    };
  }, [sqlResult]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* Sidebar: Query templates selecting menu */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 shadow-sm lg:col-span-4 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-white/10">
          <BookOpen className="w-4 h-4 text-blue-400" />
          <h3 className="font-semibold text-white text-sm">Query Template Lab</h3>
        </div>

        <p className="text-xs text-gray-400 leading-relaxed">
          Preloaded business SQL queries representing the core analytics workflow. Choose any query below to inspect or run:
        </p>

        <div className="space-y-2.5">
          {SQL_TEMPLATES.map(template => {
            const isSelected = selectedTemplateId === template.id;
            return (
              <button
                key={template.id}
                onClick={() => handleSelectTemplate(template.id)}
                className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer block ${
                  isSelected 
                    ? 'border-blue-500 bg-blue-500/10 text-white shadow-sm' 
                    : 'border-white/5 bg-white/5 text-gray-300 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between font-semibold text-xs mb-1">
                  <span>{template.title}</span>
                  {isSelected && <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                </div>
                <p className="text-[10px] text-gray-400 line-clamp-2 leading-relaxed">
                  {template.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Database facts banner */}
        <div className="bg-[#1a1a1a] border border-white/5 rounded-xl p-3.5 text-xs text-gray-300 space-y-1.5">
          <span className="font-semibold text-white flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-blue-400" />
            Active Relational Schema
          </span>
          <p className="text-[10px] text-gray-400 leading-relaxed">
            All templates query the in-memory <code className="bg-black/30 text-blue-400 px-1 py-0.5 rounded border border-white/5 font-mono">sales</code> table containing the loaded records.
          </p>
          <div className="text-[10px] space-y-0.5 font-mono text-gray-400 pt-1.5 border-t border-white/10">
            <div><strong className="text-white">Category</strong> (STRING)</div>
            <div><strong className="text-white">Age</strong> (INTEGER)</div>
            <div><strong className="text-white">Quantity</strong> (INTEGER)</div>
            <div><strong className="text-white">Price</strong> (DOUBLE)</div>
            <div><strong className="text-white">Shopping_Mall</strong> (STRING)</div>
            <div><strong className="text-white">Invoice_Date</strong> (DATE string)</div>
          </div>
        </div>
      </div>

      {/* SQL Editing Terminal & Output Panel */}
      <div className="lg:col-span-8 flex flex-col space-y-6">
        
        {/* SQL Terminal Shell */}
        <div className="bg-[#0c0c0c] text-slate-100 border border-white/5 rounded-2xl overflow-hidden shadow-md flex flex-col min-h-[22rem]">
          <div className="bg-[#121212] px-4 py-2.5 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-blue-400" />
              <span className="text-xs font-mono font-medium text-gray-400">SQL Editor — Database: sales</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
            </div>
          </div>

          {/* Text Editor Area */}
          <div className="flex-1 p-4 font-mono text-xs relative">
            <textarea
              value={queryText}
              onChange={e => {
                setQueryText(e.target.value);
                setSelectedTemplateId(''); // custom editing removes selected template halo
              }}
              className="w-full h-44 bg-transparent border-0 text-slate-200 font-mono text-sm focus:ring-0 focus:outline-none resize-none leading-relaxed"
              placeholder="SELECT * FROM sales LIMIT 20;"
              spellCheck={false}
            />
          </div>

          {/* Terminal Footer Navigation */}
          <div className="bg-white/5 px-4 py-3 flex items-center justify-between border-t border-white/5">
            <div className="text-[10px] text-gray-400 font-mono">
              Use standard SQL syntax on <code className="bg-black/40 text-blue-400 px-1 py-0.5 rounded border border-white/5">sales</code> table.
            </div>
            
            <button
              onClick={handleRunQuery}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold tracking-wide uppercase transition cursor-pointer font-mono"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              EXECUTE QUERY (F5)
            </button>
          </div>
        </div>

        {/* SQL Execution Output Block */}
        {sqlResult && (
          <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 shadow-sm space-y-4">
            
            {/* Header statistics of results */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" />
                <h4 className="font-semibold text-white text-xs uppercase tracking-wider">Console Output Console</h4>
              </div>
              
              {!sqlResult.error && (
                <div className="flex items-center gap-3.5 text-xs text-gray-400 font-mono">
                  <span>Rows returned: <strong className="text-white font-bold">{sqlResult.rows.length}</strong></span>
                  <span>Execution time: <strong className="text-blue-400">{sqlResult.executionTimeMs} ms</strong></span>
                  
                  {sqlResult.rows.length > 0 && (
                    <button
                      onClick={handleExportCSV}
                      className="flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 font-medium cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      Export CSV
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* ERROR HANDLER */}
            {sqlResult.error ? (
              <div className="bg-red-500/10 border border-red-500/20 text-red-200 rounded-xl p-4 flex items-start gap-2.5 text-xs">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Query Compilation Error</p>
                  <p className="text-red-300 mt-1 font-mono leading-relaxed">{sqlResult.error}</p>
                </div>
              </div>
            ) : sqlResult.rows.length === 0 ? (
              <div className="bg-black/10 border border-white/5 text-gray-400 rounded-xl py-8 text-center text-xs">
                Query executed successfully, but returned 0 rows. Check your filters or WHERE clauses.
              </div>
            ) : (
              <div className="space-y-5">
                
                {/* Dynamically plotting charts for GROUP BY results! */}
                {chartConfig && chartConfig.data.length > 0 && (
                  <div className="p-4 bg-black/20 border border-white/5 rounded-xl">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block mb-3.5">
                      Auto-Generated Projection Chart: ({chartConfig.valueColumn} by {chartConfig.keyColumn})
                    </span>
                    
                    <div className="space-y-2.5">
                      {chartConfig.data.slice(0, 8).map(item => {
                        const pct = chartConfig.maxVal > 0 ? (item.value / chartConfig.maxVal) * 100 : 0;
                        return (
                          <div key={item.key} className="flex items-center text-xs">
                            <span className="w-24 text-gray-300 truncate font-medium">{item.key}</span>
                            <div className="flex-1 bg-white/5 h-3.5 rounded overflow-hidden mx-3 relative">
                              <div 
                                className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="w-20 text-right font-mono font-semibold text-blue-400">
                              {chartConfig.valueColumn.toUpperCase().includes('REVENUE') ? `$${Math.round(item.value).toLocaleString()}` : item.value.toLocaleString()}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* OUTPUT DATAGRID TABLE */}
                <div className="overflow-x-auto border border-white/5 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-black/40 border-b border-white/10 text-gray-400 uppercase font-bold text-[10px]">
                        {sqlResult.columns.map(col => (
                          <th key={col} className="px-4 py-2.5 font-mono">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {sqlResult.rows.slice(0, 10).map((row, idx) => (
                        <tr key={idx} className="hover:bg-white/5">
                          {sqlResult.columns.map(col => {
                            const val = row[col];
                            const isNum = typeof val === 'number';
                            return (
                              <td key={col} className={`px-4 py-2.5 font-mono ${isNum ? 'text-blue-400 font-semibold' : 'text-gray-300'}`}>
                                {isNum && col.toUpperCase().includes('REVENUE') ? `$${val.toLocaleString()}` : String(val ?? '')}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  
                  {sqlResult.rows.length > 10 && (
                    <div className="bg-black/10 text-[10px] text-gray-400 p-2.5 text-center border-t border-white/5 font-mono">
                      Showing top 10 execution rows. Export to CSV to examine all {sqlResult.rows.length} rows.
                    </div>
                  )}
                </div>

                {/* AI Interpretability Trigger Section */}
                <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-sans">
                  <div className="space-y-1">
                    <span className="font-semibold text-white text-xs flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      Gemini Analyst Copilot
                    </span>
                    <p className="text-[11px] text-gray-300 leading-normal">
                      Ask the AI retail consultant to interpret this specific query output and suggest concrete action plans.
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      const analysisPrompt = `Understand the results from this SQL query: "${queryText}". The result details are: ${JSON.stringify(sqlResult.rows.slice(0, 8))}. Highlight the core business implications.`;
                      onAskAI(analysisPrompt, sqlResult.rows);
                    }}
                    disabled={aiLoading}
                    className="bg-blue-600 hover:bg-blue-500 active:bg-blue-700 disabled:bg-gray-700 text-white px-4 py-2 rounded-lg text-xs font-bold uppercase transition flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {aiLoading ? 'Thinking...' : 'AI Explain Results'}
                  </button>
                </div>

              </div>
            )}

          </div>
        )}

      </div>

    </div>
  );
}
