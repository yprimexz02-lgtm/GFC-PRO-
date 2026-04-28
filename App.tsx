import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PhoneFrame } from './components/PhoneFrame';
import { Dashboard } from './components/Dashboard';
import { Overlay } from './components/Overlay';
import { FinancialUltimateScreen } from './components/FinancialUltimateScreen';
import { ProfileUltimateScreen } from './components/ProfileUltimateScreen';
import { LoginScreen } from './components/LoginScreen';
import { PaywallScreen } from './components/PaywallScreen';
import { AutoPilotSimulator } from './components/AutoPilotSimulator';
import { OnboardingScreen } from './components/OnboardingScreen';
import { Car, Sliders, RefreshCw, Smartphone, LayoutDashboard, Wallet, User as UserIcon, Bot } from 'lucide-react';
import { formatCurrency } from './utils/calculations';
import { AuthProvider, useAuth } from './AuthContext';
// @ts-ignore
import { OfferCalculatorSimulator } from './components/OfferCalculatorSimulator'; // Web Simulator Version
import { ClerkProvider, useUser } from '@clerk/clerk-react';
import { api } from './services/api';
import { ptBR } from '@clerk/localizations';

// Mock Map Background Component to simulate Context
const MapBackground = () => (
    <div className="absolute inset-0 z-0 bg-slate-200 overflow-hidden">
        {/* Abstract Map Elements */}
        <div className="absolute w-[120%] h-12 bg-white -rotate-12 top-20 -left-10 border-y-4 border-gray-300" />
        <div className="absolute w-[120%] h-8 bg-white rotate-45 top-60 -left-10 border-y-4 border-gray-300" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="w-4 h-4 bg-blue-500 rounded-full ring-4 ring-blue-500/30 animate-pulse"></div>
        </div>
        {/* Fake Map UI Elements */}
        <div className="absolute top-12 right-4 bg-white p-2 rounded-lg shadow-md opacity-80">
            <div className="w-6 h-6 border-2 border-gray-400 rounded-full mb-2"></div>
            <div className="w-6 h-1 bg-gray-400 rounded-full"></div>
        </div>
        <div className="absolute bottom-0 w-full h-32 bg-gradient-to-t from-white to-transparent"></div>
    </div>
);

// Navigation Enum
type Screen = 'home' | 'finances' | 'profile' | 'autopilot' | 'calculator';

// Inner App Component to consume Context
const GFCApp = () => {
    const { isAuthenticated } = useAuth();
    const { user } = useUser(); // Get Clerk User

    // Simulator State
    const [price, setPrice] = useState<number>(25.50);
    const [distance, setDistance] = useState<number>(5.2);
    const [appSource, setAppSource] = useState<'Uber' | '99'>('Uber');
    const [showOverlay, setShowOverlay] = useState<boolean>(false);
    const [isAutoMode, setIsAutoMode] = useState<boolean>(false);
    const [simState, setSimState] = useState<'idle' | 'searching' | 'offer' | 'riding'>('idle');

    // App Navigation State
    const [currentScreen, setCurrentScreen] = useState<Screen>('home');

    // Real App State (Fetched from Backend)
    const [isTracking, setIsTracking] = useState<boolean>(false);
    const [totalDistance, setTotalDistance] = useState<number>(0);
    const [lastTripData, setLastTripData] = useState<{ price: number; dist: number } | null>(null);

    // Onboarding State
    const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean>(() => {
        // Check local storage on initial load
        const saved = localStorage.getItem('gfc_setup_completed');
        return saved === 'true';
    });

    const handleOnboardingComplete = () => {
        localStorage.setItem('gfc_setup_completed', 'true');
        setHasCompletedOnboarding(true);
    };

    // --- SECURITY GUARD: Check Permissions on Mount ---
    useEffect(() => {
        const checkSecurity = async () => {
            // @ts-ignore
            if (window.AutoPilot && window.AutoPilot.checkPermissions) {
                try {
                    // @ts-ignore
                    const status = await window.AutoPilot.checkPermissions();
                    if (!status.accessibility || !status.overlay || !status.battery) {
                        console.warn("[GUARD] Security Breach: Permissions lost. Locking App.");
                        setHasCompletedOnboarding(false); // Lock App
                    }
                } catch (e) {
                    console.error("Guard Check Failed", e);
                }
            } else {
                // Simulator Check (Optional: Toggle via Console)
                const simBroken = localStorage.getItem('gfc_simulate_broken_permissions');
                if (simBroken === 'true') {
                    console.warn("[GUARD] Simulated Breach. Locking App.");
                    setHasCompletedOnboarding(false);
                }
            }
        };

        checkSecurity();

        // Optional: Listen for 'focus' event to re-check when returning to app
        window.addEventListener('focus', checkSecurity);
        return () => window.removeEventListener('focus', checkSecurity);
    }, []);

    // 1. Fetch Data on User Login
    useEffect(() => {
        if (isAuthenticated && user?.id) {
            // Load Dashboard Summaries
            api.getDashboard(user.id).then(data => {
                if (data) {
                    setTotalDistance(data.km_total || 0);
                }
            });

            // Load Last Trip from History
            api.getFinanceiro(user.id).then(data => {
                if (data.transactions.length > 0) {
                    // Assuming transactions are Income = Rides
                    const last = data.transactions[0];
                    setLastTripData({ price: last.amount, dist: 0 }); // dist not saved in transaction list yet, simpler schema
                } else {
                    setLastTripData(null);
                }
            });
        }
    }, [isAuthenticated, user?.id]);

    // Simulate Location Service updates
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (isAuthenticated && isTracking && currentScreen === 'home') {
            interval = setInterval(() => {
                setTotalDistance(prev => prev + 0.01);
            }, 3000);
        }
        return () => clearInterval(interval);
    }, [isTracking, currentScreen, isAuthenticated]);

    // --- AUTO SIMULATION LOOP ---
    useEffect(() => {
        let timeout: ReturnType<typeof setTimeout>;

        if (isAutoMode && isAuthenticated) {
            if (simState === 'idle') {
                setSimState('searching');
            } else if (simState === 'searching') {
                const delay = Math.random() * 3000 + 2000;
                timeout = setTimeout(() => {
                    setPrice(Math.random() * 40 + 10);
                    setDistance(Math.random() * 15 + 2);
                    setSimState('offer');
                    setShowOverlay(true);
                }, delay);
            } else if (simState === 'offer') {
                // Waiting for user action.
            } else if (simState === 'riding') {
                timeout = setTimeout(() => {
                    handleFinishRide(); // Auto finish
                }, 5000);
            }
        } else {
            if (simState !== 'idle' && !showOverlay) {
                setSimState('idle');
            }
        }
        return () => clearTimeout(timeout);
    }, [isAutoMode, simState, isAuthenticated]);

    const handleSimulate = () => {
        setShowOverlay(false);
        setTimeout(() => setShowOverlay(true), 100);
        setSimState('offer');
    };

    const handleSaveRide = async () => {
        if (!user?.id) return;
        setSimState('riding');
        setShowOverlay(false);
    };

    const handleFinishRide = async () => {
        const newRide = {
            id: '',
            type: 'income' as 'income',
            category: 'Uber',
            description: 'Corrida Simulada (Auto)',
            amount: price,
            date: new Date()
        };

        if (user?.id) {
            await api.saveTransaction(newRide, user.id);
        }

        setTotalDistance(prev => prev + distance);
        setLastTripData({ price: price, dist: distance });

        const notification = document.createElement('div');
        notification.className = "fixed top-20 left-1/2 -translate-x-1/2 bg-slate-800 border border-emerald-500/50 text-white px-6 py-4 rounded-xl shadow-2xl z-50 flex flex-col items-center gap-2 animate-in slide-in-from-top-4 fade-in duration-300";
        notification.innerHTML = `
            <div class="flex items-center gap-2 text-emerald-400 font-bold">
                <span>💰 + ${formatCurrency(price)}</span>
            </div>
            <p class="text-xs text-slate-400">Corrida Finalizada</p>
            <button id="btn-view-earnings" class="mt-1 text-xs bg-emerald-500/20 text-emerald-300 px-3 py-1.5 rounded-lg hover:bg-emerald-500/30 transition-colors font-medium">
                Ver Interface de Ganhos
            </button>
        `;

        document.body.appendChild(notification);

        document.getElementById('btn-view-earnings')?.addEventListener('click', () => {
            setCurrentScreen('finances');
            notification.remove();
        });

        setTimeout(() => {
            if (document.body.contains(notification)) notification.remove();
        }, 3000);

        setSimState('searching');
    };

    const handleRejectRide = () => {
        setShowOverlay(false);
        setSimState('searching');
    };

    if (!hasCompletedOnboarding) {
        return <OnboardingScreen onComplete={handleOnboardingComplete} />;
    }

    return (
        <div className="min-h-screen bg-slate-900 text-slate-200 font-sans selection:bg-blue-500/30 flex flex-col lg:flex-row overflow-hidden">

            {/* LEFT PANEL: Simulator Controls */}
            <div className="w-full lg:w-[400px] flex-shrink-0 bg-slate-800/50 border-r border-white/5 flex flex-col h-[50vh] lg:h-screen z-10 overflow-y-auto">
                <div className="p-8">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="p-3 bg-blue-600 rounded-xl shadow-lg shadow-blue-500/20">
                            <Car className="text-white" size={24} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-white tracking-tight">GFC Simulator</h1>
                            <p className="text-sm text-slate-400">Dev Environment</p>
                        </div>
                    </div>

                    <div className="space-y-8">
                        <div className="bg-slate-900/50 p-6 rounded-2xl border border-white/5 space-y-6">
                            <div className="flex items-center gap-2 text-blue-400 mb-2">
                                <Sliders size={18} />
                                <h2 className="text-sm font-bold uppercase tracking-wider">Cenário de Teste</h2>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between">
                                    <label className="text-sm font-medium text-slate-300">Preço da Oferta</label>
                                    <span className="text-sm font-bold text-emerald-400">{formatCurrency(price)}</span>
                                </div>
                                <input
                                    type="range"
                                    min="5"
                                    max="100"
                                    step="0.5"
                                    value={price}
                                    onChange={(e) => setPrice(parseFloat(e.target.value))}
                                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 transition-all"
                                />
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between">
                                    <label className="text-sm font-medium text-slate-300">Distância Total</label>
                                    <span className="text-sm font-bold text-blue-400">{distance.toFixed(1)} km</span>
                                </div>
                                <input
                                    type="range"
                                    min="1"
                                    max="50"
                                    step="0.1"
                                    value={distance}
                                    onChange={(e) => setDistance(parseFloat(e.target.value))}
                                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500 hover:accent-purple-400 transition-all"
                                />
                            </div>

                            <div className="pt-2">
                                <div className="flex justify-between text-xs text-slate-500 uppercase font-bold mb-1">
                                    <span>Lucro Previsto</span>
                                    <span>{(price / distance).toFixed(2)} R$/km</span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all duration-300 ${price / distance >= 2 ? 'bg-emerald-500' : price / distance >= 1.3 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                        style={{ width: `${Math.min((price / distance / 4) * 100, 100)}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => setIsAutoMode(!isAutoMode)}
                                disabled={!isAuthenticated}
                                className={`col-span-2 font-semibold py-4 px-6 rounded-xl shadow-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2 ${isAutoMode
                                    ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20 text-white'
                                    : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                                    }`}
                            >
                                <RefreshCw size={20} className={isAutoMode ? "animate-spin" : ""} />
                                {isAutoMode ? 'Parar Teste Automático' : 'Iniciar Teste Automático'}
                            </button>

                            <button
                                onClick={handleSimulate}
                                disabled={!isAuthenticated || isAutoMode}
                                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-xl shadow-lg shadow-blue-900/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                            >
                                <Smartphone size={18} />
                                Manual
                            </button>
                            <button
                                onClick={() => {
                                    setPrice(Math.random() * 50 + 10);
                                    setDistance(Math.random() * 20 + 2);
                                }}
                                disabled={isAutoMode}
                                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 font-medium py-3 rounded-xl border border-white/5 transition-colors flex items-center justify-center gap-2"
                            >
                                <RefreshCw size={16} /> Random
                            </button>
                        </div>

                        <div className={`p-4 rounded-xl border transition-colors ${simState === 'searching' ? 'bg-blue-500/10 border-blue-500/30' :
                            simState === 'riding' ? 'bg-emerald-500/10 border-emerald-500/30' :
                                'bg-slate-900/50 border-white/5'
                            }`}>
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="text-slate-400 text-xs font-bold uppercase">Status do Driver</h4>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${simState === 'searching' ? 'bg-blue-500 text-white animate-pulse' :
                                    simState === 'offer' ? 'bg-amber-500 text-black' :
                                        simState === 'riding' ? 'bg-emerald-500 text-white' :
                                            'bg-slate-700 text-slate-400'
                                    }`}>
                                    {simState === 'searching' ? 'Buscando...' :
                                        simState === 'offer' ? 'Oferta na Tela' :
                                            simState === 'riding' ? 'Em Corrida' : 'Offline'}
                                </span>
                            </div>
                            <p className="text-slate-400 text-xs leading-relaxed">
                                {isAutoMode
                                    ? "O simulador vai gerar ofertas automaticamente. Aceite para iniciar corrida ou feche para pular."
                                    : "Use os controles acima para simular cenários específicos manualmente."}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* RIGHT PANEL: Preview Area */}
            <div className="flex-1 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black relative flex items-center justify-center p-8 lg:h-screen overflow-hidden">
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>

                <PhoneFrame>
                    <div className="relative w-full h-full bg-slate-950 flex flex-col">
                        {!isAuthenticated ? (
                            <LoginScreen />
                        ) : (
                            <>
                                <div className="flex-1 relative overflow-hidden bg-slate-950">
                                    <AnimatePresence mode="wait">
                                        {currentScreen === 'home' && (
                                            <motion.div
                                                key="home"
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: 20 }}
                                                transition={{ duration: 0.2 }}
                                                className="h-full"
                                            >
                                                {showOverlay ? <MapBackground /> : (
                                                    <Dashboard
                                                        isTracking={isTracking}
                                                        totalDistance={totalDistance}
                                                        lastTrip={lastTripData}
                                                        onSimulate={handleSimulate}
                                                        toggleTracking={() => setIsTracking(!isTracking)}
                                                    />
                                                )}

                                                {simState === 'riding' && (
                                                    <div className="absolute inset-0 z-40 bg-slate-900/90 flex flex-col items-center justify-center p-8 text-center animate-in fade-in">
                                                        <div className="w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mb-6 ring-4 ring-blue-500/10 animate-pulse">
                                                            <Car size={32} className="text-blue-400" />
                                                        </div>
                                                        <h2 className="text-xl font-bold text-white mb-2">Corrida em Andamento</h2>
                                                        <p className="text-sm text-slate-400 mb-6">Levando passageiro ao destino...</p>
                                                        <div className="w-full max-w-[200px] h-1 bg-slate-800 rounded-full overflow-hidden">
                                                            <div className="h-full bg-blue-500 animate-progress-indeterminate"></div>
                                                        </div>
                                                    </div>
                                                )}

                                                {showOverlay && (
                                                    <Overlay
                                                        price={price}
                                                        distance={distance}
                                                        appSource={appSource}
                                                        onClose={handleRejectRide}
                                                        onAccept={handleSaveRide}
                                                    />
                                                )}
                                            </motion.div>
                                        )}

                                        {currentScreen === 'finances' && (
                                            <motion.div
                                                key="finances"
                                                initial={{ opacity: 0, x: 20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: -20 }}
                                                transition={{ duration: 0.2 }}
                                                className="h-full"
                                            >
                                                {(user?.publicMetadata?.plano === 'pro' || user?.unsafeMetadata?.plano === 'pro') ? (
                                                    <FinancialUltimateScreen />
                                                ) : (
                                                    <PaywallScreen onUnlock={() => setCurrentScreen('profile')} />
                                                )}
                                            </motion.div>
                                        )}

                                        {currentScreen === 'profile' && (
                                            <motion.div
                                                key="profile"
                                                initial={{ opacity: 0, x: 20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: -20 }}
                                                transition={{ duration: 0.2 }}
                                                className="h-full"
                                            >
                                                <ProfileUltimateScreen />
                                            </motion.div>
                                        )}

                                        {currentScreen === 'autopilot' && (
                                            <motion.div
                                                key="autopilot"
                                                initial={{ opacity: 0, scale: 0.95 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0, scale: 1.05 }}
                                                transition={{ duration: 0.3 }}
                                                className="h-full"
                                            >
                                                <AutoPilotSimulator />
                                            </motion.div>
                                        )}

                                        {currentScreen === 'calculator' && (
                                            <motion.div
                                                key="calculator"
                                                initial={{ opacity: 0, y: 20 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -20 }}
                                                transition={{ duration: 0.3 }}
                                                className="h-full"
                                            >
                                                <OfferCalculatorSimulator
                                                    isActive={isAutoMode}
                                                    onToggle={() => {
                                                        const newVal = !isAutoMode;
                                                        setIsAutoMode(newVal);
                                                        // Also randomise initial state to make it look alive
                                                        if (newVal) {
                                                            setSimState('searching');
                                                            // Pick random app source
                                                            setAppSource(Math.random() > 0.5 ? 'Uber' : '99');
                                                        } else {
                                                            setSimState('idle');
                                                            setShowOverlay(false);
                                                        }
                                                    }}
                                                />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>

                                <div className="h-20 bg-slate-900 border-t border-white/5 flex items-center justify-around px-2 z-30 pb-4">
                                    <button
                                        onClick={() => setCurrentScreen('home')}
                                        className={`flex flex-col items-center gap-1 p-2 w-14 rounded-xl transition-all ${currentScreen === 'home' ? 'text-blue-400 bg-blue-500/10' : 'text-slate-500 hover:text-slate-500 transition-colors'}`}
                                    >
                                        <LayoutDashboard size={20} />
                                        <span className="text-[9px] font-medium">Início</span>
                                    </button>

                                    <button
                                        onClick={() => setCurrentScreen('autopilot')}
                                        className={`flex flex-col items-center gap-1 p-2 w-14 rounded-xl transition-all ${currentScreen === 'autopilot' ? 'text-[#00FF99] bg-[#00FF99]/10' : 'text-slate-500 hover:text-slate-300'}`}
                                    >
                                        <Bot size={20} />
                                        <span className="text-[9px] font-medium">Robô</span>
                                    </button>

                                    <button
                                        onClick={() => setCurrentScreen('calculator')}
                                        className={`flex flex-col items-center gap-1 p-2 w-14 rounded-xl transition-all ${currentScreen === 'calculator' ? 'text-[#00D1FF] bg-[#00D1FF]/10' : 'text-slate-500 hover:text-slate-300'}`}
                                    >
                                        <Sliders size={20} />
                                        <span className="text-[9px] font-medium">Calc</span>
                                    </button>

                                    <button
                                        onClick={() => setCurrentScreen('finances')}
                                        className={`flex flex-col items-center gap-1 p-2 w-14 rounded-xl transition-all ${currentScreen === 'finances' ? 'text-indigo-400 bg-indigo-500/10' : 'text-slate-500 hover:text-slate-300'}`}
                                    >
                                        <div className="relative">
                                            <Wallet size={20} />
                                            {/* Lock Icon for Non-Pros */}
                                            {!(user?.publicMetadata?.plano === 'pro' || user?.unsafeMetadata?.plano === 'pro') && (
                                                <div className="absolute -top-1 -right-1 bg-amber-500 rounded-full p-[2px]">
                                                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                                                </div>
                                            )}
                                        </div>
                                        <span className="text-[9px] font-medium">Finanças</span>
                                    </button>

                                    <button
                                        onClick={() => setCurrentScreen('profile')}
                                        className={`flex flex-col items-center gap-1 p-2 w-14 rounded-xl transition-all ${currentScreen === 'profile' ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500 hover:text-slate-300'}`}
                                    >
                                        <UserIcon size={20} />
                                        <span className="text-[9px] font-medium">Perfil</span>
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </PhoneFrame>

                <div className="absolute bottom-8 text-slate-500 text-xs tracking-widest uppercase">
                    GFC Pro Mobile Preview • React Native / Android View
                </div>
            </div>
        </div>
    );
};

// Import your publishable key
const PUBLISHABLE_KEY = "pk_test_aW4tZXdlLTEwLmNsZXJrLmFjY291bnRzLmRldiQ";

if (!PUBLISHABLE_KEY) {
    throw new Error("Missing Publishable Key");
}

const App = () => {
    return (
        <ClerkProvider
            publishableKey={PUBLISHABLE_KEY}
            localization={ptBR}
            appearance={{
                variables: {
                    colorPrimary: '#2563eb', // blue-600
                    colorText: 'white',
                    colorBackground: '#020617', // slate-950
                    colorInputBackground: '#0f172a', // slate-900
                    colorInputText: 'white',
                    borderRadius: '0.75rem',
                }
            }}
        >
            <AuthProvider>
                <GFCApp />
            </AuthProvider>
        </ClerkProvider>
    );
}

export default App;