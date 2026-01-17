import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../types';
import { Send, ShieldCheck, User } from 'lucide-react';

interface SupervisorChatProps {
  messages: ChatMessage[];
  onAskSupervisor: (text: string) => void;
  isTyping: boolean;
}

const SupervisorChat: React.FC<SupervisorChatProps> = ({ messages, onAskSupervisor, isTyping }) => {
  const [inputText, setInputText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onAskSupervisor(inputText);
    setInputText('');
  };

  return (
    <div className="flex flex-col h-full bg-amber-950/10 border-l border-amber-900/20">
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center opacity-40 text-amber-600">
                <ShieldCheck size={32} className="mb-2"/>
                <p className="text-xs font-bold uppercase tracking-wide">Помощь супервайзера</p>
            </div>
        )}
        {messages.map((msg) => {
          const isMe = msg.sender === 'operator';
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex flex-col max-w-[90%] ${isMe ? 'items-end' : 'items-start'}`}>
                  <div className={`px-3 py-2 text-sm border shadow-sm ${
                      isMe 
                      ? 'bg-slate-800 text-slate-300 border-slate-700 rounded-l-lg rounded-tr-lg' 
                      : 'bg-amber-900/40 text-amber-200 border-amber-800/50 rounded-r-lg rounded-tl-lg'
                  }`}>
                    {msg.text}
                  </div>
              </div>
            </div>
          );
        })}
        {isTyping && (
             <div className="text-xs text-amber-500 italic px-4 animate-pulse">Супервайзер пишет...</div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-3 bg-amber-950/20 border-t border-amber-900/30">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Запросить помощь..."
            className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded focus:border-amber-600 outline-none text-sm text-slate-200"
          />
          <button type="submit" disabled={!inputText.trim() || isTyping} className="bg-amber-700 hover:bg-amber-600 text-white px-3 rounded flex items-center justify-center transition-colors">
            <Send size={16} />
          </button>
        </div>
      </form>
    </div>
  );
};

export default SupervisorChat;