import React, { useState, useEffect } from 'react';
import { Activity, Terminal, Play, Square } from 'lucide-react';

interface LogEntry {
    id: string;
    message: string;
    type: 'success' | 'info' | 'error';
    timestamp: string;
}

interface OfferCalculatorSimulatorProps {
    isActive: boolean;
    onToggle: () => void;
}

export const OfferCalculatorSimulator: React.FC<OfferCalculatorSimulatorProps> = ({ isActive, onToggle }) => {
    // --- STATE ---
    // Vehicle config is now assumed to be global or standard, removed from UI as requested.
    const [logs, setLogs] = useState<LogEntry[]>([]);

    const addLog = (msg: string, type: 'success' | 'info' | 'error') => {
        setLogs(prev => [{
            id: Math.random().toString(),
            message: msg,
            type: type,
            timestamp: new Date().toLocaleTimeString(),
        }, ...prev].slice(0, 8));
    };

    // --- EFFECTS ---
    useEffect(() => {
        if (isActive) {
            addLog('🔗 Conectando ao Uber Driver...', 'info');
            setTimeout(() => addLog('🔗 Conectando ao 99 Motorista...', 'info'), 500);
            setTimeout(() => addLog('✅ Monitoramento Ativo', 'success'), 1000);

            const interval = setInterval(() => {
                const r = Math.random();
                if (r > 0.8) {
                    addLog('🔎 Escaneando tela...', 'info');
                }
            }, 5000);
            return () => clearInterval(interval);
        } else {
            // Only add pause log if we were previously running (simple check via existing logs)
            if (logs.length > 0) {
                addLog('Calculadora Pausada ⏸️', 'info');
            }
        }
    }, [isActive]);

    // --- RENDER ---
    return (
        <div className="flex flex-col h-full bg-slate-950 text-slate-200 p-4 font-sans overflow-hidden relative">

            {/* HEADER */}
            <div className="flex justify-between items-center mb-6 pt-6 z-10">
                <h1 className="text-xl font-bold tracking-widest text-[#00D1FF]">PROFIT CALCULATOR</h1>
                <div className={`w-3 h-3 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.8)] ${isActive ? 'bg-[#00D1FF] shadow-[#00D1FF]/50' : 'bg-rose-500'}`}></div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-6 pb-20 custom-scrollbar z-10">

                {/* 1. STATUS CARD */}
                <div className="bg-slate-900 rounded-2xl p-5 border border-slate-800 shadow-sm relative overflow-hidden">
                    {isActive && <div className="absolute inset-0 bg-[#00D1FF]/5 animate-pulse pointer-events-none"></div>}

                    <h2 className="text-xs font-bold text-slate-500 mb-6 tracking-widest z-10 relative">STATUS DO SERVIÇO</h2>

                    {/* Brain Circle */}
                    <div className="flex justify-center mb-8 relative">
                        {/* Orbit Circles */}
                        {isActive && (
                            <>
                                <div className="absolute inset-0 border border-[#00D1FF]/30 rounded-full animate-[spin_3s_linear_infinite] scale-110"></div>
                                <div className="absolute inset-0 border border-[#00D1FF]/20 rounded-full animate-[spin_5s_linear_infinite_reverse] scale-125"></div>
                            </>
                        )}

                        <div className={`w-32 h-32 rounded-full border-4 flex items-center justify-center transition-all duration-500 z-10 ${isActive
                            ? 'border-[#00D1FF] shadow-[0_0_40px_rgba(0,209,255,0.3)] bg-slate-900'
                            : 'border-slate-800 bg-slate-900'
                            }`}>
                            <div className="flex flex-col items-center">
                                <Activity size={32} className={`mb-2 transition-colors ${isActive ? 'text-[#00D1FF]' : 'text-slate-700'}`} />
                                <span className={`text-lg font-bold ${isActive ? 'text-[#00D1FF]' : 'text-slate-600'}`}>
                                    {isActive ? 'ONLINE' : 'OFFLINE'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <p className="text-center text-xs text-slate-500 mb-6 px-4 leading-relaxed">
                        A calculadora irá detectar automaticamente ofertas dos aplicativos abaixo e exibir o lucro real na tela.
                    </p>

                    <button
                        onClick={onToggle}
                        className={`w-full py-4 rounded-xl font-bold text-slate-950 tracking-wider transition-all active:scale-95 flex items-center justify-center gap-2 ${isActive
                            ? 'bg-[#00D1FF] hover:bg-[#33dbff] shadow-[0_0_20px_rgba(0,209,255,0.4)]'
                            : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                            }`}
                    >
                        {isActive ? <Square size={18} fill="black" /> : <Play size={18} fill="currentColor" />}
                        {isActive ? 'PARAR SERVIÇO' : 'INICIAR MONITORAMENTO'}
                    </button>
                </div>

                {/* 2. INTEGRATIONS */}
                <div className="grid grid-cols-2 gap-3">
                    <div className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${isActive ? 'bg-slate-900 border-[#00D1FF]/30' : 'bg-slate-900/50 border-slate-800 opacity-50'}`}>
                        <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                            <img src="https://upload.wikimedia.org/wikipedia/commons/c/cc/Uber_logo_2018.png" className="w-5 h-5 object-contain filter invert" alt="Uber" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-300">Uber Driver</span>
                            <span className="text-[10px] text-emerald-400">{isActive ? 'Conectado' : 'Aguardando'}</span>
                        </div>
                    </div>

                    <div className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${isActive ? 'bg-slate-900 border-yellow-500/30' : 'bg-slate-900/50 border-slate-800 opacity-50'}`}>
                        <div className="w-8 h-8 bg-yellow-400 rounded-lg flex items-center justify-center">
                            <span className="text-black font-bold text-xs">99</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-300">99 Motorista</span>
                            <span className="text-[10px] text-emerald-400">{isActive ? 'Conectado' : 'Aguardando'}</span>
                        </div>
                    </div>
                </div>

                {/* 3. TERMINAL LOGS */}
                <div className="bg-black rounded-xl p-4 border border-[#00D1FF]/20 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-2 opacity-20">
                        <Terminal size={40} />
                    </div>
                    <div className="flex items-center gap-2 mb-3 border-b border-slate-900 pb-2 relative z-10">
                        <Terminal size={14} className="text-[#00D1FF]" />
                        <span className="text-xs font-bold text-[#00D1FF] tracking-widest">SYSTEM_LOGS</span>
                    </div>
                    <div className="font-mono text-[10px] space-y-2 min-h-[100px] relative z-10">
                        {logs.length === 0 && <span className="text-slate-700">_waiting_for_connection...</span>}
                        {logs.map(log => (
                            <div key={log.id} className="animate-in fade-in slide-in-from-left-2 duration-300 flex gap-2">
                                <span className="text-slate-600">[{log.timestamp}]</span>
                                <span className={`${log.type === 'success' ? 'text-emerald-400' : log.type === 'error' ? 'text-red-400' : 'text-blue-400'}`}>
                                    {log.message}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="h-10"></div>
            </div>
        </div>
    );
};
