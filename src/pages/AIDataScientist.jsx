import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { AIAPI } from '../services/api';
import { MarkdownRenderer } from '../components/common/MarkdownRenderer';
import {
  Bot,
  Send,
  Sparkles,
  User,
  ShieldCheck,
  RefreshCw,
  Lightbulb,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const AIDataScientist = () => {
  const { currentDataset, aiStatus, addToast } = useApp();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello! I am **DataLens AI Data Scientist**. I have access to your active dataset metadata, column profiling, cleaning history, and model metrics.\n\nHow can I help you extract deeper insights today?`,
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState(null);

  const messagesEndRef = useRef(null);

  const starterQuestions = [
    'Explain the primary patterns and anomalies in this dataset.',
    'Which columns have missing values and what is the best imputation strategy?',
    'Suggest a testable research hypothesis with appropriate statistical tests.',
    'Why might my model overfit and what regularization should I apply?',
    'What are the next recommended steps for this analysis?'
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (textToSend) => {
    const text = textToSend || inputText;
    if (!text.trim() || !currentDataset?.id) return;

    const userMessage = { role: 'user', content: text };
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setSending(true);

    try {
      const res = await AIAPI.chat(currentDataset.id, {
        message: text,
        context_stage: 'workspace',
        conversation_id: conversationId || undefined
      });

      setConversationId(res.data.conversation_id);
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: res.data.reply }
      ]);
    } catch (err) {
      addToast(err.message, 'error');
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: `Apologies, an error occurred: ${err.message}` }
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              AI Data Scientist Assistant
            </h1>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              aiStatus.gemini_available
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300'
            }`}>
              {aiStatus.gemini_available ? `Gemini Active (${aiStatus.model})` : 'Deterministic Fallback Mode'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Context-aware statistical reasoning grounded strictly in your dataset metrics. Never hallucinates numbers.
          </p>
        </div>
      </div>

      {/* Chat Thread Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col h-[650px] overflow-hidden">
        {/* Messages scroll area */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-3 max-w-3xl ${m.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white ${
                m.role === 'user' ? 'bg-indigo-600' : 'bg-gradient-to-tr from-purple-600 to-indigo-600'
              }`}>
                {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={`p-4 rounded-2xl text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-indigo-600 text-white font-medium rounded-tr-none'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-tl-none shadow-2xs'
              }`}>
                <MarkdownRenderer content={m.content} isUser={m.role === 'user'} />
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex gap-3 max-w-xl">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 text-xs text-slate-500 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                <span>Consulting dataset metadata & synthesizing explanation...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Quick Prompt Chips */}
        <div className="p-3 bg-slate-50/70 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex gap-2 overflow-x-auto text-[11px]">
          {starterQuestions.map((q, i) => (
            <button
              key={i}
              onClick={() => handleSend(q)}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-600 dark:text-slate-300 whitespace-nowrap cursor-pointer transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          <form
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Ask a statistical question, model query, or dataset guidance..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={sending}
              className="flex-1 p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={sending || !inputText.trim()}
              className="p-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
