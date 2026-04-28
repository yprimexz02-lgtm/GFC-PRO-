import React from 'react';
import { motion } from 'framer-motion';
import { Lock, Star, CheckCircle, Zap } from 'lucide-react';

interface PaywallScreenProps {
    onUnlock: () => void;
}

export const PaywallScreen: React.FC<PaywallScreenProps> = ({ onUnlock }) => {
    return (
        <div className="h-full w-full bg-slate-950 flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
            {/* Background Effects */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-900/20 via-slate-950 to-black z-0"></div>
            <div className="absolute top-0 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent"></div>

            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="relative z-10 max-w-sm"
            >
                <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-6 ring-4 ring-indigo-500/20">
                    <Lock size={32} className="text-indigo-400" />
                </div>

                <h2 className="text-2xl font-bold text-white mb-2">
                    Recurso <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">GFC PRO</span>
                </h2>
                <p className="text-slate-400 text-sm mb-8 leading-relaxed">
                    O Controle Financeiro Avançado é exclusivo para assinantes. Desbloqueie para gerenciar seus ganhos e metas.
                </p>

                {/* Benefits List */}
                <div className="space-y-3 mb-8 text-left bg-slate-900/50 p-4 rounded-xl border border-white/5">
                    <div className="flex items-center gap-3">
                        <CheckCircle size={16} className="text-emerald-500 shrink-0" />
                        <span className="text-sm text-slate-300">Lançamento de Despesas</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <CheckCircle size={16} className="text-emerald-500 shrink-0" />
                        <span className="text-sm text-slate-300">Metas Financeiras</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <CheckCircle size={16} className="text-emerald-500 shrink-0" />
                        <span className="text-sm text-slate-300">Relatórios Detalhados</span>
                    </div>
                </div>

                <button
                    onClick={onUnlock}
                    className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                    <Zap size={20} fill="currentColor" />
                    Desbloquear Agora
                </button>

                <p className="mt-4 text-[10px] text-slate-500 uppercase tracking-widest">
                    Apenas R$ 12,99 / mês
                </p>
            </motion.div>
        </div>
    );
};
