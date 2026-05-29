/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import SQLLab from './components/SQLLab';
import DataCleaning from './components/DataCleaning';
import AIConsultant from './components/AIConsultant';
import { generateDataset, calculateKPIStats } from './data';
import { ChatMessage, KPIStats } from './types';
import { 
  BarChart3, 
  Terminal, 
  Wand2, 
  MessageSquareCode, 
  BookOpen, 
  FileCheck2,
  FileText,
  Workflow,
  Sparkles,
  Award,
  TrendingUp,
  BrainCircuit
} from 'lucide-react';

export default function App() {
  // Generate stable mock transactional dataset
  const { raw: rawData, clean: cleanData } = useMemo(() => generateDataset(1000), []);

  const [activeTab, setActiveTab] = useState<'dashboard' | 'sql_lab' | 'data_cleaning' | 'ai_analyst'>('dashboard');

  // Calculation KPI stats for active data feeds
  const kpiStats = useMemo(() => calculateKPIStats(cleanData), [cleanData]);

  // AI Chat Messages states
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Hello! I am your AI Executive Retail Auditor and Business Analyst Copilot. 

I have automatically synced with your retail database consisting of **1000 transactions**.

Here are some core findings from my preliminary data audits:
* **Fashion** is generating our largest revenue share.
* Our peak buying audience resides in the younger **25–40 cohort** (accounting for over 60%+ of sales).
* **Credit Card** transactions dominate payment settlements (over 58%+).
* We see extreme **weekend sales spikes** compared to weekdays.

How would you like to build your inventory or demographic strategies today? Click on any of my preset questions on the left, or ask a custom question!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [aiLoading, setAiLoading] = useState(false);

  // Sending a chat query to our server-side API proxy
  const handleSendMessage = async (promptText: string, contextRows?: Record<string, any>[]) => {
    // 1. Append user prompt to list
    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      sender: 'user',
      text: promptText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setAiLoading(true);

    try {
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          contextKPIs: kpiStats,
          contextQueryResults: contextRows
        })
      });

      const result = await response.json();

      if (response.ok) {
        setMessages(prev => [...prev, {
          id: Math.random().toString(),
          sender: 'assistant',
          text: result.text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      } else {
        setMessages(prev => [...prev, {
          id: Math.random().toString(),
          sender: 'assistant',
          text: `⚠️ **Auditor Standby Mode**: ${result.error || "Please verify that the GEMINI_API_KEY secret is loaded in AI Studio Settings > Secrets."}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      }
    } catch (err: any) {
      setMessages(prev => [...prev, {
        id: Math.random().toString(),
        sender: 'assistant',
        text: `⚠️ **Server connection error**: Unable to reach the server-side analysis proxy. Please restart the application compiler or double check configuration.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: "My memory has been formatted successfully! Ready to conduct new transactional audits when you are.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  // Immediate transitions from buttons to AI Assistant tab
  const handleExplainKPIs = (stats: KPIStats, additionalContext?: string) => {
    setActiveTab('ai_analyst');
    const prompt = `Inspect these executive metrics: Total Profit/Revenue is $${stats.totalRevenue}, with a target Shopper pool of ${stats.totalCustomers}, total sales orders reaching ${stats.totalOrders}, and an average ticket size of $${stats.averageOrderValue}. ${additionalContext || ''}. Provide a quick, executive 3-bullet evaluation on business performance.`;
    handleSendMessage(prompt);
  };

  const handleExplainSQL = (promptText: string, contextRows?: Record<string, any>[]) => {
    setActiveTab('ai_analyst');
    handleSendMessage(promptText, contextRows);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col text-gray-200 antialiased font-sans">
      
      {/* Upper Navigation Header bar */}
      <Header />

      {/* Main Container Wrapper */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">
        
        {/* Step-by-Step Educational Progress Ribbon */}
        <div className="bg-[#161616] border border-white/5 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <Workflow className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-blue-400 uppercase tracking-wider block font-mono">Structured Data Analytics Workflow</span>
              <h2 className="text-sm font-semibold text-gray-300 tracking-tight">
                Follow the workflow to clean, view SQL, and generate executive business forecasts
              </h2>
            </div>
          </div>

          {/* Workflow Sequence Pills */}
          <div className="flex items-center gap-1.5 md:gap-3 text-xs overflow-x-auto pb-1 md:pb-0 select-none scrollbar-none">
            <button
              onClick={() => setActiveTab('data_cleaning')}
              className={`px-3 py-1.5 rounded-full border text-[11px] font-medium transition cursor-pointer shrink-0 ${
                activeTab === 'data_cleaning' 
                  ? 'bg-blue-600 border-blue-600 text-white font-semibold' 
                  : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
              }`}
            >
              1. Cleaning
            </button>
            <span className="text-gray-600 text-xs hidden sm:inline">➜</span>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-1.5 rounded-full border text-[11px] font-medium transition cursor-pointer shrink-0 ${
                activeTab === 'dashboard' 
                  ? 'bg-blue-600 border-blue-600 text-white font-semibold' 
                  : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
              }`}
            >
              2. Dashboards
            </button>
            <span className="text-gray-600 text-xs hidden sm:inline">➜</span>
            <button
              onClick={() => setActiveTab('sql_lab')}
              className={`px-3 py-1.5 rounded-full border text-[11px] font-medium transition cursor-pointer shrink-0 ${
                activeTab === 'sql_lab' 
                  ? 'bg-blue-600 border-blue-600 text-white font-semibold' 
                  : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
              }`}
            >
              3. SQL Queries
            </button>
            <span className="text-gray-600 text-xs hidden sm:inline">➜</span>
            <button
              onClick={() => setActiveTab('ai_analyst')}
              className={`px-3 py-1.5 rounded-full border text-[11px] font-medium transition cursor-pointer shrink-0 ${
                activeTab === 'ai_analyst' 
                  ? 'bg-blue-600 border-blue-600 text-white font-semibold' 
                  : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
              }`}
            >
              4. AI Advisor
            </button>
          </div>
        </div>

        {/* Tab content renderer router */}
        <div className="transition-all duration-300 ease-in-out">
          {activeTab === 'dashboard' && (
            <Dashboard 
              transactions={cleanData} 
              onExplainKPIs={handleExplainKPIs} 
            />
          )}

          {activeTab === 'sql_lab' && (
            <SQLLab 
              transactions={cleanData} 
              onAskAI={handleExplainSQL} 
              aiLoading={aiLoading} 
            />
          )}

          {activeTab === 'data_cleaning' && (
            <DataCleaning 
              rawData={rawData} 
              cleanData={cleanData} 
              onFinishCleaning={() => setActiveTab('dashboard')} 
            />
          )}

          {activeTab === 'ai_analyst' && (
            <AIConsultant 
              kpiStats={kpiStats} 
              messages={messages} 
              onSendMessage={(prompt) => handleSendMessage(prompt)} 
              onClearChat={handleClearChat} 
              loading={aiLoading} 
            />
          )}
        </div>

        {/* Bottom Educational Banner footer */}
        <footer className="pt-6 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-gray-500 font-mono tracking-wide">
          <p>© 2026 Customer Shopping Analytics Suite. Created with React, Express, and Google Gemini API.</p>
          <div className="flex items-center gap-4">
            <span className="hover:text-blue-400 transition cursor-help flex items-center gap-1">
              <Award className="w-3.5 h-3.5" /> High Performance Seeding
            </span>
            <span>•</span>
            <span className="hover:text-blue-400 transition cursor-help flex items-center gap-1">
              <BrainCircuit className="w-3.5 h-3.5" /> Gemini 3.5 Real-Time Proxy
            </span>
          </div>
        </footer>

      </main>

    </div>
  );
}
