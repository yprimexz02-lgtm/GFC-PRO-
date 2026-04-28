import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Play, MapPin, Activity, Bell, Shield, Wallet } from 'lucide-react';
import { formatDistance } from '../utils/calculations';
import { useAuth } from '../AuthContext';
import { SettingsSheet } from './SettingsSheet';

interface DashboardProps {
    isTracking: boolean;
    totalDistance: number;
    lastTrip: { price: number; dist: number } | null;
    onSimulate: () => void;
    toggleTracking: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
    isTracking,
    totalDistance,
    lastTrip,
    onSimulate,
    toggleTracking
}) => {
    const { user } = useAuth();
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const item = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 }
    };

    return (
        <div className="h-full w-full bg-slate-950 text-white flex flex-col font-sans">
            <SettingsSheet isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />

            {/* App Bar */}
            <div className="px-6 pt-12 pb-4 flex justify-between items-center bg-slate-900 border-b border-slate-800">
                <div>
                    <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">GFC Pro</h1>
                    <p className="text-xs text-slate-400">Olá, {user?.name?.split(' ')[0]}</p>
                </div>
                <button
                    onClick={() => setIsSettingsOpen(true)}
                    className="p-2 rounded-full hover:bg-slate-800 text-slate-400 transition-colors active:scale-90"
                >
                    <Settings size={20} />
                </button>
            </div>

            <motion.div
                className="flex-1 overflow-y-auto p-4 space-y-6"
                variants={container}
                initial="hidden"
                animate="show"
            >

                {/* Status Card - Accessibility Service */}
                <motion.div variants={item} className="bg-slate-900 rounded-2xl p-4 border border-emerald-500/30 relative overflow-hidden">
                    <div className="absolute right-0 top-0 p-4 opacity-10">
                        <Shield size={64} />
                    </div>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                        <span className="text-xs font-bold text-emerald-500 uppercase tracking-wider">Sistema Ativo</span>
                    </div>
                    <h3 className="font-semibold text-lg text-white">Leitor de Tela</h3>
                    <p className="text-xs text-slate-400 mt-1">
                        Monitorando Uber e 99Pop em busca de ofertas rentáveis.
                    </p>
                </motion.div>

                {/* Tracking Module */}
                <motion.div variants={item} className="bg-slate-900 rounded-2xl p-5 border border-slate-800 shadow-lg">
                    <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-2 text-slate-300">
                            <MapPin size={18} className="text-blue-400" />
                            <span className="font-semibold text-sm">Rastreador de Km</span>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${isTracking ? 'border-emerald-500 text-emerald-500 bg-emerald-500/10' : 'border-slate-600 text-slate-500'}`}>
                            {isTracking ? 'EM ANDAMENTO' : 'PAUSADO'}
                        </span>
                    </div>

                    <div className="flex items-end justify-between mb-6">
                        <div>
                            <span className="text-4xl font-bold text-white">{formatDistance(totalDistance).split(' ')[0]}</span>
                            <span className="text-sm text-slate-500 ml-1">km hoje</span>
                        </div>
                        <button
                            onClick={toggleTracking}
                            className={`p-3 rounded-full shadow-lg transition-all active:scale-95 ${isTracking ? 'bg-rose-500 hover:bg-rose-600' : 'bg-blue-600 hover:bg-blue-500'}`}
                        >
                            {isTracking ? <div className="w-5 h-5 bg-white rounded-sm" /> : <Play size={20} fill="white" />}
                        </button>
                    </div>

                    <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 w-3/4"></div>
                    </div>
                </motion.div>

                {/* Action Area */}
                <motion.div variants={item} className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Ações Rápidas</h4>

                    <button
                        onClick={onSimulate}
                        className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white p-4 rounded-xl flex items-center justify-between group transition-all shadow-lg shadow-indigo-900/20 active:scale-[0.98]"
                    >
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-white/10 rounded-lg group-hover:bg-white/20 transition-colors">
                                <Bell size={20} />
                            </div>
                            <div className="text-left">
                                <span className="block font-bold text-sm">Simular Oferta</span>
                                <span className="block text-xs text-indigo-200">Testar overlay visual</span>
                            </div>
                        </div>
                        <div className="bg-white/20 p-1 rounded-md">
                            <Play size={12} fill="white" />
                        </div>
                    </button>

                    <button className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 p-4 rounded-xl flex items-center gap-3 transition-colors active:scale-[0.98]">
                        <div className="p-2 bg-slate-800 rounded-lg">
                            <Activity size={20} />
                        </div>
                        <span className="font-medium text-sm">Relatório Diário</span>
                    </button>
                </motion.div>

                {/* Last Session Info from Database (Mock) */}
                {lastTrip && (
                    <motion.div variants={item} className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2 text-slate-400">
                            <Wallet size={14} />
                            <span className="text-xs font-bold uppercase">Última Corrida</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-300">Valor Estimado</span>
                            <span className="text-white font-medium">R$ {lastTrip.price.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm mt-1">
                            <span className="text-slate-300">Distância Real</span>
                            <span className="text-white font-medium">{(lastTrip.dist * 1.05).toFixed(1)} km</span>
                        </div>
                    </motion.div>
                )}
            </motion.div>
        </div>
    );
};