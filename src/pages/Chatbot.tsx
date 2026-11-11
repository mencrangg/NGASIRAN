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
  executeSmartLocalAssistant,
} from '../services/groqService';
import { apiRequest } from '../api/client';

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

  // Scrub legacy keys from browser storage to ensure API key is NEVER stored locally
  useEffect(() => {
    localStorage.removeItem('ngasiran_groq_api_key');
    localStorage.removeItem('ngasiran_groq_model');
    localStorage.removeItem('ngasiran_use_local_ai');
  }, []);

  // Settings Modal State: choice between Asisten AI (Groq via backend) and Asisten Lokal
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [aiMode, setAiMode] = useState<'groq' | 'local'>(() => {
    return localStorage.getItem('ngasiran_ai_mode') === 'local' ? 'local' : 'groq';
  });
  const [tempAiMode, setTempAiMode] = useState<'groq' | 'local'>(aiMode);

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

      // Determine whether to use Groq Server-Side API or Smart Local AI Engine
      if (aiMode === 'local') {
        // Use Built-in Smart Local AI Engine with intent parsing & tool calls
        setActiveToolName('Menganalisis data (Asisten Lokal)...');
        const localRes = await executeSmartLocalAssistant(messageContent);
        assistantReply = localRes.reply;
        toolResults = localRes.toolResults;
      } else {
        // Send user's message to Apps Script action "chat" (Server-side tool calling)
        setActiveToolName('Menghubungi Asisten AI Server...');
        const historyPayload = messages.slice(-8).map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await apiRequest('chat', {
          message: messageContent,
          history: historyPayload,
        });

        if (!res.ok) {
          const errText = res.error || 'Gagal memproses pesan.';
          if (errText.includes('GROQ_API_KEY')) {
            assistantReply = `⚠️ **Kunci API Groq Belum Dikonfigurasi di Server Backend**\n\n${errText}\n\n💡 **Petunjuk Pengaturan (Owner/Admin)**:\n1. Buka editor Google Apps Script backend Anda.\n2. Buka menu **Project Settings** (ikon gerigi) > **Script Properties**.\n3. Tambahkan properti **GROQ_API_KEY** dengan nilai Kunci API Groq Anda.\n4. *(Opsional)* Tambahkan properti **GROQ_MODEL** (default: \`openai/gpt-oss-120b\`).\n\n*Anda juga dapat beralih ke mode **Asisten Lokal** melalui tombol Konfigurasi di kanan atas.*`;
          } else {
            assistantReply = `⚠️ Terjadi kendala dari AI Assistant di server:\n\n${errText}\n\n*Tip: Anda juga dapat beralih ke mode Asisten Lokal melalui tombol Konfigurasi di atas.*`;
          }
        } else {
          assistantReply = res.data?.reply || 'Tidak ada balasan dari asisten.';
          if (res.data?.tools_used && res.data.tools_used.length > 0) {
            toolResults = res.data.tools_used.map((tName: string) => ({
              toolCallId: `tool-${Date.now()}-${tName}`,
              name: tName,
              result: {},
              summary: `Tool dieksekusi di server: ${tName}`,
            }));
          }
        }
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
        content: `⚠️ Terjadi kendala saat menghubungi AI Assistant:\n\n${err.message || 'Koneksi gagal.'}\n\n*Tip: Anda dapat beralih ke mode Asisten Lokal di menu Konfigurasi.*`,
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

  const handleOpenSettings = () => {
    setTempAiMode(aiMode);
    setIsSettingsModalOpen(true);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setAiMode(tempAiMode);
    localStorage.setItem('ngasiran_ai_mode', tempAiMode);
    setIsSettingsModalOpen(false);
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
                {aiMode === 'local'
                  ? 'Mode: Asisten Lokal (Offline Fallback)'
                  : 'Mode: Asisten AI (Groq Server)'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleOpenSettings}
            className="px-2.5 py-1.5 bg-[#FFFDF5] hover:bg-neutral-100 rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] font-display font-bold text-xs uppercase flex items-center gap-1 text-[#111111] transition-transform active:translate-x-0.5 active:translate-y-0.5"
            title="Pilih Mesin Asisten AI"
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
      {/* MODAL: PILIHAN MESIN ASISTEN                                   */}
      {/* ============================================================== */}
      <Modal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        title="Pilihan Mesin Asisten"
        maxWidth="md"
      >
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <p className="text-xs text-neutral-600">
            Pilih mesin yang digunakan untuk memproses percakapan dan pertanyaan operasional POS:
          </p>

          <div className="space-y-3">
            {/* Opsi 1: Asisten AI (Groq) */}
            <label
              className={`p-3.5 rounded-[8px] border-[2px] border-[#111111] flex items-start gap-3 cursor-pointer transition-all ${
                tempAiMode === 'groq'
                  ? 'bg-[#FEF9C3] shadow-[3px_3px_0_#111111]'
                  : 'bg-white hover:bg-neutral-50 shadow-[1px_1px_0_#111111]'
              }`}
            >
              <input
                type="radio"
                name="aiEngineChoice"
                checked={tempAiMode === 'groq'}
                onChange={() => setTempAiMode('groq')}
                className="mt-0.5 accent-[#2563EB]"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-display font-black text-xs uppercase tracking-tight text-[#111111]">
                    Asisten AI (Groq)
                  </span>
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.2 bg-[#2563EB] text-white rounded">
                    Rekomendasi
                  </span>
                </div>
                <p className="text-xs text-neutral-700 leading-relaxed">
                  Memproses pertanyaan melalui server backend dengan integrasi model AI Groq dan tool calling otomatis (stok bahan, sisa porsi menu, rekap omzet, dan pesanan terbaru).
                </p>
                <p className="text-[11px] text-neutral-500 font-mono">
                  🔒 Kunci API tersimpan aman di server Google Apps Script (tidak pernah masuk ke browser).
                </p>
              </div>
            </label>

            {/* Opsi 2: Asisten Lokal */}
            <label
              className={`p-3.5 rounded-[8px] border-[2px] border-[#111111] flex items-start gap-3 cursor-pointer transition-all ${
                tempAiMode === 'local'
                  ? 'bg-[#FEF9C3] shadow-[3px_3px_0_#111111]'
                  : 'bg-white hover:bg-neutral-50 shadow-[1px_1px_0_#111111]'
              }`}
            >
              <input
                type="radio"
                name="aiEngineChoice"
                checked={tempAiMode === 'local'}
                onChange={() => setTempAiMode('local')}
                className="mt-0.5 accent-[#2563EB]"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-display font-black text-xs uppercase tracking-tight text-[#111111]">
                    Asisten Lokal
                  </span>
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.2 bg-[#A3E635] text-[#111111] border border-[#111111] rounded">
                    Offline Fallback
                  </span>
                </div>
                <p className="text-xs text-neutral-700 leading-relaxed">
                  Berjalan 100% mandiri di dalam browser menggunakan analisis intent lokal. Cocok jika server belum memiliki kunci API atau perangkat sedang offline.
                </p>
              </div>
            </label>
          </div>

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
              Simpan Pilihan
            </Button>
          </div>
        </form>
      </Modal>
            >
              Simpan Pengaturan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
