import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, LogOut, Bell, Volume2, Shield, DollarSign, Navigation, Moon, ChevronRight } from 'lucide-react';
import { useAuth } from '../AuthContext';

interface SettingsSheetProps {
    isOpen: boolean;
    onClose: () => void;
}

export const SettingsSheet: React.FC<SettingsSheetProps> = ({ isOpen, onClose }) => {
    const { signOut } = useAuth();
    
    // Mock States for toggles
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [accessibilityEnabled, setAccessibilityEnabled] = useState(true);
    const [minPriceEnabled, setMinPriceEnabled] = useState(false);

    const handleLogout = () => {
        // Close modal first for smooth exit animation
        onClose();
        setTimeout(() => {
            signOut();
        }, 300);
    };

    const Toggle = ({ checked, onChange }: { checked: boolean, onChange: () => void }) => (
        <button 
            onClick={onChange}
            className={`w-12 h-7 rounded-full transition-colors relative ${checked ? 'bg-blue-600' : 'bg-slate-700'}`}
        >
            <div className={`w-5 h-5 bg-white rounded-full shadow-md absolute top-1 transition-transform ${checked ? 'left-6' : 'left-1'}`} />
        </button>
    );

    const SettingItem = ({ icon: Icon, title, subtitle, toggle, checked, onToggle }: any) => (
        <div className="flex items-center justify-between p-4 bg-slate-900/50 border border-slate-800 rounded-xl mb-3">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-800 rounded-lg text-slate-400">
                    <Icon size={20} />
                </div>
                <div>
                    <h3 className="text-sm font-bold text-white">{title}</h3>
                    {subtitle && <p className="text-[10px] text-slate-500">{subtitle}</p>}
                </div>
            </div>
            {toggle ? (
                <Toggle checked={checked} onChange={onToggle} />
            ) : (
                <ChevronRight size={18} className="text-slate-600" />
            )}
        </div>
    );

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div 
                        initial={{ opacity: 0 }} 
                        animate={{ opacity: 1 }} 
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 z-50 backdrop-blur-sm"
                    />
                    
                    {/* Sheet */}
                    <motion.div 
                        initial={{ x: '100%' }} 
                        animate={{ x: 0 }} 
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="absolute inset-y-0 right-0 w-full sm:w-[85%] bg-slate-950 z-[60] shadow-2xl border-l border-white/10 flex flex-col"
                    >
                        {/* Header */}
                        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-slate-900/50">
                            <div>
                                <h2 className="text-xl font-bold text-white">Configurações</h2>
                                <p className="text-xs text-slate-400">Preferências do aplicativo</p>
                            </div>
                            <button 
                                onClick={onClose}
                                className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        {/* Content Scrollable */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            
                            {/* Section: Operacional */}
                            <div>
                                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 ml-1">Automação</h3>
                                <SettingItem 
                                    icon={Shield} 
                                    title="Serviço de Acessibilidade" 
                                    subtitle="Ler tela automaticamente"
                                    toggle 
                                    checked={accessibilityEnabled}
                                    onToggle={() => setAccessibilityEnabled(!accessibilityEnabled)}
                                />
                                <SettingItem 
                                    icon={DollarSign} 
                                    title="Filtro de Valor Mínimo" 
                                    subtitle="Ignorar corridas < R$ 10,00"
                                    toggle 
                                    checked={minPriceEnabled}
                                    onToggle={() => setMinPriceEnabled(!minPriceEnabled)}
                                />
                                <SettingItem 
                                    icon={Navigation} 
                                    title="Navegação Automática" 
                                    subtitle="Abrir Waze ao aceitar"
                                    toggle 
                                    checked={true}
                                    onToggle={() => {}}
                                />
                            </div>

                            {/* Section: App */}
                            <div>
                                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 ml-1">Geral</h3>
                                <SettingItem 
                                    icon={Volume2} 
                                    title="Efeitos Sonoros" 
                                    subtitle="Alertas de novas corridas"
                                    toggle 
                                    checked={soundEnabled}
                                    onToggle={() => setSoundEnabled(!soundEnabled)}
                                />
                                <SettingItem 
                                    icon={Bell} 
                                    title="Notificações" 
                                    subtitle="Push notifications"
                                    toggle 
                                    checked={true}
                                    onToggle={() => {}}
                                />
                                <SettingItem 
                                    icon={Moon} 
                                    title="Tema Escuro" 
                                    toggle 
                                    checked={true}
                                    onToggle={() => {}}
                                />
                            </div>

                        </div>

                        {/* Footer / Logout */}
                        <div className="p-6 border-t border-white/5 bg-slate-900/30">
                            <button 
                                onClick={handleLogout}
                                className="w-full flex items-center justify-center gap-2 p-4 text-rose-500 font-bold text-sm bg-rose-500/10 hover:bg-rose-500/20 rounded-xl transition-all border border-rose-500/20 active:scale-95"
                            >
                                <LogOut size={18} />
                                Sair do Aplicativo
                            </button>
                            <p className="text-center text-[10px] text-slate-600 mt-4">
                                GFC Pro v2.4.0 • ID: 8493-2024
                            </p>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};