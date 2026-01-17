import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';
import { Send, User as UserIcon, MessageSquare, CheckCircle, Clock } from 'lucide-react';

interface ChatInterfaceProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  onCloseTicket: () => void;
  isTyping: boolean;
  isActive: boolean;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, onSendMessage, onCloseTicket, isTyping, isActive }) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText);
    setInputText('');
  };

  if (!isActive) {
      return (
          <div className="h-full flex flex-col items-center justify-center bg-slate-900 text-slate-500">
              <Clock size={48} className="mb-4 opacity-50"/>
              <p className="text-sm font-bold uppercase tracking-widest">Нет активного чата</p>
              <p className="text-xs mt-2 opacity-50">Выберите чат из списка слева</p>
          </div>
      );
  }

  return (
    <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800">
      {/* Chat Header */}
      <div className="h-12 border-b border-slate-800 bg-slate-900 flex items-center justify-between px-4 shadow-sm z-10">
          <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              <span className="text-xs font-bold text-slate-300 uppercase">Чат с клиентом</span>
          </div>
          <button 
            onClick={onCloseTicket}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded text-xs font-bold transition-all shadow-lg shadow-emerald-900/20"
          >
              <CheckCircle size={14} /> ЗАВЕРШИТЬ
          </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar bg-slate-900">
        {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-slate-700">
                <MessageSquare size={32} className="mb-2 opacity-50"/>
                <p className="text-xs uppercase font-bold tracking-wide">Диалог начат</p>
            </div>
        )}
        
        {messages.map((msg) => {
          const isOperator = msg.sender === 'operator';
          const isSystem = msg.sender === 'system';

          if (isSystem) {
            return (
              <div key={msg.id} className="flex justify-center my-4 opacity-60">
                <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                    {msg.text}
                </span>
              </div>
            );
          }

          return (
            <div key={msg.id} className={`flex ${isOperator ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
               <div className={`max-w-[80%] text-sm p-3 shadow-md border ${
                   isOperator 
                   ? 'bg-brand-700 text-white border-brand-600 rounded-l-xl rounded-tr-xl' 
                   : 'bg-slate-800 text-slate-200 border-slate-700 rounded-r-xl rounded-tl-xl'
               }`}>
                   <div className="leading-relaxed">{msg.text}</div>
                   <div className={`text-[9px] mt-1 opacity-50 font-mono ${isOperator ? 'text-brand-200 text-right' : 'text-slate-500'}`}>
                       {msg.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                   </div>
               </div>
            </div>
          );
        })}
        
        {isTyping && (
           <div className="flex justify-start">
               <div className="bg-slate-800 border border-slate-700 rounded-full px-4 py-2 text-xs text-slate-400 flex items-center gap-2">
                   <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce"></span>
                   <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-75"></span>
                   <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-150"></span>
               </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 bg-slate-900 border-t border-slate-800">
        <div className="flex gap-3">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Напишите ответ (Enter)..."
            className="flex-1 px-4 py-3 bg-slate-950 border border-slate-800 rounded-lg focus:border-brand-600 focus:ring-1 focus:ring-brand-900/50 outline-none text-sm text-slate-200 placeholder-slate-600 transition-all"
            autoFocus
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isTyping}
            className="px-5 bg-brand-600 hover:bg-brand-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-lg font-bold transition-all flex items-center justify-center shadow-lg shadow-brand-900/20"
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatInterface;