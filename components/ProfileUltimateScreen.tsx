import React, { useState } from 'react';
import { User, Star, Shield, Zap, Award, ChevronRight, Settings, CreditCard, Car, LogOut, Crown, PenTool, Camera, Check, Clock, MapPin, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { useUser } from '@clerk/clerk-react';
import { useAuth } from '../AuthContext';
import { SettingsSheet } from './SettingsSheet';
import { PaymentModal } from './PaymentModal';

// --- Components ---

const LevelProgress = ({ level, currentXp, nextLevelXp }: { level: number, currentXp: number, nextLevelXp: number }) => {
    const progress = (currentXp / nextLevelXp) * 100;

    return (
        <div className="w-full">
            <div className="flex justify-between items-end mb-2">
                <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nível Atual</span>
                    <div className="flex items-center gap-2">
                        <div className="bg-amber-500/20 text-amber-400 border border-amber-500/50 p-1 rounded-md">
                            <Crown size={14} />
                        </div>
                        <span className="text-xl font-bold text-white">Lvl {level}</span>
                    </div>
                </div>
                <div className="text-right">
                    <span className="text-xs font-medium text-slate-400">{currentXp} / {nextLevelXp} XP</span>
                </div>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]"
                />
            </div>
        </div>
    );
};

const StatCard = ({ icon: Icon, label, value, colorClass }: any) => (
    <motion.div
        whileHover={{ scale: 1.02 }}
        className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col items-center justify-center gap-2 shadow-lg"
    >
        <div className={`p-2 rounded-full bg-slate-800 ${colorClass}`}>
            <Icon size={20} />
        </div>
        <div className="text-center">
            <span className="block text-lg font-bold text-white">{value}</span>
            <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wide">{label}</span>
        </div>
    </motion.div>
);

const SubscriptionCard = ({ onUpgrade }: { onUpgrade: () => void }) => {
    const { user } = useUser();
    const isPro = user?.unsafeMetadata?.plano === 'pro' || user?.publicMetadata?.plano === 'pro';

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className={`relative overflow-hidden rounded-2xl p-6 border group transition-all ${isPro ? 'border-blue-500/50 bg-blue-900/10' : 'border-white/10'}`}
        >
            {/* Abstract Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-slate-900 to-black"></div>
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>

            {isPro && (
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/30 rounded-full blur-3xl animate-pulse"></div>
            )}

            <div className="relative z-10 flex justify-between items-start">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Shield size={16} className={isPro ? "text-emerald-400" : "text-blue-400"} />
                        <span className={`text-xs font-bold uppercase tracking-widest ${isPro ? "text-emerald-300" : "text-blue-300"}`}>
                            {isPro ? 'Membro Ativo' : 'GFC Pro'}
                        </span>
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-1">
                        {isPro ? 'Plano GFC PRO' : 'Plano Mensal'}
                    </h3>

                    {!isPro && (
                        <div className="flex items-baseline gap-1 mb-4">
                            <span className="text-lg font-bold text-white">R$ 12,99</span>
                            <span className="text-xs text-slate-400">/mês</span>
                        </div>
                    )}

                    <div className="flex flex-col gap-1 mt-2">
                        <span className="text-[10px] text-slate-400 uppercase">Status da Conta</span>
                        <span className={`text-sm font-medium ${isPro ? 'text-emerald-400' : 'text-slate-300'}`}>
                            {isPro ? 'Assinatura Ativa (Renovação em 30 dias)' : 'Gratuito (Limitado)'}
                        </span>
                    </div>
                </div>
                <div className="text-right flex flex-col items-end gap-2">
                    <div className={`backdrop-blur-md border px-3 py-1 rounded-full flex items-center gap-1 ${isPro ? 'bg-emerald-500/20 border-emerald-500/50' : 'bg-slate-800 border-slate-700'}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${isPro ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'}`}></div>
                        <span className={`text-[10px] font-bold ${isPro ? 'text-emerald-400' : 'text-slate-400'}`}>
                            {isPro ? 'ATIVO' : 'INATIVO'}
                        </span>
                    </div>
                </div>
            </div>

            <div className="relative z-10 mt-6 pt-4 border-t border-white/10 flex flex-col gap-3">
                {isPro ? (
                    <button
                        className="w-full bg-slate-800 text-slate-400 font-bold py-3 rounded-xl cursor-default flex items-center justify-center gap-2"
                    >
                        <Check size={18} />
                        Você já é Premium
                    </button>
                ) : (
                    <button
                        onClick={onUpgrade}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-900/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                    >
                        <Zap size={18} fill="currentColor" />
                        Assinar Agora
                    </button>
                )}
                {!isPro && <p className="text-[10px] text-center text-slate-400">Pagamento seguro via Pix ou Cartão</p>}
            </div>
        </motion.div>
    );
};

const PaymentHistory = () => {
    const { user } = useUser();
    const isPro = user?.unsafeMetadata?.plano === 'pro' || user?.publicMetadata?.plano === 'pro';
    const subDate = user?.unsafeMetadata?.data_assinatura as string || new Date().toISOString();

    return (
        <div className="space-y-3">
            <div className="flex justify-between items-center px-1">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Histórico de Faturas</h3>
            </div>

            {isPro ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center text-emerald-500">
                            <Check size={20} />
                        </div>
                        <div>
                            <p className="text-white font-bold text-sm">Assinatura GFC Pro</p>
                            <p className="text-slate-500 text-xs">{new Date(subDate).toLocaleDateString()}</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-white font-bold text-sm">R$ 12,99</p>
                        <p className="text-emerald-500 text-[10px] font-bold uppercase">Pago</p>
                    </div>
                </div>
            ) : (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center">
                    <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Clock size={24} className="text-slate-600" />
                    </div>
                    <p className="text-sm font-medium text-slate-400">Nenhum pagamento encontrado</p>
                    <p className="text-xs text-slate-600 mt-1">Suas faturas aparecerão aqui.</p>
                </div>
            )}
        </div>
    );
};

// --- Main Screen ---

// --- Avatar Assets ---
const AVATARS = [
    { id: 'default', src: null, label: 'Padrão' },
    { id: 'flamengo', src: '/avatars/flamengo.png', label: 'Torcedor' },
    { id: 'ronaldinho', src: '/avatars/ronaldinho.png', label: 'Bruxo' },
    { id: 'uber_raiz', src: '/avatars/uber_raiz.png', label: 'Raiz' },
];

const EditProfileModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
    // Use official Clerk hook for update capability
    const { user } = useUser();
    const [name, setName] = useState(user?.firstName || user?.fullName || '');
    const [selectedAvatar, setSelectedAvatar] = useState(user?.unsafeMetadata?.avatarId as string || 'default');
    const [isLoading, setIsLoading] = useState(false);

    const handleSave = async () => {
        setIsLoading(true);
        try {
            console.log("Tentando salvar:", { name, selectedAvatar });

            await user?.update({
                firstName: name,
                unsafeMetadata: {
                    ...user.unsafeMetadata,
                    avatarId: selectedAvatar
                }
            });

            console.log("Salvo com sucesso!");
            alert("Perfil atualizado! O avatar pode levar alguns instantes para aparecer.");
            onClose();
        } catch (error: any) {
            console.error("Erro ao atualizar:", error);
            alert(`Erro ao salvar: ${error.message || error}`);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="absolute inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
            <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-3xl p-6 shadow-2xl relative"
            >
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white"
                >
                    <X size={20} />
                </button>

                <h2 className="text-xl font-bold text-white mb-6">Editar Perfil</h2>

                <div className="space-y-6">
                    {/* Name Input */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Seu Nome / Apelido</label>
                        <div className="relative">
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:border-blue-500 transition-colors"
                                placeholder="Ex: Carlão do Uber"
                            />
                            <PenTool className="absolute left-3 top-3.5 text-slate-600" size={16} />
                        </div>
                    </div>

                    {/* Avatar Selection */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Escolha seu Avatar</label>
                        <div className="grid grid-cols-4 gap-2">
                            {AVATARS.map((avatar) => (
                                <button
                                    key={avatar.id}
                                    onClick={() => setSelectedAvatar(avatar.id)}
                                    className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all ${selectedAvatar === avatar.id
                                        ? 'border-blue-500 shadow-lg shadow-blue-500/20 scale-105'
                                        : 'border-slate-800 hover:border-slate-600'
                                        }`}
                                >
                                    {avatar.src ? (
                                        <img src={avatar.src} alt={avatar.label} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                                            <User size={24} className="text-slate-500" />
                                        </div>
                                    )}
                                    {selectedAvatar === avatar.id && (
                                        <div className="absolute inset-0 bg-blue-500/20 flex items-center justify-center">
                                            <div className="bg-blue-500 rounded-full p-0.5">
                                                <Check size={12} className="text-white" />
                                            </div>
                                        </div>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        onClick={handleSave}
                        disabled={isLoading}
                        className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2 mt-4"
                    >
                        {isLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Salvar Alterações'}
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

// --- Main Screen ---

export const ProfileUltimateScreen: React.FC = () => {
    const { signOut } = useAuth();
    const { user } = useUser(); // Use Clerk user for reactive metadata
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isPixModalOpen, setIsPixModalOpen] = useState(false);
    const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

    const currentAvatarId = user?.unsafeMetadata?.avatarId as string;
    const currentAvatar = AVATARS.find(a => a.id === currentAvatarId);

    return (
        <div className="h-full w-full bg-slate-950 text-white flex flex-col font-sans overflow-y-auto relative">
            <SettingsSheet isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
            <PaymentModal isOpen={isPixModalOpen} onClose={() => setIsPixModalOpen(false)} />
            <EditProfileModal isOpen={isEditProfileOpen} onClose={() => setIsEditProfileOpen(false)} />

            {/* Header / Profile Hero */}
            <div className="relative px-6 pt-12 pb-8 bg-slate-900 border-b border-slate-800">
                <div className="flex items-center justify-between mb-6">
                    <h1 className="text-lg font-bold text-slate-200">Meu Perfil</h1>
                    <button
                        onClick={() => setIsSettingsOpen(true)}
                        className="p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white transition-colors active:scale-90"
                    >
                        <Settings size={20} />
                    </button>
                </div>

                <div className="flex items-center gap-6">
                    <div className="relative group cursor-pointer" onClick={() => setIsEditProfileOpen(true)}>
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-800 border-2 border-slate-600 flex items-center justify-center overflow-hidden shadow-2xl group-hover:border-blue-500 transition-colors">
                            {currentAvatar && currentAvatar.src ? (
                                <img src={currentAvatar.src} alt="Avatar" className="w-full h-full object-cover" />
                            ) : (
                                <User size={40} className="text-slate-500" />
                            )}
                            <div className="absolute inset-0 bg-indigo-500/20 mix-blend-overlay"></div>
                        </div>
                        <div className="absolute -bottom-2 -right-2 bg-blue-600 border-4 border-slate-900 p-1.5 rounded-full group-hover:scale-110 transition-transform">
                            <PenTool size={12} className="text-white" />
                        </div>
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                            <h2 className="text-2xl font-bold text-white tracking-tight">{user?.firstName || user?.name || 'Motorista'}</h2>
                            <button onClick={() => setIsEditProfileOpen(true)} className="p-1 text-slate-500 hover:text-blue-400">
                                <PenTool size={14} />
                            </button>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                            {(user?.publicMetadata?.plano === 'pro' || user?.unsafeMetadata?.plano === 'pro') ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                                    MEMBRO PRO
                                </span>
                            ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                                    CONTA GRÁTIS
                                </span>
                            )}
                            <span className="text-xs text-slate-400 truncate max-w-[150px]">{user?.emailAddresses?.[0]?.emailAddress || 'email@exemplo.com'}</span>
                        </div>
                    </div>
                </div>

                <div className="mt-6">
                    <LevelProgress level={1} currentXp={0} nextLevelXp={1000} />
                </div>
            </div>

            <div className="p-6 space-y-8 pb-24">

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-3">
                    <StatCard icon={MapPin} label="Km Total" value="0k" colorClass="text-blue-400" />
                    <StatCard icon={Award} label="Viagens" value="0" colorClass="text-indigo-400" />
                    <StatCard icon={Zap} label="Aceite" value="100%" colorClass="text-emerald-400" />
                </div>

                {/* Subscription Badge */}
                <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 pl-1">Minha Assinatura</h3>
                    <SubscriptionCard onUpgrade={() => setIsPixModalOpen(true)} />
                </div>

                {/* Payments Section */}
                <PaymentHistory />

                {/* Footer Actions */}
                <div className="pt-4 border-t border-slate-900">
                    <button
                        onClick={signOut}
                        className="w-full flex items-center justify-center gap-2 p-4 text-rose-500 font-bold text-sm bg-rose-500/10 hover:bg-rose-500/20 rounded-xl transition-all"
                    >
                        <LogOut size={18} />
                        Sair da Conta
                    </button>
                    <div className="text-center mt-6">
                        <p className="text-[10px] text-slate-600">Versão 2.4.0 (Build 20241027)</p>
                    </div>
                </div>
            </div>
        </div>
    );
};