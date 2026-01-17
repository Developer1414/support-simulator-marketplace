import React from 'react';
import { Session } from '../types';
import { MessageSquare, User, Clock, AlertCircle } from 'lucide-react';

interface ChatListProps {
  sessions: Session[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
}

const ChatList: React.FC<ChatListProps> = ({ sessions, currentSessionId, onSelectSession }) => {
  return (
    <div className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-full">
      <div className="p-4 border-b border-slate-800">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
            Входящие
            <span className="bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded text-[10px] border border-slate-700">{sessions.length}/5</span>
        </h2>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
        {sessions.length === 0 ? (
            <div className="text-center mt-10 opacity-30 px-4">
                <Clock size={32} className="mx-auto mb-2 text-slate-500"/>
                <p className="text-xs text-slate-500 font-bold">Очередь пуста</p>
                <p className="text-[10px] text-slate-600 mt-1">Ожидайте новых обращений...</p>
            </div>
        ) : (
            sessions.map(session => (
                <button
                    key={session.id}
                    onClick={() => onSelectSession(session.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-all relative group ${
                        currentSessionId === session.id 
                        ? 'bg-slate-800 border-brand-600 shadow-lg shadow-brand-900/20' 
                        : 'bg-slate-900 border-slate-800 hover:bg-slate-800 hover:border-slate-700'
                    }`}
                >
                    <div className="flex justify-between items-start mb-1">
                        <span className={`text-xs font-bold truncate max-w-[100px] ${currentSessionId === session.id ? 'text-white' : 'text-slate-400'}`}>
                            {session.userData.name}
                        </span>
                        <span className="text-[9px] text-slate-500 font-mono">
                            {session.lastActivity.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                        </span>
                    </div>
                    
                    <div className="flex items-center gap-2 mb-2">
                        <span className={`text-[9px] px-1.5 rounded uppercase font-bold border ${
                             session.userData.segment === 'Premium' ? 'border-purple-900 text-purple-400 bg-purple-900/20' : 'border-slate-700 text-slate-500 bg-slate-800'
                        }`}>
                            {session.userData.segment}
                        </span>
                    </div>

                    <p className="text-[10px] text-slate-500 truncate">
                        {session.chatMessages[session.chatMessages.length - 1]?.text || '...'}
                    </p>

                    {session.unreadCount > 0 && currentSessionId !== session.id && (
                        <div className="absolute top-2 right-2 w-2 h-2 bg-brand-500 rounded-full animate-pulse shadow-[0_0_5px_#0ea5e9]"></div>
                    )}
                </button>
            ))
        )}
      </div>
    </div>
  );
};

export default ChatList;