import React, { useState, useEffect, useCallback, useRef } from 'react';
import { UserData, ChatMessage, OperatorStats, QACheck, WalletTransaction, Session } from './types';
import * as geminiService from './services/geminiService';
import UserCabinet from './components/UserCabinet';
import ChatInterface from './components/ChatInterface';
import SupervisorChat from './components/SupervisorChat';
import QAPanel from './components/QAPanel';
import OperatorDashboard from './components/OperatorDashboard';
import ChatList from './components/ChatList';
import { 
    LayoutDashboard, 
    MessageSquare, 
    ShieldCheck, 
    LogOut, 
    PlayCircle,
    StopCircle,
    Bell,
    Loader2
} from 'lucide-react';

const Loader = () => (
  <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-center justify-center backdrop-blur-sm animate-fadeIn">
    <div className="bg-slate-800 border border-slate-600 p-8 rounded-2xl flex flex-col items-center shadow-2xl">
       <Loader2 size={40} className="text-brand-500 animate-spin mb-4" />
       <p className="text-white font-bold text-lg animate-pulse">Обработка ИИ...</p>
       <p className="text-slate-400 text-xs mt-2">Пожалуйста, подождите</p>
    </div>
  </div>
);

const App: React.FC = () => {
  // --- APP STATE ---
  const [shiftStatus, setShiftStatus] = useState<'offline' | 'active' | 'summary'>('offline');
  const [currentView, setCurrentView] = useState<'workspace' | 'dashboard'>('workspace');
  const [rightPanelTab, setRightPanelTab] = useState<'client' | 'supervisor'>('client');
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  
  // --- MULTI-SESSION STATE ---
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  
  // --- GLOBAL STATS ---
  const [qaChecks, setQaChecks] = useState<QACheck[]>([]); // Global feed
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [stats, setStats] = useState<OperatorStats>({
    chatsHandled: 0,
    averageResponseTime: 0,
    kpiScore: 100,
    balance: 0.00,
    strikes: 0,
    totalFines: 0,
    successfulResolutions: 0,
    shiftDurationMinutes: 0
  });

  // --- REFS for Timers ---
  const shiftTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const incomingChatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // --- SESSION MANAGEMENT ---

  const createNewSession = async () => {
      try {
          const userData = await geminiService.generateInitialUserData();
          const sessionId = userData.id;
          
          const initialMsg: ChatMessage = {
              id: `sys-${Date.now()}`,
              sender: 'system',
              text: 'Клиент подключился к диалогу.',
              timestamp: new Date()
          };

          const newSession: Session = {
              id: sessionId,
              userData,
              chatMessages: [initialMsg],
              supervisorMessages: [],
              isClientTyping: true,
              isSupervisorTyping: false,
              unreadCount: 1,
              lastActivity: new Date(),
              status: 'active'
          };

          setSessions(prev => [...prev, newSession]);
          
          // Generate first client message
          setTimeout(async () => {
              const text = await geminiService.generateClientResponse(userData, []);
              addMessageToSession(sessionId, {
                  id: `cl-${Date.now()}`,
                  sender: 'client',
                  text: text,
                  timestamp: new Date()
              });
              setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, isClientTyping: false } : s));
          }, 2000);

      } catch (e) {
          console.error("Failed to create session", e);
      }
  };

  const addMessageToSession = (sessionId: string, msg: ChatMessage) => {
      setSessions(prev => prev.map(s => {
          if (s.id === sessionId) {
              return {
                  ...s,
                  chatMessages: [...s.chatMessages, msg],
                  lastActivity: new Date(),
                  unreadCount: currentSessionId === sessionId ? 0 : s.unreadCount + 1
              };
          }
          return s;
      }));
  };

  // --- GAME LOOP ---

  const startShift = () => {
      setShiftStatus('active');
      setStats(prev => ({ ...prev, shiftDurationMinutes: 0 }));
      
      // Shift Timer
      shiftTimerRef.current = setInterval(() => {
          setStats(prev => ({ ...prev, shiftDurationMinutes: prev.shiftDurationMinutes + 1 }));
      }, 60000); // Every minute

      // Incoming Chat Loop
      incomingChatTimerRef.current = setInterval(() => {
          setSessions(currentSessions => {
              if (currentSessions.length < 5 && Math.random() > 0.6) { // 40% chance every 5s if slots available
                  createNewSession();
              }
              return currentSessions;
          });
      }, 5000);
  };

  const endShift = () => {
      setShiftStatus('summary');
      if (shiftTimerRef.current) clearInterval(shiftTimerRef.current);
      if (incomingChatTimerRef.current) clearInterval(incomingChatTimerRef.current);
      setSessions([]);
      setCurrentSessionId(null);
  };

  // --- ACTIONS ---

  const handleSendMessage = async (text: string) => {
      if (!currentSessionId) return;
      const activeSession = sessions.find(s => s.id === currentSessionId);
      if (!activeSession) return;

      const opMsg: ChatMessage = {
          id: `op-${Date.now()}`,
          sender: 'operator',
          text,
          timestamp: new Date()
      };

      addMessageToSession(currentSessionId, opMsg);

      // QA Check (Silent, doesn't block UI)
      geminiService.performQACheck(text, activeSession.userData.currentIssueContext).then(res => {
          const qa: QACheck = {
              id: `qa-${Date.now()}`,
              relatedMessageId: opMsg.id,
              score: res.score,
              comment: res.comment,
              isCritical: res.isCritical,
              penaltyAmount: res.penalty,
              type: 'QA'
          };
          setQaChecks(prev => [qa, ...prev]);
          updateStats(-res.penalty, res.isCritical); 
      });

      // Client Reply
      setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, isClientTyping: true } : s));
      
      setTimeout(async () => {
          setSessions(current => {
             const sess = current.find(s => s.id === currentSessionId);
             if(!sess) return current;

             geminiService.generateClientResponse(sess.userData, [...sess.chatMessages, opMsg]).then(reply => {
                 addMessageToSession(sess.id, {
                     id: `cl-${Date.now()}`,
                     sender: 'client',
                     text: reply,
                     timestamp: new Date()
                 });
                 setSessions(p => p.map(s => s.id === sess.id ? { ...s, isClientTyping: false } : s));
             });
             return current;
          });
      }, 1500 + Math.random() * 2000);
  };

  const handleCloseTicket = async () => {
      if (!currentSessionId) return;
      const session = sessions.find(s => s.id === currentSessionId);
      if (!session) return;

      const confirmClose = confirm("Завершить диалог? Если клиент не удовлетворен, вы получите штраф.");
      if (!confirmClose) return;

      setIsGlobalLoading(true);
      try {
        // Analyze Resolution
        const result = await geminiService.analyzeResolution(session.chatMessages);
        
        let reward = 50; 
        let fine = 0;

        if (result.sentiment === 'negative') {
            reward = 0;
            fine = 500;
            alert(`ОШИБКА! Клиент недоволен. Штраф: ${fine}₽\nИтог: ${result.summary}`);
        } else {
            alert(`УСПЕХ! Тикет закрыт. Награда: ${reward}₽`);
        }

        updateStats(reward - fine, false);
        if (result.sentiment === 'positive') {
            setStats(prev => ({ ...prev, successfulResolutions: prev.successfulResolutions + 1 }));
        }

        // Remove Session
        setSessions(prev => prev.filter(s => s.id !== currentSessionId));
        setCurrentSessionId(null);
      } catch (e) {
          alert("Ошибка при закрытии тикета. Попробуйте еще раз.");
      } finally {
          setIsGlobalLoading(false);
      }
  };

  const handleUserDataUpdate = async (newData: UserData, desc: string) => {
      if (!currentSessionId) return;
      
      setIsGlobalLoading(true);
      try {
        // Update local session data
        setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, userData: newData } : s));

        // Security Check
        const secCheck = await geminiService.performSecurityCheck(desc, newData.currentIssueContext);
        
        const qaLog: QACheck = {
            id: `act-${Date.now()}`,
            relatedMessageId: 'action',
            score: secCheck.isAllowed ? 100 : 0,
            comment: secCheck.reason,
            isCritical: secCheck.isCritical,
            penaltyAmount: secCheck.penalty,
            type: 'SECURITY'
        };
        setQaChecks(prev => [qaLog, ...prev]);
        
        if (secCheck.penalty > 0) {
            updateStats(-secCheck.penalty, secCheck.isCritical);
        }

        alert(`Действие "${desc}" обработано.\nСтатус: ${secCheck.isAllowed ? 'РАЗРЕШЕНО' : 'ЗАПРЕЩЕНО'}\nШтраф: ${secCheck.penalty}₽\nПричина: ${secCheck.reason}`);
      } catch (e) {
          console.error(e);
          alert("Ошибка обработки действия. Попробуйте еще раз.");
      } finally {
          setIsGlobalLoading(false);
      }
  };

  const handleSupervisorAsk = async (text: string) => {
      if (!currentSessionId) return;
      
      setSessions(prev => prev.map(s => s.id === currentSessionId ? {
          ...s,
          supervisorMessages: [...s.supervisorMessages, { id: `sq-${Date.now()}`, sender: 'operator', text, timestamp: new Date() }],
          isSupervisorTyping: true
      } : s));

      // Don't block UI for supervisor, allow parallel work
      const session = sessions.find(s => s.id === currentSessionId);
      if (!session) return;

      geminiService.askSupervisor(text, session.userData, session.chatMessages).then(answer => {
        setSessions(prev => prev.map(s => s.id === currentSessionId ? {
            ...s,
            supervisorMessages: [...s.supervisorMessages, { id: `sa-${Date.now()}`, sender: 'supervisor', text: answer, timestamp: new Date() }],
            isSupervisorTyping: false
        } : s));
      });
  };

  const updateStats = (amount: number, isStrike: boolean) => {
      setStats(prev => {
          const newStrikes = isStrike ? prev.strikes + 1 : prev.strikes;
          if (newStrikes >= 3) {
              alert("КРИТИЧЕСКАЯ ОШИБКА. ДОСТУП ПРЕКРАЩЕН.");
              endShift();
          }

          if (amount !== 0) {
              setTransactions(txs => [...txs, {
                  id: `tx-${Date.now()}`,
                  amount: Math.abs(amount),
                  type: amount > 0 ? 'earning' : 'fine',
                  description: amount > 0 ? 'Начисление за тикет' : 'Штраф',
                  date: new Date()
              }]);
          }

          return {
              ...prev,
              balance: prev.balance + amount,
              totalFines: amount < 0 ? prev.totalFines + Math.abs(amount) : prev.totalFines,
              chatsHandled: amount > 0 ? prev.chatsHandled + 1 : prev.chatsHandled,
              strikes: newStrikes
          };
      });
  };

  // --- VIEWS RENDERERS ---

  if (shiftStatus === 'offline') {
      return (
          <div className="h-screen bg-slate-900 flex flex-col items-center justify-center text-slate-200 font-sans p-4">
              <div className="bg-slate-800 p-8 rounded-2xl border border-slate-700 shadow-2xl max-w-md w-full text-center">
                  <div className="w-20 h-20 bg-brand-900/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-brand-500/30">
                      <ShieldCheck size={40} className="text-brand-500" />
                  </div>
                  <h1 className="text-2xl font-bold uppercase tracking-wider mb-2">CRM System v4.0</h1>
                  <p className="text-slate-400 mb-8 text-sm">Авторизация успешна. Готовность к смене.</p>
                  <button 
                    onClick={startShift}
                    className="w-full py-4 bg-brand-600 hover:bg-brand-500 text-white rounded-lg font-bold uppercase tracking-widest transition-all shadow-lg shadow-brand-900/50 flex items-center justify-center gap-3 active:scale-95"
                  >
                      <PlayCircle size={20} /> Начать Смену
                  </button>
              </div>
          </div>
      );
  }

  if (shiftStatus === 'summary') {
      return (
          <div className="h-screen bg-slate-900 flex flex-col items-center justify-center text-slate-200 font-sans p-4">
              <div className="bg-slate-800 p-8 rounded-2xl border border-slate-700 shadow-2xl max-w-md w-full">
                  <h2 className="text-2xl font-bold text-center mb-6 uppercase">Отчет за смену</h2>
                  
                  <div className="space-y-4 mb-8">
                      <div className="flex justify-between p-3 bg-slate-900 rounded border border-slate-700">
                          <span className="text-slate-400">Заработано</span>
                          <span className="font-mono font-bold text-emerald-400">{stats.balance.toFixed(0)} ₽</span>
                      </div>
                      <div className="flex justify-between p-3 bg-slate-900 rounded border border-slate-700">
                          <span className="text-slate-400">Штрафы</span>
                          <span className="font-mono font-bold text-red-400">{stats.totalFines} ₽</span>
                      </div>
                      <div className="flex justify-between p-3 bg-slate-900 rounded border border-slate-700">
                          <span className="text-slate-400">Обработано чатов</span>
                          <span className="font-bold text-white">{stats.chatsHandled}</span>
                      </div>
                  </div>

                  <button 
                    onClick={() => setShiftStatus('offline')}
                    className="w-full py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-bold uppercase transition-all active:scale-95"
                  >
                      Выход в меню
                  </button>
              </div>
          </div>
      );
  }

  const activeSession = sessions.find(s => s.id === currentSessionId);

  return (
    <div className="flex h-screen bg-slate-950 font-sans text-slate-200 overflow-hidden relative">
        {isGlobalLoading && <Loader />}
        
        {/* 1. SIDEBAR (Icons) */}
        <div className="w-16 bg-slate-900 flex flex-col items-center py-4 gap-4 z-30 border-r border-slate-800">
            <div className="p-2 bg-brand-600 rounded-lg text-white mb-4 shadow-lg shadow-brand-900/50">
                <ShieldCheck size={24} />
            </div>
            
            <button onClick={() => setCurrentView('workspace')} className={`p-3 rounded-xl transition-all ${currentView === 'workspace' ? 'bg-slate-800 text-brand-400' : 'text-slate-500 hover:bg-slate-800/50'}`}>
                <MessageSquare size={20} />
            </button>
            <button onClick={() => setCurrentView('dashboard')} className={`p-3 rounded-xl transition-all ${currentView === 'dashboard' ? 'bg-slate-800 text-brand-400' : 'text-slate-500 hover:bg-slate-800/50'}`}>
                <LayoutDashboard size={20} />
            </button>
            
            <div className="mt-auto flex flex-col gap-4">
                 <button onClick={endShift} className="p-3 text-red-500 hover:bg-red-900/20 rounded-xl" title="Завершить смену">
                     <StopCircle size={20} />
                 </button>
            </div>
        </div>

        {currentView === 'workspace' ? (
            <>
                {/* 2. INBOX LIST */}
                <ChatList 
                    sessions={sessions} 
                    currentSessionId={currentSessionId} 
                    onSelectSession={setCurrentSessionId} 
                />

                {/* 3. WORKSPACE AREA */}
                <div className="flex-1 flex min-w-0">
                    {/* 3a. CABINET (Left) */}
                    <div className="w-[55%] flex flex-col border-r border-slate-800 bg-slate-900">
                        {activeSession ? (
                            <>
                                <div className="flex-1 overflow-hidden relative">
                                    <UserCabinet userData={activeSession.userData} onUpdateData={handleUserDataUpdate} />
                                </div>
                                <div className="h-[25%] border-t border-slate-800 bg-slate-900 overflow-hidden">
                                    <QAPanel checks={qaChecks} />
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-slate-600">
                                <MessageSquare size={48} className="mb-4 opacity-20"/>
                                <p className="font-bold uppercase tracking-widest">Выберите чат</p>
                            </div>
                        )}
                    </div>

                    {/* 3b. COMMUNICATION (Right) */}
                    <div className="w-[45%] flex flex-col bg-slate-900">
                         {/* Header/Tabs */}
                         {activeSession && (
                            <div className="flex bg-slate-900 border-b border-slate-800">
                                <button 
                                    onClick={() => setRightPanelTab('client')}
                                    className={`flex-1 py-3 text-xs font-bold uppercase border-b-2 transition-colors ${rightPanelTab === 'client' ? 'border-brand-500 text-brand-400 bg-slate-800' : 'border-transparent text-slate-500 hover:bg-slate-800/50'}`}
                                >
                                    Чат
                                </button>
                                <button 
                                    onClick={() => setRightPanelTab('supervisor')}
                                    className={`flex-1 py-3 text-xs font-bold uppercase border-b-2 transition-colors ${rightPanelTab === 'supervisor' ? 'border-amber-500 text-amber-400 bg-slate-800' : 'border-transparent text-slate-500 hover:bg-slate-800/50'}`}
                                >
                                    Супервайзер
                                </button>
                            </div>
                         )}

                         <div className="flex-1 overflow-hidden relative">
                             {activeSession ? (
                                rightPanelTab === 'client' ? (
                                    <ChatInterface 
                                        messages={activeSession.chatMessages} 
                                        onSendMessage={handleSendMessage}
                                        onCloseTicket={handleCloseTicket}
                                        isTyping={activeSession.isClientTyping} 
                                        isActive={true}
                                    />
                                ) : (
                                    <SupervisorChat 
                                        messages={activeSession.supervisorMessages}
                                        onAskSupervisor={handleSupervisorAsk}
                                        isTyping={activeSession.isSupervisorTyping}
                                    />
                                )
                             ) : (
                                 <ChatInterface messages={[]} onSendMessage={()=>{}} onCloseTicket={()=>{}} isTyping={false} isActive={false} />
                             )}
                         </div>
                    </div>
                </div>
            </>
        ) : (
            <div className="flex-1 overflow-hidden bg-slate-900 p-8">
                <OperatorDashboard stats={stats} transactions={transactions} onWithdraw={() => updateStats(-stats.balance, false)} />
            </div>
        )}
    </div>
  );
};

export default App;