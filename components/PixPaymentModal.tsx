import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, CheckCircle2, ShieldCheck, Loader2, QrCode, Zap, FileText, Calculator, Rocket, AlertTriangle, WifiOff } from 'lucide-react';
import { formatCurrency } from '../utils/calculations';
import { useAuth } from '../AuthContext';
import { api, PixResponse } from '../services/api';

interface PixModalProps {
    isOpen: boolean;
    onClose: () => void;
}

type Step = 'offer' | 'loading' | 'payment' | 'success';

export const PixPaymentModal: React.FC<PixModalProps> = ({ isOpen, onClose }) => {
    const { user } = useAuth();
    const [step, setStep] = useState<Step>('offer');
    const [copySuccess, setCopySuccess] = useState(false);
    const [pixData, setPixData] = useState<PixResponse | null>(null);
    
    // Polling Ref to clear interval on unmount
    const pollingInterval = useRef<ReturnType<typeof setInterval> | null>(null);

    // Reset state when opening
    useEffect(() => {
        if (isOpen) {
            setStep('offer');
            setPixData(null);
        } else {
            if (pollingInterval.current) clearInterval(pollingInterval.current);
        }
    }, [isOpen]);

    // Handle Payment Generation
    const handleSubscribe = async () => {
        setStep('loading');
        try {
            // Call the API Service
            const data = await api.generatePixPayment(user?.email || 'user@test.com', user?.name || 'User');
            setPixData(data);
            setStep('payment');
        } catch (error) {
            alert("Erro crítico ao gerar pagamento.");
            setStep('offer');
        }
    };

    // Polling Logic
    useEffect(() => {
        if (step === 'payment' && pixData?.payment_id) {
            // Só faz polling se NÃO for mock
            if (!pixData.is_mock) {
                pollingInterval.current = setInterval(async () => {
                    const status = await api.checkPaymentStatus(pixData.payment_id);
                    if (status === 'approved') {
                        setStep('success');
                        if (pollingInterval.current) clearInterval(pollingInterval.current);
                    }
                }, 5000); // Check every 5 seconds
            }
        }

        return () => {
            if (pollingInterval.current) clearInterval(pollingInterval.current);
        };
    }, [step, pixData]);

    const handleCopy = () => {
        if (pixData?.copia_cola) {
            navigator.clipboard.writeText(pixData.copia_cola);
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
        }
    };

    // Manual simulation button for the preview environment
    const forceSuccess = () => setStep('success');

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/80 z-50 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <motion.div 
                            initial={{ scale: 0.95, opacity: 0, y: 20 }} 
                            animate={{ scale: 1, opacity: 1, y: 0 }} 
                            exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]"
                        >
                            {/* Close Button */}
                            <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-white z-10 p-2 bg-black/20 rounded-full">
                                <X size={20} />
                            </button>

                            {/* --- STEP 1: OFFER --- */}
                            {step === 'offer' && (
                                <div className="flex flex-col h-full">
                                    <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-8 text-center relative overflow-hidden">
                                        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
                                        <div className="relative z-10">
                                            <div className="inline-flex p-3 bg-white/20 backdrop-blur-md rounded-2xl mb-4 shadow-lg ring-1 ring-white/30">
                                                <Rocket className="text-white" size={32} />
                                            </div>
                                            <h2 className="text-2xl font-extrabold text-white tracking-tight">Seja GFC PRO 🚀</h2>
                                            <p className="text-blue-100 text-sm mt-2 font-medium">Maximize seus ganhos hoje.</p>
                                        </div>
                                    </div>

                                    <div className="p-6 space-y-6 flex-1 overflow-y-auto">
                                        <div className="space-y-4">
                                            <BenefitItem icon={Zap} text="Radar de Alta Precisão (Rajada)" />
                                            <BenefitItem icon={Calculator} text="Calculadora de Lucro Real" />
                                            <BenefitItem icon={FileText} text="Relatórios Financeiros Completos" />
                                            <BenefitItem icon={ShieldCheck} text="Suporte Prioritário VIP" />
                                        </div>

                                        <div className="pt-4 border-t border-slate-800">
                                            <div className="flex justify-between items-center mb-4">
                                                <span className="text-slate-400 text-sm font-medium">Assinatura Mensal</span>
                                                <div className="text-right">
                                                    <span className="block text-2xl font-bold text-white">R$ 12,99</span>
                                                    <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Preço Promocional</span>
                                                </div>
                                            </div>

                                            <button 
                                                onClick={handleSubscribe}
                                                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-bold py-4 rounded-xl shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2 group"
                                            >
                                                ASSINAR COM PIX
                                                <Zap size={18} className="group-hover:text-white transition-colors" />
                                            </button>
                                            <p className="text-[10px] text-center text-slate-500 mt-3">Liberação imediata após pagamento.</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* --- STEP 2: LOADING --- */}
                            {step === 'loading' && (
                                <div className="p-12 flex flex-col items-center justify-center h-full min-h-[400px]">
                                    <div className="relative">
                                        <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full"></div>
                                        <Loader2 className="animate-spin text-blue-500 relative z-10" size={64} />
                                    </div>
                                    <h3 className="text-white font-bold text-lg mt-6">Gerando PIX...</h3>
                                    <p className="text-slate-400 text-sm mt-2 text-center max-w-[200px]">Conectando com Mercado Pago Seguro</p>
                                </div>
                            )}

                            {/* --- STEP 3: PAYMENT --- */}
                            {step === 'payment' && pixData && (
                                <div className="flex flex-col h-full">
                                    <div className="bg-slate-800 p-4 border-b border-slate-700 text-center">
                                        <h3 className="text-white font-bold">Pagamento via Pix</h3>
                                        <p className="text-xs text-slate-400">Expira em 30 minutos</p>
                                    </div>
                                    
                                    <div className="p-6 flex-1 overflow-y-auto space-y-6">
                                        {/* WARNING FOR MOCK DATA */}
                                        {pixData.is_mock && (
                                            <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 flex items-start gap-3 mb-2">
                                                <WifiOff size={18} className="text-rose-500 flex-shrink-0 mt-0.5" />
                                                <div className="text-left w-full">
                                                    <p className="text-xs font-bold text-rose-400">MODO SIMULAÇÃO ATIVO</p>
                                                    <p className="text-[10px] text-rose-200/80 leading-tight mt-1 mb-1">
                                                        Não conectado ao servidor Python.
                                                    </p>
                                                    {pixData.errorDetails && (
                                                        <div className="bg-rose-950/50 p-1.5 rounded text-[9px] font-mono text-rose-300 break-all border border-rose-500/10">
                                                            {pixData.errorDetails}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* QR CODE */}
                                        <div className="flex flex-col items-center">
                                            <div className={`bg-white p-4 rounded-2xl shadow-xl relative group ${pixData.is_mock ? 'opacity-80' : ''}`}>
                                                {/* Use Image tag for Base64 */}
                                                <img 
                                                    src={pixData.qr_imagem} 
                                                    alt="QR Code Pix" 
                                                    className="w-48 h-48 mix-blend-multiply opacity-90"
                                                />
                                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-50">
                                                    <QrCode className="text-slate-900/20 w-full h-full p-4" />
                                                </div>
                                            </div>
                                            <p className="text-xs text-slate-500 mt-3 text-center px-4">
                                                Abra o app do seu banco e escaneie o QR Code acima.
                                            </p>
                                        </div>

                                        {/* COPY PASTE */}
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Ou use o Copia e Cola</label>
                                            <div className="relative">
                                                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 pr-12 h-12 flex items-center overflow-hidden">
                                                    <p className="text-xs text-slate-400 font-mono truncate select-all">
                                                        {pixData.copia_cola.substring(0, 30)}...
                                                    </p>
                                                </div>
                                                <button 
                                                    onClick={handleCopy}
                                                    className="absolute right-1 top-1 bottom-1 aspect-square bg-slate-800 hover:bg-slate-700 rounded-lg flex items-center justify-center text-slate-300 transition-colors"
                                                >
                                                    {copySuccess ? <CheckCircle2 size={16} className="text-emerald-500"/> : <Copy size={16} />}
                                                </button>
                                            </div>
                                            <button 
                                                onClick={handleCopy}
                                                className="w-full mt-2 py-2 text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors"
                                            >
                                                COPIAR CÓDIGO PIX
                                            </button>
                                        </div>

                                        <div className="bg-blue-500/10 border border-blue-500/20 p-3 rounded-xl flex items-start gap-3">
                                            <div className="p-1 bg-blue-500/20 rounded-full mt-0.5">
                                                <Loader2 size={12} className="text-blue-400 animate-spin" />
                                            </div>
                                            <p className="text-xs text-blue-200 leading-relaxed">
                                                Aguardando pagamento... Seu acesso será liberado automaticamente em segundos após a confirmação.
                                            </p>
                                        </div>
                                        
                                        {/* DEV ONLY: FORCE SUCCESS */}
                                        <button onClick={forceSuccess} className="w-full text-[10px] text-slate-700 hover:text-slate-500 uppercase tracking-widest pt-4">
                                            [DEV] Simular Aprovação
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* --- STEP 4: SUCCESS --- */}
                            {step === 'success' && (
                                <div className="p-8 flex flex-col items-center justify-center h-full text-center">
                                    <motion.div 
                                        initial={{ scale: 0 }} animate={{ scale: 1 }} 
                                        type="spring" stiffness={200}
                                        className="w-24 h-24 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30 mb-6"
                                    >
                                        <CheckCircle2 size={48} className="text-white" />
                                    </motion.div>
                                    <h2 className="text-2xl font-bold text-white mb-2">Sucesso!</h2>
                                    <p className="text-slate-400 text-sm mb-8">
                                        Bem-vindo ao GFC PRO. Todos os recursos foram liberados na sua conta.
                                    </p>
                                    <button 
                                        onClick={onClose}
                                        className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-4 rounded-xl transition-all"
                                    >
                                        ACESSAR APP
                                    </button>
                                </div>
                            )}

                        </motion.div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

// Helper Component for Benefit List
const BenefitItem = ({ icon: Icon, text }: { icon: any, text: string }) => (
    <div className="flex items-center gap-3">
        <div className="p-2 bg-slate-800 rounded-lg text-emerald-400">
            <CheckCircle2 size={16} />
        </div>
        <div className="flex items-center gap-2 text-slate-300 text-sm font-medium">
            <Icon size={16} className="text-slate-500" />
            {text}
        </div>
    </div>
);