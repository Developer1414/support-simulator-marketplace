import React from 'react';
import { OperatorStats, WalletTransaction } from '../types';
import { TrendingUp, DollarSign, AlertTriangle, ShieldCheck, Wallet, ArrowUpRight, ArrowDownRight, Download } from 'lucide-react';

interface OperatorDashboardProps {
  stats: OperatorStats;
  transactions: WalletTransaction[];
  onWithdraw: () => void;
}

const OperatorDashboard: React.FC<OperatorDashboardProps> = ({ stats, transactions, onWithdraw }) => {
  
  const handleDownloadReport = () => {
    const safeTransactions = transactions || [];
    if (safeTransactions.length === 0) {
        alert("Нет данных для выписки.");
        return;
    }

    const headers = "ID,Date,Type,Amount,Description\n";
    const rows = safeTransactions.map(t => 
        `${t.id},${t.date.toISOString()},${t.type},${t.amount},${t.description}`
    ).join("\n");
    
    const csvContent = headers + rows;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `statement_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleWithdrawClick = () => {
      if(stats.balance <= 0) {
        alert("Недостаточно средств для вывода.");
        return;
      }
      const confirmWithdraw = confirm(`Вы подтверждаете вывод средств в размере ${stats.balance.toFixed(2)}₽?`);
      if(confirmWithdraw) {
          onWithdraw();
          alert("Заявка на вывод создана. Средства поступят в течение 24 часов.");
      }
  };

  const safeTransactions = transactions || [];

  return (
    <div className="h-full bg-slate-900 p-6 overflow-y-auto custom-scrollbar">
      <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
        <div className="bg-brand-600 p-2 rounded-lg"><Wallet size={24} /></div>
        Личный Кабинет Оператора
      </h2>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
          <p className="text-slate-400 text-xs font-bold uppercase mb-2">Текущий Баланс</p>
          <div className="flex items-baseline gap-2">
             <span className="text-3xl font-mono font-bold text-emerald-400">₽{stats.balance.toFixed(2)}</span>
          </div>
          <button 
             onClick={handleWithdrawClick}
             disabled={stats.balance <= 0}
             className="mt-4 w-full py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg text-sm font-bold transition-all shadow-lg shadow-emerald-900/20 active:scale-95 flex items-center justify-center gap-2"
          >
             ВЫВЕСТИ СРЕДСТВА
          </button>
        </div>

        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
           <p className="text-slate-400 text-xs font-bold uppercase mb-2">Рейтинг KPI</p>
           <div className="flex items-center gap-4">
              <div className="relative w-16 h-16">
                 <svg className="w-full h-full" viewBox="0 0 36 36">
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#1e293b" strokeWidth="3" />
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke={stats.kpiScore > 80 ? "#10b981" : "#f59e0b"} strokeWidth="3" strokeDasharray={`${stats.kpiScore}, 100`} />
                 </svg>
                 <div className="absolute inset-0 flex items-center justify-center font-bold text-white text-sm">{stats.kpiScore.toFixed(0)}%</div>
              </div>
              <div className="text-sm text-slate-400">
                 <p>Чатов: {stats.chatsHandled}</p>
                 <p>Успех: {stats.successfulResolutions}</p>
              </div>
           </div>
        </div>

        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
          <p className="text-slate-400 text-xs font-bold uppercase mb-2">Штрафы и Ошибки</p>
          <p className="text-2xl font-bold text-red-400">₽{stats.totalFines}</p>
          <div className="flex gap-1 mt-2">
            {[1, 2, 3].map((i) => (
               <div key={i} className={`h-2 flex-1 rounded ${i <= stats.strikes ? 'bg-red-500' : 'bg-slate-700'}`}></div>
            ))}
          </div>
          <p className="text-[10px] text-slate-500 mt-2">3 страйка = Увольнение</p>
        </div>
      </div>

      {/* Transaction History */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
         <div className="p-4 border-b border-slate-700 flex justify-between items-center">
            <h3 className="font-bold text-white">История операций</h3>
            <button 
                onClick={handleDownloadReport}
                className="flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300 hover:underline active:text-brand-200 transition-colors"
            >
                <Download size={12} /> Скачать выписку (CSV)
            </button>
         </div>
         <div className="divide-y divide-slate-700">
            {safeTransactions.length === 0 && (
                <div className="p-8 text-center text-slate-500 text-sm">История транзакций пуста</div>
            )}
            {safeTransactions.slice().reverse().map(tx => (
               <div key={tx.id} className="p-4 flex justify-between items-center hover:bg-slate-700/30 transition-colors">
                  <div className="flex items-center gap-3">
                     <div className={`p-2 rounded-full ${
                        tx.type === 'earning' ? 'bg-emerald-500/10 text-emerald-500' :
                        tx.type === 'fine' ? 'bg-red-500/10 text-red-500' :
                        'bg-blue-500/10 text-blue-500'
                     }`}>
                        {tx.type === 'earning' ? <ArrowUpRight size={18} /> : 
                         tx.type === 'fine' ? <AlertTriangle size={18} /> : <ArrowDownRight size={18} />}
                     </div>
                     <div>
                        <p className="text-sm font-medium text-slate-200">{tx.description}</p>
                        <p className="text-xs text-slate-500">{tx.date.toLocaleString()}</p>
                     </div>
                  </div>
                  <span className={`font-mono font-bold ${
                      tx.type === 'earning' ? 'text-emerald-400' : 
                      tx.type === 'fine' ? 'text-red-400' : 'text-slate-400'
                  }`}>
                      {tx.type !== 'earning' && '-'}{tx.amount.toFixed(2)} ₽
                  </span>
               </div>
            ))}
         </div>
      </div>
    </div>
  );
};

export default OperatorDashboard;