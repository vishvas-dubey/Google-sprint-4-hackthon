import React, { useState } from 'react';
import { Bot, Send, Sparkles, User, Wrench } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { apiPost } from '../lib/api';
import { TRANSLATIONS } from '../lib/i18n';
import type { Language } from '../types';

interface Message {
  role: 'user' | 'model';
  text: string;
  agent?: 'dukaandost' | 'jansahayak' | 'both';
  toolCalls?: Array<{ name: string; agent: string; requiresApproval?: boolean }>;
}

interface Props {
  language: Language;
  onDataChanged: () => void;
}

const SUGGESTIONS: Record<Language, string[]> = {
  en: [
    'Which items are low in stock?',
    'Show today’s sales summary',
    'Which Maharashtra schemes fit my shop?',
    'What documents do I need for PM Mudra Yojana?',
  ],
  hi: [
    'कौन सा सामान कम स्टॉक में है?',
    'आज की बिक्री का सारांश बताएं',
    'मेरी दुकान के लिए कौन सी सरकारी योजना उपयुक्त है?',
    'मुद्रा योजना के लिए कौन से दस्तावेज़ चाहिए?',
  ],
  mr: [
    'कोणत्या वस्तूंचा स्टॉक कमी आहे?',
    'आजच्या विक्रीचा सारांश सांगा',
    'माझ्या दुकानासाठी महाराष्ट्रातील कोणत्या योजना उपयुक्त आहेत?',
    'उद्यम नोंदणीसाठी कोणती कागदपत्रे लागतात?',
  ],
};

export const AgentChatView: React.FC<Props> = ({ language, onDataChanged }) => {
  const t = TRANSLATIONS[language];
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      agent: 'both',
      text:
        language === 'hi'
          ? 'नमस्ते! मैं दुकानसहायक AI हूँ। मैं दुकानदोस्त (स्टॉक, बिक्री, ऑर्डर) और जनसहायक (सरकारी योजनाएं और दस्तावेज़) दोनों में आपकी मदद कर सकता हूँ।'
          : language === 'mr'
          ? 'नमस्कार! मी दुकानसहायक AI आहे. मी दुकानदोस्त (स्टॉक, विक्री, ऑर्डर) आणि जनसहायक (सरकारी योजना आणि कागदपत्रे) या दोन्हीसाठी मदत करतो.'
          : 'Namaste! I am DukaanSahayak AI. I route business requests to DukaanDost (inventory, sales, PO drafts) and scheme questions to JanSahayak (verified Central & Maharashtra schemes).',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setInput('');
    const nextHistory = [...messages, { role: 'user' as const, text: trimmed }];
    setMessages(nextHistory);
    setLoading(true);
    try {
      const res = await apiPost<{
        reply: string;
        agent: 'dukaandost' | 'jansahayak' | 'both';
        toolCalls: Array<{ name: string; agent: string; requiresApproval?: boolean }>;
      }>('/api/agent/chat', {
        message: trimmed,
        language,
        history: messages.map((m) => ({ role: m.role, text: m.text })),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: res.reply,
          agent: res.agent,
          toolCalls: res.toolCalls,
        },
      ]);
      if (res.toolCalls?.length) onDataChanged();
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: err instanceof Error ? err.message : 'Unable to reach AI assistant.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-13rem)] min-h-[500px]">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-navy-900 text-saffron-400 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-navy-900 text-sm">Unified AI Agent</h3>
            <p className="text-xs text-slate-500">
              Gemini Function Calling • DukaanDost + JanSahayak
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.role === 'model' && (
              <div className="w-8 h-8 rounded-full bg-saffron-100 text-saffron-700 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                m.role === 'user'
                  ? 'bg-navy-900 text-white whitespace-pre-wrap'
                  : 'bg-slate-100 text-slate-800'
              }`}
            >
              {m.role === 'model' && m.agent && (
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white text-navy-900 border border-slate-200">
                    {m.agent === 'both' ? 'DukaanDost + JanSahayak' : m.agent}
                  </span>
                  {m.toolCalls?.map((tc, i) => (
                    <span
                      key={i}
                      className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-saffron-50 text-saffron-700 inline-flex items-center gap-1"
                    >
                      <Wrench className="w-2.5 h-2.5" /> {tc.name}
                    </span>
                  ))}
                </div>
              )}
              {m.role === 'model' ? (
                <div className="prose prose-sm prose-slate max-w-none prose-p:leading-relaxed prose-a:text-saffron-600 prose-a:no-underline hover:prose-a:underline">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                </div>
              ) : (
                m.text
              )}
            </div>
            {m.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-navy-900 text-white flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="text-xs text-slate-400 pl-11">Thinking &amp; calling validated tools...</div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="px-4 py-2 border-t border-slate-100 flex flex-wrap gap-2">
        {SUGGESTIONS[language].map((q) => (
          <button
            key={q}
            onClick={() => sendMessage(q)}
            className="text-xs px-3 py-1.5 rounded-full bg-slate-100 hover:bg-saffron-50 hover:text-saffron-700 text-slate-700 transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-4 border-t border-slate-200 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.askAiPlaceholder}
          className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-saffron-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-saffron-500 hover:bg-saffron-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{t.send}</span>
        </button>
      </form>
    </div>
  );
};
