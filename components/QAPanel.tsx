import React, { useRef, useEffect } from 'react';
import { QACheck } from '../types';
import { CheckCircle, XCircle, AlertOctagon, ShieldAlert, Activity } from 'lucide-react';

interface QAPanelProps {
  checks: QACheck[];
}

const QAPanel: React.FC<QAPanelProps> = ({ checks }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [checks]);

  return (
    <div className="flex flex-col h-full bg-slate-900/50">
      <div className="p-2 border-b border-slate-800 bg-slate-900 flex justify-between items-center">
        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <Activity size={12} /> Live Security Feed
        </h3>
        <span className="text-[10px] font-mono text-slate-600">AUTO-AUDIT ENABLED</span>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar font-mono">
        {checks.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-700 gap-2">
            <ShieldAlert size={24} className="opacity-20 animate-pulse" />
            <p className="text-[10px]">Ожидание действий оператора...</p>
          </div>
        )}
        {checks.map((check) => (
          <div 
            key={check.id} 
            className={`p-2 rounded border-l-2 text-xs transition-all duration-300 ${
              check.type === 'SECURITY' 
                 ? check.isCritical
                    ? 'bg-red-950/30 border-red-500 text-red-200'
                    : 'bg-slate-800 border-brand-500 text-brand-100'
                 : check.score < 70 
                      ? 'bg-yellow-900/10 border-yellow-600 text-yellow-100' 
                      : 'bg-emerald-900/10 border-emerald-600 text-emerald-100'
            }`}
          >
            <div className="flex justify-between items-start">
               <span className="font-bold flex items-center gap-2">
                  {check.type === 'SECURITY' ? (
                     check.isCritical ? <AlertOctagon size={12} className="text-red-500"/> : <ShieldAlert size={12} className="text-brand-500"/>
                  ) : (
                     check.score > 80 ? <CheckCircle size={12} className="text-emerald-500"/> : <XCircle size={12} className="text-yellow-500"/>
                  )}
                  {check.type === 'SECURITY' ? (check.isCritical ? 'ALERT' : 'LOG') : `QA: ${check.score}`}
               </span>
               <span className="opacity-50 text-[10px]">
                   {new Date().toLocaleTimeString().slice(0,5)}
               </span>
            </div>
            <p className="mt-1 opacity-80 leading-tight">{check.comment}</p>
            {check.penaltyAmount > 0 && (
                <div className="mt-1 text-red-400 font-bold text-[10px]">ШТРАФ: ${check.penaltyAmount}</div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default QAPanel;