/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, KPIStats } from '../types';
import { 
  Send, 
  Sparkles, 
  MessageSquare,
  RefreshCcw,
  Plus,
  HelpCircle,
  FileSpreadsheet,
  TrendingUp,
  MapPin,
  Clock
} from 'lucide-react';

interface AIConsultantProps {
  kpiStats: KPIStats;
  messages: ChatMessage[];
  onSendMessage: (prompt: string) => void;
  onClearChat: () => void;
  loading: boolean;
}

// Inline lightweight Markdown-to-JSX renderer to style Gemini outputs beautifully
function MiniMarkdown({ content }: { content: string }) {
  if (!content) return null;
  
  const lines = content.split('\n');
  
  return (
    <div className="space-y-2 text-xs md:text-sm text-gray-200 leading-relaxed font-sans prose max-w-none">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        
        // Headers
        if (trimmed.startsWith('### ')) {
          return <h4 key={idx} className="text-sm font-bold text-white mt-4 mb-2 first:mt-0">{trimmed.replace('### ', '')}</h4>;
        }
        if (trimmed.startsWith('## ')) {
          return <h3 key={idx} className="text-base font-bold text-white mt-5 mb-2.5 first:mt-0">{trimmed.replace('## ', '')}</h3>;
        }
        if (trimmed.startsWith('# ')) {
          return <h2 key={idx} className="text-lg font-bold text-white mt-6 mb-3 first:mt-0">{trimmed.replace('# ', '')}</h2>;
        }

        // Bullet lists
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
          const rawText = trimmed.substring(2);
          return (
            <ul key={idx} className="list-disc pl-5 my-1 space-y-1">
              <li>{parseBoldText(rawText)}</li>
            </ul>
          );
        }

        // Table Rows (detecting pipe charts)
        if (trimmed.startsWith('|') && trimmed.endsWith('|') && !trimmed.includes('---')) {
          const cells = trimmed.split('|').map(c => c.trim()).filter(Boolean);
          const isHeader = idx === 0 || (lines[idx - 1] && lines[idx - 1].includes('###') === false && idx < 2); // basic guess
          
          return (
            <div key={idx} className="overflow-x-auto my-2">
              <table className="min-w-full border border-white/5 text-xs">
                <tbody>
                  <tr className={isHeader ? "bg-black/30 font-bold border-b border-white/10" : "border-b border-white/5"}>
                    {cells.map((c, cidx) => (
                      <td key={cidx} className="px-3 py-1.5 border-r border-white/5 font-medium">{parseBoldText(c)}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          );
        }

        // Standard Paragraphs
        if (trimmed === '') return <div key={idx} className="h-2" />;
        
        return <p key={idx} className="my-1.5">{parseBoldText(trimmed)}</p>;
      })}
    </div>
  );
}

// Basic parse for bold identifiers e.g. **strong**
function parseBoldText(text: string) {
  const parts = text.split(/\*\*([\s\S]*?)\*\*/g);
  return parts.map((part, index) => {
    if (index % 2 === 1) {
      return <strong key={index} className="font-bold text-white">{parseCodeText(part)}</strong>;
    }
    return parseCodeText(part);
  });
}

// Basic parse for inline code ticks e.g. `code`
function parseCodeText(text: string) {
  const parts = text.split(/`([\s\S]*?)`/g);
  return parts.map((part, index) => {
    if (index % 2 === 1) {
      return <code key={index} className="bg-black/40 text-blue-400 px-1 py-0.5 rounded border border-white/10 font-mono text-xs">{part}</code>;
    }
    return part;
  });
}

export default function AIConsultant({ kpiStats, messages, onSendMessage, onClearChat, loading }: AIConsultantProps) {
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || loading) return;
    onSendMessage(inputText);
    setInputText('');
  };

  // Pre-compiled consulting prompt chips
  const consultantQuicks = [
    {
      title: "Loyalty Strategy",
      prompt: "Based on our key insight that the top 20% of customers contribute over 60% of total revenue, outline a tailored, gamified loyalty program with tiered benefits.",
      icon: <TrendingUp className="w-3.5 h-3.5" />
    },
    {
      title: "Fashion Domination",
      prompt: "Fashion is generating our highest revenue. Analyze stocking margins, shelf layouts, and prompt promotional calendar campaigns to leverage this trend.",
      icon: <HelpCircle className="w-3.5 h-3.5" />
    },
    {
      title: "Temporal Allocations",
      prompt: "Weekend sales are much higher than weekdays. Plan a staffing schedule structure, flash-sales inventory relocations, and weekend campaign guidelines.",
      icon: <Clock className="w-3.5 h-3.5" />
    },
    {
      title: "Targeting 25–40s",
      prompt: "Customers aged 25-40 contribute the largest sales share. Recommend 4 digital-first retail tactics and influencer-led collaborations that align with this specific cohort.",
      icon: <FileSpreadsheet className="w-3.5 h-3.5" />
    }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[30rem]">
      
      {/* Consulting Quick Chips Menu */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl p-5 shadow-sm lg:col-span-4 space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <h3 className="font-semibold text-white text-sm">Retail Insight Presets</h3>
          </div>

          <p className="text-xs text-gray-400 leading-relaxed">
            Send high-context strategic prompts to the Gemini executive retail analyst. Evaluates active business variables with creative solutions:
          </p>

          <div className="space-y-3">
            {consultantQuicks.map((q, idx) => (
              <button
                key={idx}
                disabled={loading}
                onClick={() => onSendMessage(q.prompt)}
                className="w-full text-left p-3 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/10 transition-all flex items-start gap-2.5 cursor-pointer disabled:opacity-50 select-none group"
              >
                <div className="p-1 px-1.5 rounded-lg bg-[#1a1a1a] border border-white/10 text-blue-400 shrink-0 mt-0.5 group-hover:bg-blue-600 group-hover:text-white transition-all">
                  {q.icon}
                </div>
                <div>
                   <span className="font-semibold text-xs text-slate-100 block">{q.title}</span>
                  <p className="text-[10px] text-gray-400 mt-0.5 line-clamp-2 leading-relaxed">
                    {q.prompt}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-xl mt-4 text-[11px] text-gray-300 space-y-2 font-sans">
          <span className="font-semibold block text-blue-400">Automated Context Syncing</span>
          <p className="text-[10px] leading-relaxed text-gray-400">
             Our model receives real-time feeds from active dashboard metrics (total spend, shoppers reach, average cart size, target ages profile) to prevent hallucinations.
          </p>
        </div>
      </div>

      {/* Chat Conversation Stream */}
      <div className="bg-[#161616] border border-white/5 rounded-2xl shadow-sm lg:col-span-8 flex flex-col h-[34rem] overflow-hidden">
        
        {/* Chat window Header */}
        <div className="px-5 py-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-blue-400" />
            <h4 className="font-semibold text-white text-sm">AI Executive Consultant Chat</h4>
          </div>

          {messages.length > 1 && (
            <button
              onClick={onClearChat}
              className="text-[10px] text-gray-450 hover:text-red-450 flex items-center gap-0.5 transition cursor-pointer font-medium"
            >
              <RefreshCcw className="w-3 h-3" />
              Clear consultation transcript
            </button>
          )}
        </div>

        {/* Message Bubble viewport */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-0 bg-black/20">
          {messages.map(m => {
            const isAI = m.sender === 'assistant';
            return (
              <div 
                key={m.id}
                className={`flex gap-3 max-w-[85%] ${isAI ? 'self-start mr-auto' : 'self-end ml-auto flex-row-reverse'}`}
              >
                {/* Visual Avatar indicator */}
                <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center font-bold text-xs select-none ${
                    isAI ? 'bg-blue-600 text-white' : 'bg-[#222222] text-gray-300 font-sans'
                  }`}
                >
                  {isAI ? 'AI' : 'U'}
                </div>

                <div className={`p-4 rounded-2xl relative shadow-md leading-relaxed text-gray-200 ${
                  isAI 
                    ? 'bg-black/45 rounded-tl-none border border-white/10' 
                    : 'bg-blue-600 text-white rounded-tr-none'
                }`}>
                  {isAI ? (
                    <MiniMarkdown content={m.text} />
                  ) : (
                    <p className="text-xs md:text-sm whitespace-pre-wrap">{m.text}</p>
                  )}
                  <span className={`block text-[8px] mt-2 text-right ${isAI ? 'text-gray-500' : 'text-blue-200'}`}>
                    {m.timestamp}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Typing Loading Indicator */}
          {loading && (
            <div className="flex gap-3 max-w-[80%] self-start mr-auto">
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[10px]">
                AI
              </div>
              <div className="p-4 bg-[#141414] rounded-2xl rounded-tl-none border border-white/10 flex items-center gap-2.5 shadow-sm text-xs text-gray-300">
                <div className="flex space-x-1">
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span>Executive AI is parsing retail database...</span>
              </div>
            </div>
          )}
          
          <div ref={chatEndRef} />
        </div>

        {/* Input Text Form */}
        <form onSubmit={handleSend} className="p-4 border-t border-white/10 flex gap-3 shrink-0 items-center bg-[#161616]">
          <input
            type="text"
            value={inputText}
            disabled={loading}
            onChange={e => setInputText(e.target.value)}
            placeholder="Ask anything (e.g. 'How can we boost food category ticket size?')"
            className="flex-1 text-xs md:text-sm bg-black/30 border border-white/10 rounded-full px-4 py-2.5 text-white placeholder-gray-500 font-medium focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-black/50"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || loading}
            className="p-2.5 rounded-full bg-blue-600 text-white hover:bg-blue-500 active:bg-blue-700 transition cursor-pointer disabled:bg-[#222222] disabled:text-gray-600"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

      </div>

    </div>
  );
}
