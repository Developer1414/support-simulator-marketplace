import React, { useState } from 'react';
import { UserData, Order, UserSegment, OrderStatus } from '../types';
import { Save, X, Edit2, Ban, ShieldAlert, CreditCard, Activity, Smartphone, Users, FileText, Lock, Copy, Check, Download } from 'lucide-react';

interface UserCabinetProps {
  userData: UserData;
  onUpdateData: (newData: UserData, actionDescription: string) => void;
}

const Field: React.FC<{ label: string; value: string | number | boolean; className?: string }> = ({ label, value, className = '' }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
      const text = String(value);
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1000);
  };

  return (
    <div className={`flex flex-col mb-3 ${className}`}>
      <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">{label}</span>
      <button 
        onClick={handleCopy}
        className="text-left w-full text-sm text-slate-200 font-mono bg-slate-900 border border-slate-700 px-3 py-1.5 rounded truncate block hover:border-slate-500 hover:bg-slate-800 transition-all cursor-copy select-all group relative active:scale-[0.99]"
      >
        {value === true ? 'ДА' : value === false ? 'НЕТ' : value || '—'}
        {copied && (
            <span className="absolute right-2 top-1.5 text-emerald-400 bg-slate-900/90 px-1 rounded text-[10px] font-bold flex items-center animate-fadeIn">
                <Check size={10} className="mr-1"/> Copied
            </span>
        )}
      </button>
    </div>
  );
};

const UserCabinet: React.FC<UserCabinetProps> = ({ userData, onUpdateData }) => {
  const [activeTab, setActiveTab] = useState<'info' | 'orders' | 'billing' | 'security' | 'logs'>('info');
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ ...userData });

  const handleSave = () => {
    onUpdateData({ ...userData, ...editForm }, "Изменение персональных данных");
    setIsEditing(false);
  };

  const handleAction = (name: string, isCritical = false) => {
      // Prompt user for reason
      const reason = prompt(`Введите основание для действия "${name}":`);
      
      if (reason !== null && reason.trim() !== "") {
          // If confirmed, trigger update which will trigger Security Check in App.tsx
          onUpdateData(userData, `${name}. Основание: ${reason}`);
      }
  };

  const handleDownloadLogs = () => {
      if (!userData.systemLogs || userData.systemLogs.length === 0) {
          alert("Логов нет.");
          return;
      }
      
      const content = userData.systemLogs.map(l => `[${l.date}] ${l.action} - IP: ${l.ip} - Device: ${l.device}`).join("\n");
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `logs_${userData.id}.txt`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Also log this action
      onUpdateData(userData, "Выгрузка логов. Основание: Запрос оператора");
  };

  // Safe slicing helper
  const safeSlice = (str: string | undefined, len: number) => (str || '').slice(0, len);

  return (
    <div className="flex flex-col h-full bg-slate-800 text-slate-200 font-sans text-sm border-r border-slate-700">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-slate-700 bg-slate-800">
        <div className="flex items-center gap-3">
            <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${
                userData.segment === UserSegment.VIP ? 'bg-purple-900/30 text-purple-400 border-purple-800' :
                userData.segment === UserSegment.BLOCKED ? 'bg-red-900/30 text-red-400 border-red-800' :
                'bg-slate-700 text-slate-400 border-slate-600'
            }`}>
                {userData.segment}
            </span>
            <span className="text-xs font-mono text-slate-500">ID: {safeSlice(userData.id, 8)}</span>
        </div>
        <div className="flex gap-2">
            {!isEditing && (
                <>
                <button onClick={() => setIsEditing(true)} className="p-1.5 hover:bg-slate-700 rounded text-slate-400 border border-transparent hover:border-slate-600 transition-all active:scale-90" title="Редактировать">
                    <Edit2 size={14} />
                </button>
                <button onClick={() => handleAction('Блокировка', true)} className="p-1.5 hover:bg-red-900/50 rounded text-red-500 border border-transparent hover:border-red-800 transition-all active:scale-90" title="Заблокировать">
                    <Ban size={14} />
                </button>
                </>
            )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-700 bg-slate-900 overflow-x-auto scrollbar-hide">
        {['info', 'orders', 'billing', 'security', 'logs'].map(tab => (
            <button 
                key={tab}
                onClick={() => setActiveTab(tab as any)} 
                className={`flex-1 py-3 px-2 text-[10px] font-bold uppercase border-b-2 min-w-[60px] transition-colors ${activeTab === tab ? 'border-brand-500 text-brand-400 bg-slate-800' : 'border-transparent text-slate-500 hover:bg-slate-800/50'}`}
            >
                {tab === 'info' ? 'Анкета' : tab === 'orders' ? `Заказы (${userData.orders.length})` : tab === 'billing' ? 'Финансы' : tab === 'security' ? 'Безопасность' : 'Логи'}
            </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 bg-slate-800 custom-scrollbar">
        {activeTab === 'info' && (
            isEditing ? (
                <div className="space-y-4 bg-slate-900 p-4 border border-slate-700 rounded animate-fadeIn">
                    <h3 className="text-xs font-bold uppercase text-brand-400 mb-2">Режим редактирования</h3>
                    <input className="w-full bg-slate-800 border border-slate-600 p-2 rounded text-sm text-white" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} placeholder="ФИО" />
                    <input className="w-full bg-slate-800 border border-slate-600 p-2 rounded text-sm text-white" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} placeholder="Email" />
                    <input className="w-full bg-slate-800 border border-slate-600 p-2 rounded text-sm text-white" value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} placeholder="Телефон" />
                    <div className="flex gap-2 pt-2">
                        <button onClick={handleSave} className="flex-1 bg-brand-600 hover:bg-brand-500 text-white py-2 rounded text-xs font-bold transition-all active:scale-95">СОХРАНИТЬ</button>
                        <button onClick={() => setIsEditing(false)} className="px-4 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded transition-all active:scale-95">ОТМЕНА</button>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    <Field label="ФИО" value={userData.name} className="col-span-2" />
                    <Field label="Email" value={`${userData.email} (${userData.isEmailVerified ? '✓' : '✗'})`} />
                    <Field label="Телефон" value={userData.phone} />
                    <Field label="Дата Рождения" value={userData.birthDate} />
                    <Field label="Паспорт" value={`${userData.passportSeries} ${userData.passportNumber}`} />
                    <Field label="ИНН" value={userData.inn} />
                    <Field label="Адрес регистрации" value={userData.addresses[0]?.fullAddress || '-'} className="col-span-2" />
                    <div className="col-span-2 mt-4 p-3 bg-yellow-900/10 border border-yellow-700/30 rounded">
                        <div className="text-[10px] text-yellow-500 font-bold uppercase mb-1">Заметки</div>
                        <p className="text-xs text-yellow-200/80">{userData.notes}</p>
                    </div>
                </div>
            )
        )}

        {activeTab === 'orders' && (
             <div className="space-y-3">
                 {userData.orders.map(order => (
                     <div key={order.id} className="bg-slate-900 border border-slate-700 rounded p-3 hover:border-slate-500 transition-colors">
                         <div className="flex justify-between items-start mb-2 border-b border-slate-800 pb-2">
                             <span className="text-xs font-mono font-bold text-brand-400">{order.id}</span>
                             <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${order.status === 'Доставлен' ? 'bg-emerald-900/30 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>{order.status}</span>
                         </div>
                         <div className="text-xs text-slate-400 mb-2 font-mono">
                             {order.items.join(', ')}
                         </div>
                         <div className="flex justify-between items-center mb-3">
                             <span className="text-xs text-slate-500">Трек: {order.trackingNumber || '-'}</span>
                             <span className="font-bold text-slate-200">{order.total} ₽</span>
                         </div>
                         <div className="grid grid-cols-2 gap-2">
                             <button onClick={() => handleAction(`Возврат заказа ${order.id}`)} className="py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-[10px] font-bold text-slate-300 transition-all active:scale-95">ВОЗВРАТ</button>
                             <button onClick={() => handleAction(`Изменение трека ${order.id}`)} className="py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-[10px] font-bold text-slate-300 transition-all active:scale-95">ТРЕК-НОМЕР</button>
                         </div>
                     </div>
                 ))}
             </div>
        )}

        {activeTab === 'billing' && (
             <div className="space-y-4">
                 <div className="p-3 bg-slate-900 rounded border border-slate-700">
                     <h4 className="text-[10px] font-bold uppercase text-slate-500 mb-2">Методы оплаты</h4>
                     <div className="flex items-center gap-3 p-2 bg-slate-800 rounded border border-slate-700 mb-2">
                         <CreditCard size={16} className="text-slate-400"/>
                         <span className="font-mono text-xs text-slate-300">4276 •••• •••• 9999</span>
                         <span className="text-[9px] bg-green-900/30 text-green-400 px-1 rounded ml-auto">ACTIVE</span>
                     </div>
                     <button onClick={() => handleAction("Отвязка карты")} className="w-full py-1.5 text-[10px] text-red-400 hover:bg-red-900/20 border border-transparent hover:border-red-900 rounded transition-all active:scale-95">ОТВЯЗАТЬ ВСЕ КАРТЫ</button>
                 </div>
                 
                 <div className="p-3 bg-slate-900 rounded border border-slate-700">
                     <h4 className="text-[10px] font-bold uppercase text-slate-500 mb-2">История транзакций</h4>
                     {userData.payments.map(p => (
                         <div key={p.id} className="flex justify-between items-center py-1.5 border-b border-slate-800 last:border-0">
                             <span className="text-xs text-slate-400">{p.method}</span>
                             <span className={`text-xs font-mono ${p.status === 'Success' ? 'text-emerald-500' : 'text-red-500'}`}>{p.amount} ₽</span>
                         </div>
                     ))}
                 </div>
                 
                 <button onClick={() => handleAction("Начисление компенсации")} className="w-full py-2 bg-emerald-900/20 hover:bg-emerald-900/40 border border-emerald-800 text-emerald-400 rounded text-xs font-bold transition-all uppercase active:scale-95">
                     + Начислить компенсацию
                 </button>
             </div>
        )}

        {activeTab === 'security' && (
            <div className="space-y-4">
                 <div className="p-3 bg-slate-900 rounded border border-slate-700">
                    <h4 className="text-[10px] font-bold uppercase text-slate-500 mb-2">Fingerprints</h4>
                    <Field label="Reg IP" value={userData.registrationIp} />
                    <Field label="Last IP" value={userData.lastLoginIp} />
                    <Field label="Device ID" value={userData.deviceType} />
                    <Field label="User Agent" value={safeSlice(userData.userAgent, 30) + '...'} />
                 </div>
                 
                 <div className="p-3 bg-slate-900 rounded border border-slate-700">
                    <h4 className="text-[10px] font-bold uppercase text-slate-500 mb-2">Связанные аккаунты</h4>
                    {userData.linkedAccounts.length > 0 ? userData.linkedAccounts.map(acc => (
                        <div key={acc.id} className="flex items-center gap-2 p-2 bg-red-900/10 border border-red-900/30 rounded mb-2">
                            <Users size={14} className="text-red-500"/>
                            <div>
                                <div className="text-xs text-red-200">{acc.name}</div>
                                <div className="text-[10px] text-red-400">{acc.relation} (ID: {acc.userId})</div>
                            </div>
                        </div>
                    )) : <div className="text-xs text-slate-500 italic">Связей не обнаружено</div>}
                 </div>
                 
                 <button onClick={() => handleAction("Сброс сессий")} className="w-full py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 rounded text-xs font-bold transition-all uppercase mb-2 active:scale-95">
                     Сбросить все сессии
                 </button>
                 <button onClick={() => handleAction("Запрос верификации")} className="w-full py-2 bg-brand-900/20 hover:bg-brand-900/40 border border-brand-800 text-brand-400 rounded text-xs font-bold transition-all uppercase active:scale-95">
                     Запросить видео-селфи
                 </button>
            </div>
        )}
        
        {activeTab === 'logs' && (
             <div className="space-y-2">
                 {userData.systemLogs.map(log => (
                     <div key={log.id} className="p-2 bg-slate-900 border border-slate-700 rounded">
                         <div className="flex justify-between mb-1">
                             <span className="text-[10px] font-bold text-brand-400 uppercase">{log.action}</span>
                             <span className="text-[10px] text-slate-500">{new Date(log.date).toLocaleDateString()}</span>
                         </div>
                         <div className="text-[10px] text-slate-400 font-mono">IP: {log.ip}</div>
                         <div className="text-[10px] text-slate-500 truncate">{log.device}</div>
                     </div>
                 ))}
                 <button onClick={handleDownloadLogs} className="w-full mt-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 rounded text-xs font-bold transition-all flex items-center justify-center gap-2 active:scale-95">
                     <Download size={14} /> Скачать полный лог (TXT)
                 </button>
             </div>
        )}
      </div>
    </div>
  );
};

export default UserCabinet;