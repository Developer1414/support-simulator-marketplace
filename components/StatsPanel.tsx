import React from 'react';
import { OperatorStats } from '../types';
import { DollarSign, Activity, AlertTriangle, Wallet } from 'lucide-react';

interface StatsPanelProps {
  stats: OperatorStats;
  onClick: () => void;
}

const StatsPanel: React.FC<StatsPanelProps> = ({ stats, onClick }) => {
  const isDanger = stats.balance < 0;

  return (
    <button 
        onClick={onClick}
        className="flex items-center gap-4 bg-slate-900/80 hover:bg-slate-800 px-4 py-2 rounded-lg border border-slate-700/50 transition-all group"
    >
        <div className="flex items-center gap-2 border-r border-slate-700 pr-4">
          <Wallet size={16} className="text-brand-400 group-hover:text-brand-300"/>
          <div className="flex flex-col items-start">
             <span className="text-slate-500 text-[9px] uppercase font-bold leading-none mb-0.5">Баланс</span>
             <span className={`text-sm font-mono font-bold leading-none ${isDanger ? 'text-red-400' : 'text-emerald-400'}`}>
                ₽{stats.balance.toFixed(0)}
             </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
           <div className="flex flex-col items-start">
             <span className="text-slate-500 text-[9px] uppercase font-bold leading-none mb-0.5">Штрафы</span>
             <div className="flex gap-1">
                {[1, 2, 3].map((i) => (
                <div
                    key={i}
                    className={`w-2 h-2 rounded-full ${i <= stats.strikes ? 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.8)]' : 'bg-slate-700'}`}
                />
                ))}
            </div>
           </div>
        </div>
    </button>
  );
};

export default StatsPanel;