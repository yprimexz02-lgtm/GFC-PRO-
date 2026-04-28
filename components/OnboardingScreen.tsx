import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Eye, Battery, ChevronRight, CheckCircle2, Zap, Settings } from 'lucide-react';

interface OnboardingScreenProps {
    onComplete: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
    const [step, setStep] = useState(0);

    // Mock Permission States (In a real app, these would come from the Native Module)
    const [permissions, setPermissions] = useState({
        accessibility: false,
        overlay: false,
        battery: false
    });

    const handlePermissionClick = (type: 'accessibility' | 'overlay' | 'battery') => {
        // 1. Try to call Native Android Module (if running on phone via WebView bridge)
        // This assumes a JavaScript interface named 'AutoPilot' is injected into the WebView.
        // @ts-ignore
        if (window.AutoPilot) {
            switch (type) {
                case 'accessibility':
                    // @ts-ignore
                    window.AutoPilot.openAccessibilitySettings();
                    break;
                case 'overlay':
                    // @ts-ignore
                    window.AutoPilot.openOverlaySettings();
                    break;
                case 'battery':
                    // @ts-ignore
                    window.AutoPilot.requestBatteryOptimization();
                    break;
            }
        }

        // 2. Simulation (for PC/Dev environment where native bridge is not available)
        console.log(`[SIMULATOR] Opening Native Settings for: ${type}`);

        // Simulate user returning from settings after 1.5s
        setTimeout(() => {
            setPermissions(prev => ({ ...prev, [type]: true }));
        }, 1500);
    };

    const steps = [
        {
            id: 'welcome',
            icon: <Shield size={48} className="text-blue-400" />,
            title: "Bem-vindo ao GFC Pro",
            description: "Para funcionar como um piloto automático, preciso de algumas permissões especiais do seu Android.",
            action: null
        },
        {
            id: 'accessibility',
            icon: <Eye size={48} className="text-purple-400" />,
            title: "Visão de Máquina",
            description: "Ative a Acessibilidade para que eu possa 'ler' as ofertas da Uber e 99 na sua tela.",
            permissionKey: 'accessibility',
            buttonLabel: "Ativar Acessibilidade",
            instruction: "Procure por 'GFC Pro Driver' e ative."
        },
        {
            id: 'overlay',
            icon: <Zap size={48} className="text-amber-400" />,
            title: "Sobreposição",
            description: "Preciso aparecer por cima dos outros apps para mostrar o lucro da corrida.",
            permissionKey: 'overlay',
            buttonLabel: "Permitir Sobreposição",
            instruction: "Ative a chave para o GFC Pro."
        },
        {
            id: 'battery',
            icon: <Battery size={48} className="text-emerald-400" />,
            title: "Bateria Ilimitada",
            description: "O Android tenta desligar robôs para poupar energia. Diga a ele que eu sou importante!",
            permissionKey: 'battery',
            buttonLabel: "Ignorar Otimização",
            instruction: "Selecione 'Sem Restrições'."
        }
    ];

    const currentStepData = steps[step];
    const isLastStep = step === steps.length - 1;
    const currentPermissionKey = currentStepData.permissionKey as keyof typeof permissions | undefined;
    const isCurrentPermissionGranted = currentPermissionKey ? permissions[currentPermissionKey] : true;

    const handleNext = () => {
        if (step < steps.length - 1) {
            setStep(prev => prev + 1);
        } else {
            onComplete();
        }
    };

    return (
        <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center p-6 text-white overflow-hidden">
            {/* Background Effects */}
            <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-blue-900/20 to-transparent pointer-events-none" />

            <AnimatePresence mode='wait'>
                <motion.div
                    key={step}
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className="flex flex-col items-center text-center max-w-sm w-full z-10"
                >
                    {/* Icon Ring */}
                    <div className="relative mb-8">
                        <div className="absolute inset-0 bg-white/5 blur-2xl rounded-full scale-150" />
                        <div className="w-24 h-24 bg-slate-900 border border-white/10 rounded-full flex items-center justify-center shadow-2xl relative z-10">
                            {currentStepData.icon}
                        </div>
                        {isCurrentPermissionGranted && step > 0 && (
                            <motion.div
                                initial={{ scale: 0 }} animate={{ scale: 1 }}
                                className="absolute -bottom-2 -right-2 bg-emerald-500 rounded-full p-1 border-4 border-slate-950"
                            >
                                <CheckCircle2 size={24} className="text-white" />
                            </motion.div>
                        )}
                    </div>

                    <h1 className="text-2xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                        {currentStepData.title}
                    </h1>

                    <p className="text-slate-400 text-lg leading-relaxed mb-8">
                        {currentStepData.description}
                    </p>

                    {/* Permission Action Button */}
                    {currentPermissionKey && !permissions[currentPermissionKey] && (
                        <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handlePermissionClick(currentPermissionKey)}
                            className="w-full py-4 bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-between px-6 mb-4 hover:border-blue-500/50 transition-colors group"
                        >
                            <span className="font-bold text-slate-200">{currentStepData.buttonLabel}</span>
                            <Settings size={20} className="text-slate-500 group-hover:text-blue-400 transition-colors" />
                        </motion.button>
                    )}

                    {/* Helper Text */}
                    {currentStepData.instruction && !permissions[currentPermissionKey!] && (
                        <p className="text-xs text-slate-500 mb-8 animate-pulse">
                            ℹ️ {currentStepData.instruction}
                        </p>
                    )}

                    {/* Navigation Button */}
                    <button
                        onClick={handleNext}
                        disabled={!isCurrentPermissionGranted && step > 0} // Block if permission not granted (simulated)
                        className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg ${(!isCurrentPermissionGranted && step > 0)
                            ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/25 active:scale-[0.98]'
                            }`}
                    >
                        {isLastStep ? "Começar Agora" : "Continuar"}
                        {!isLastStep && <ChevronRight size={20} />}
                    </button>

                </motion.div>
            </AnimatePresence>

            {/* Pagination Dots */}
            <div className="absolute bottom-12 flex gap-2">
                {steps.map((_, i) => (
                    <div
                        key={i}
                        className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-blue-500' : 'w-2 bg-slate-800'
                            }`}
                    />
                ))}
            </div>
        </div>
    );
};
