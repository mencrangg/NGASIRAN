/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * NGASIRAN POS - Phase 5: AI Chatbot Assistant Groq dengan Tool Calling
 * Built with Neo-Brutalist Kinetic POS design system.
 */

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  Send,
  Sparkles,
  Key,
  Trash2,
  Cpu,
  CheckCircle,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  Package,
  Calendar,
  CheckSquare,
  AlertTriangle,
  RotateCcw,
  ExternalLink,
  Mic,
  MicOff,
  Copy,
  Check,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Chip } from '../components/common/Chip';
import {
  ChatMessage,
  ToolResult,
  callGroqChatCompletion,
  executeSmartLocalAssistant,
} from '../services/groqService';

const SUGGESTIONS = [
  { icon: '💰', text: 'Berapa total omzet kasir hari ini?' },
  { icon: '⚠️', text: 'Stok bahan baku apa yang menipis atau habis?' },
  { icon: '☕', text: 'Berapa sisa porsi menu yang bisa dibuat?' },
  { icon: '🥇', text: 'Apa saja 3 menu terlaris periode ini?' },
  { icon: '📅', text: 'Siapa staff yang bertugas shift hari ini?' },
  { icon: '📋', text: 'Bagaimana progres checklist operasional hari ini?' },
];

export const Chatbot: React.FC = () => {
  const navigate = useNavigate();
  const { user, tenant } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('ngasiran_chat_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeToolName, setActiveToolName] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedToolIds, setExpandedToolIds] = useState<Record<string, boolean>>({});

  // Settings Modal State
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [groqApiKey, setGroqApiKey] = useState(() => localStorage.getItem('ngasiran_groq_api_key') || '');
  const [groqModel, setGroqModel] = useState(() => localStorage.getItem('ngasiran_groq_model') || 'llama-3.3-70b-versatile');
  const [useLocalEngine, setUseLocalEngine] = useState(() => localStorage.getItem('ngasiran_use_local_ai') !== 'false');
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  // Speech Recognition support
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, activeToolName]);

  // Save chat history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('ngasiran_chat_history', JSON.stringify(messages));
    } catch (e) {
      console.warn('Failed to save chat history', e);
    }
  }, [messages]);

  // Setup Web Speech API for speech-to-text if available
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognizer = new SpeechRecognition();
      recognizer.lang = 'id-ID';
      recognizer.continuous = false;
      recognizer.interimResults = false;

      recognizer.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };

      recognizer.onerror = () => {
        setIsListening(false);
      };

      recognizer.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognizer;
    }
  }, []);

  const toggleSpeechRecognition = () => {
    if (!recognitionRef.current) {
      alert('Browser Anda belum mendukung input suara Web Speech API.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.warn('Speech error', err);
        setIsListening(false);
      }
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const messageContent = (textToSend || inputText).trim();
    if (!messageContent || isLoading) return;

    setInputText('');

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: messageContent,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    setActiveToolName(null);

    try {
      let assistantReply = '';
      let toolResults: ToolResult[] = [];

      // Determine whether to use Groq Cloud API or Smart Local AI Engine
      if (!useLocalEngine && groqApiKey.trim()) {
        // Construct system prompt and history for Groq
        const systemPrompt = `Anda adalah "NGASIRAN AI Bot", asisten operasional kasir dan manajemen kafe/restoran untuk outlet "${tenant?.name || 'Kopi & Cerita'}" (${user?.name || 'Petugas'}).
Gaya komunikasi: Ramah, profesional, ringkas, solutif, berbasis data nyata, dan menggunakan Bahasa Indonesia baku bercampur santun.
Gunakan tools yang tersedia untuk mengambil data aktual (omzet, stok bahan, menu terlaris, sisa porsi, jadwal shift, checklist). Jangan menebak atau mengarang angka omzet/stok tanpa memanggil tool yang relevan!`;

        const groqHistory = [
          { role: 'system', content: systemPrompt },
          ...messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          { role: 'user', content: messageContent },
        ];

        const groqRes = await callGroqChatCompletion(
          groqApiKey,
          groqModel,
          groqHistory,
          (toolCall) => {
            setActiveToolName(toolCall.name);
          }
        );

        assistantReply = groqRes.reply;
        toolResults = groqRes.toolResults;
      } else {
        // Use Built-in Smart Local AI Engine with intent parsing & tool calls
        setActiveToolName('Menganalisis data...');
        const localRes = await executeSmartLocalAssistant(messageContent);
        assistantReply = localRes.reply;
        toolResults = localRes.toolResults;
      }

      const botMessage: ChatMessage = {
        id: `msg-bot-${Date.now()}`,
        role: 'assistant',
        content: assistantReply,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        toolResults: toolResults.length > 0 ? toolResults : undefined,
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err: any) {
      const errorMessage: ChatMessage = {
        id: `msg-err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ Terjadi kendala saat menghubungi AI Assistant:\n\n${err.message || 'Koneksi gagal.'}\n\n*Tip: Anda dapat beralih ke Smart Local Engine di menu Pengaturan API.*`,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setActiveToolName(null);
    }
  };

  const handleClearHistory = () => {
    if (confirm('Bersihkan seluruh riwayat percakapan chat?')) {
      setMessages([]);
      localStorage.removeItem('ngasiran_chat_history');
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('ngasiran_groq_api_key', groqApiKey.trim());
    localStorage.setItem('ngasiran_groq_model', groqModel);
    localStorage.setItem('ngasiran_use_local_ai', String(useLocalEngine));
    setIsSettingsModalOpen(false);
  };

  const handleTestGroqConnection = async () => {
    if (!groqApiKey.trim()) {
      setTestResult({ ok: false, msg: 'Masukkan Kunci API Groq terlebih dahulu.' });
      return;
    }

    setTestResult(null);
    try {
      const res = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { Authorization: `Bearer ${groqApiKey.trim()}` },
      });
      if (res.ok) {
        setTestResult({ ok: true, msg: 'Koneksi ke Groq Cloud API Berhasil! Model Llama siap dipakai.' });
      } else {
        setTestResult({ ok: false, msg: `Gagal: Kunci API tidak valid (${res.status}).` });
      }
    } catch (e: any) {
      setTestResult({ ok: false, msg: `Gagal koneksi: ${e.message}` });
    }
  };

  const toggleExpandTool = (toolId: string) => {
    setExpandedToolIds((prev) => ({ ...prev, [toolId]: !prev[toolId] }));
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex-1 max-w-4xl mx-auto w-full h-[calc(100vh-60px)] flex flex-col p-2 sm:p-4 gap-3">
      {/* Top Header Card */}
      <div className="bg-white rounded-[10px] border-[3px] border-[#111111] shadow-[4px_4px_0_#111111] p-3 sm:p-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('/lainnya')}
            className="w-9 h-9 sm:w-10 sm:h-10 bg-white hover:bg-[#FFE600] rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center text-[#111111] cursor-pointer transition-colors shrink-0"
            title="Kembali ke Lainnya"
          >
            <ArrowLeft size={18} strokeWidth={2.8} />
          </button>
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-[6px] bg-[#FFE600] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] flex items-center justify-center font-display font-black text-xl text-[#111111] shrink-0">
            <Bot size={22} strokeWidth={2.5} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display font-black text-sm sm:text-base text-[#111111] uppercase tracking-tight">
                NGASIRAN AI Assistant
              </h2>
              <span className="bg-[#FFE600] text-[#111111] px-2 py-0.2 rounded-full border border-[#111111] font-display font-black text-[9px] uppercase">
                Fase 5
              </span>
            </div>
            <p className="text-[11px] text-neutral-500 font-mono flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse"></span>
              <span>
                {useLocalEngine || !groqApiKey
                  ? 'Mode: Smart Local Engine (Tool Calling POS)'
                  : `Groq: ${groqModel}`}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsSettingsModalOpen(true)}
            className="px-2.5 py-1.5 bg-[#FFFDF5] hover:bg-neutral-100 rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] font-display font-bold text-xs uppercase flex items-center gap-1 text-[#111111] transition-transform active:translate-x-0.5 active:translate-y-0.5"
            title="Konfigurasi Groq API Key & Model"
          >
            <Key size={14} />
            <span className="hidden sm:inline">Konfigurasi</span>
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="p-1.5 bg-[#FFFDF5] hover:bg-red-50 text-neutral-600 hover:text-[#BA1A1A] rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] transition-transform active:translate-x-0.5 active:translate-y-0.5"
              title="Bersihkan percakapan"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Main Chat Stream Container */}
      <div className="flex-1 bg-white rounded-[10px] border-[3px] border-[#111111] shadow-[4px_4px_0_#111111] p-3 sm:p-4 overflow-y-auto space-y-4">
        {/* Welcome Empty State */}
        {messages.length === 0 && (
          <div className="max-w-lg mx-auto py-6 sm:py-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-[8px] bg-[#FFE600] border-[2.5px] border-[#111111] shadow-[3px_3px_0_#111111] flex items-center justify-center text-[#111111] mx-auto animate-bounce">
              <Sparkles size={32} />
            </div>

            <div>
              <span className="font-display font-black text-[10px] uppercase bg-[#2563EB] text-white px-2 py-0.5 rounded-full border border-[#111111]">
                AI Chatbot dengan Real Tool Calling
              </span>
              <h3 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight text-[#111111] mt-2">
                Tanya Apapun Tentang Kafe Anda!
              </h3>
              <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
                Asisten AI ini terhubung langsung dengan sistem POS, stok bahan, resep porsi, jadwal shift, dan laporan keuangan outlet.
              </p>
            </div>

            {/* Quick Suggestion Chips */}
            <div className="pt-2 text-left space-y-2">
              <span className="text-[11px] font-display font-black uppercase text-neutral-500 block">
                Pertanyaan Populer (Klik untuk bertanya):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SUGGESTIONS.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(s.text)}
                    className="p-2.5 rounded-[8px] bg-[#FFFDF5] hover:bg-[#FFE600] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] text-left text-xs font-bold text-[#111111] flex items-center gap-2 transition-all active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                  >
                    <span className="text-base">{s.icon}</span>
                    <span className="line-clamp-2 leading-tight">{s.text}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Message Stream */}
        {messages.map((msg) => {
          const isUser = msg.role === 'user';

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
            >
              {/* Message Bubble */}
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-[8px] p-3.5 border-[2px] border-[#111111] leading-relaxed text-xs sm:text-sm whitespace-pre-wrap ${
                  isUser
                    ? 'bg-[#FFE600] text-[#111111] shadow-[3px_3px_0_#111111] rounded-tr-none'
                    : 'bg-[#FFFFFF] text-[#111111] shadow-[3px_3px_0_#111111] rounded-tl-none'
                }`}
              >
                {!isUser && (
                  <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-neutral-200">
                    <span className="font-display font-black text-[10px] uppercase text-[#2563EB] flex items-center gap-1">
                      <Bot size={12} /> NGASIRAN BOT
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(msg.content, msg.id)}
                      className="text-neutral-400 hover:text-[#111111]"
                      title="Salin jawaban"
                    >
                      {copiedId === msg.id ? <Check size={12} className="text-[#16A34A]" /> : <Copy size={12} />}
                    </button>
                  </div>
                )}

                {/* Tool Executed Visual Cards */}
                {msg.toolResults && msg.toolResults.length > 0 && (
                  <div className="space-y-1.5 mb-2.5">
                    {msg.toolResults.map((t, idx) => {
                      const toolKey = `${msg.id}-${idx}`;
                      const isExpanded = !!expandedToolIds[toolKey];

                      return (
                        <div
                          key={idx}
                          className="bg-[#FFFDF5] rounded-[6px] border-[1.5px] border-[#111111] p-2 text-xs text-[#111111]"
                        >
                          <div
                            onClick={() => toggleExpandTool(toolKey)}
                            className="flex items-center justify-between cursor-pointer font-display font-black text-[10px] uppercase text-[#2563EB]"
                          >
                            <span className="flex items-center gap-1">
                              <Cpu size={12} />
                              <span>Tool: {t.name}()</span>
                            </span>
                            <span className="flex items-center gap-1 text-neutral-500">
                              <span>{t.summary}</span>
                              {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                            </span>
                          </div>

                          {isExpanded && (
                            <pre className="mt-2 p-2 bg-neutral-900 text-[#A3E635] rounded text-[10px] font-mono overflow-x-auto max-h-48">
                              {JSON.stringify(t.result, null, 2)}
                            </pre>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div>{msg.content}</div>
              </div>

              <span className="text-[10px] font-mono text-neutral-400 px-1">
                {msg.timestamp}
              </span>
            </div>
          );
        })}

        {/* Loading / Tool Executing Indicator */}
        {isLoading && (
          <div className="flex flex-col items-start space-y-1">
            <div className="bg-[#FFFDF5] rounded-[8px] p-3 border-[2px] border-[#111111] shadow-[3px_3px_0_#111111] flex items-center gap-2.5 text-xs font-bold text-[#111111]">
              <div className="w-5 h-5 bg-[#FFE600] rounded-[4px] border border-[#111111] flex items-center justify-center font-display font-black text-[10px] animate-spin">
                NG!
              </div>
              <span>
                {activeToolName ? `Menjalankan Tool ${activeToolName}...` : 'Sedang berpikir & merangkum data...'}
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Input Zone */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="bg-white rounded-[10px] border-[3px] border-[#111111] shadow-[4px_4px_0_#111111] p-2 sm:p-2.5 flex items-center gap-2 shrink-0"
      >
        <button
          type="button"
          onClick={toggleSpeechRecognition}
          title={isListening ? 'Hentikan merekam' : 'Bicara dengan Mikrofon'}
          className={`p-2.5 rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] transition-all cursor-pointer ${
            isListening
              ? 'bg-[#FF5C8A] text-white animate-pulse'
              : 'bg-[#FFFDF5] hover:bg-neutral-100 text-[#111111]'
          }`}
        >
          {isListening ? <MicOff size={18} /> : <Mic size={18} />}
        </button>

        <input
          type="text"
          placeholder={isListening ? 'Mendengarkan ucapan Anda...' : 'Tanya omzet, stok bahan, porsi menu, atau shift...'}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isLoading}
          className="flex-1 bg-transparent px-2 py-2 text-xs sm:text-sm font-medium text-[#111111] placeholder:text-neutral-400 focus:outline-none"
        />

        <Button
          type="submit"
          variant="primary"
          disabled={!inputText.trim() || isLoading}
          className="font-black bg-[#FFE600] px-3 sm:px-4 shrink-0"
          rightIcon={<Send size={16} />}
        >
          <span className="hidden sm:inline">Kirim</span>
        </Button>
      </form>

      {/* ============================================================== */}
      {/* MODAL: PENGATURAN GROQ API & MODEL                             */}
      {/* ============================================================== */}
      <Modal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        title="Konfigurasi Groq AI Assistant"
      >
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="bg-[#FFFDF5] p-3 rounded-[8px] border-[1.5px] border-[#111111] space-y-2">
            <span className="font-display font-black text-xs uppercase text-[#111111] block">
              Pilihan Mesin AI:
            </span>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-xs font-bold text-[#111111] cursor-pointer">
                <input
                  type="radio"
                  name="engine"
                  checked={useLocalEngine}
                  onChange={() => setUseLocalEngine(true)}
                  className="accent-[#2563EB]"
                />
                <span>Smart Local AI Engine (Gratis, Cepat, Tanpa API Key)</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-[#111111] cursor-pointer">
                <input
                  type="radio"
                  name="engine"
                  checked={!useLocalEngine}
                  onChange={() => setUseLocalEngine(false)}
                  className="accent-[#2563EB]"
                />
                <span>Groq Cloud API (Llama 3.3 70B Versatile dengan Function Calling)</span>
              </label>
            </div>
          </div>

          {!useLocalEngine && (
            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-display font-bold uppercase text-[#111111] mb-1">
                  Kunci API Groq (Groq API Key)
                </label>
                <div className="relative">
                  <input
                    type="password"
                    placeholder="gsk_xxxxxxxxxxxxxxxxxxxxxx"
                    value={groqApiKey}
                    onChange={(e) => setGroqApiKey(e.target.value)}
                    className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-mono font-bold text-[#111111] focus:bg-[#FFFDF5] focus:outline-none"
                  />
                </div>
                <p className="text-[10px] text-neutral-500 mt-1">
                  Dapatkan kunci API gratis di{' '}
                  <a
                    href="https://console.groq.com/keys"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#2563EB] font-bold underline inline-flex items-center gap-0.5"
                  >
                    console.groq.com <ExternalLink size={10} />
                  </a>
                </p>
              </div>

              <div>
                <label className="block text-xs font-display font-bold uppercase text-[#111111] mb-1">
                  Model AI Groq
                </label>
                <select
                  value={groqModel}
                  onChange={(e) => setGroqModel(e.target.value)}
                  className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-bold text-[#111111] focus:bg-[#FFFDF5] focus:outline-none"
                >
                  <option value="llama-3.3-70b-versatile">llama-3.3-70b-versatile (Rekomendasi Terbaik)</option>
                  <option value="llama-3.1-8b-instant">llama-3.1-8b-instant (Super Cepat)</option>
                  <option value="mixtral-8x7b-32768">mixtral-8x7b-32768</option>
                </select>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleTestGroqConnection}
                  className="text-xs font-bold text-[#2563EB] hover:underline flex items-center gap-1"
                >
                  <Sparkles size={13} />
                  <span>Uji Koneksi Kunci API</span>
                </button>
                {testResult && (
                  <p
                    className={`text-xs mt-1 font-bold ${
                      testResult.ok ? 'text-[#16A34A]' : 'text-[#BA1A1A]'
                    }`}
                  >
                    {testResult.msg}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-neutral-200 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsSettingsModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="font-black bg-[#FFE600]"
            >
              Simpan Pengaturan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
