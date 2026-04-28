import React, { useState, useEffect, useRef } from 'react';
import { ToggleLeft, ToggleRight, Radio, Activity, Terminal, Play, Square, Circle, Hand, MapPin, Navigation, Star, Clock, ShieldCheck, Mic, Volume2, Waves } from 'lucide-react';
import { SoundManager } from '../utils/SoundManager';

interface AutoPilotConfig {
    minPricePerKm: number;
    maxPickupDistance: number;
    minTotalValue: number;
    apps: {
        uber: boolean;
        nineNine: boolean;
    };
    isAssistiveModeEnabled: boolean;

    // NEW: OPERATION MODES
    operationMode: 'profit_hunting' | 'return_home';

    // Profit Hunting Settings
    isRiskProtectionEnabled: boolean; // Replaces bannedDestinations

    // Return Home Settings
    homeAddress: string;
}

const RISK_ZONES = [
    'Favela', 'Comunidade', 'Vila', 'Complexo', 'Beco', 'Morro', 'Invasão', 'Cracolândia', 'Zona de Risco'
];

interface LogEntry {
    id: string;
    message: string;
    type: 'success' | 'info' | 'error';
    timestamp: string;
}

export const AutoPilotSimulator: React.FC = () => {
    // --- STATE ---
    const [isRunning, setIsRunning] = useState(false);
    const [config, setConfig] = useState<AutoPilotConfig>({
        minPricePerKm: 2.0,
        maxPickupDistance: 100.0,
        minTotalValue: 10.0,
        apps: { uber: true, nineNine: false },
        isAssistiveModeEnabled: false,
        operationMode: 'profit_hunting',
        isRiskProtectionEnabled: true,
        homeAddress: ''
    });

    // Local state for smooth typing
    const [homeInput, setHomeInput] = useState('');
    const [showSuggestions, setShowSuggestions] = useState(false); // For Google Maps Mock


    const [logs, setLogs] = useState<LogEntry[]>([]);

    // ... (rest of state)

    // Sync Config -> Inputs
    // Sync Config -> Inputs
    useEffect(() => {
        setHomeInput(config.homeAddress);
    }, []);

    const handleHomeInputChange = (val: string) => {
        setHomeInput(val);
        setShowSuggestions(val.length > 2);
    };

    const selectHomeAddress = (address: string) => {
        setHomeInput(address);
        setConfig(prev => ({ ...prev, homeAddress: address }));
        setShowSuggestions(false);
    };

    // MANUAL TEST STATE
    const [testDistance, setTestDistance] = useState(5.0);
    const [testPrice, setTestPrice] = useState(20.0);
    const [testApp, setTestApp] = useState<'Uber' | '99'>('Uber');

    // VISUAL SIMULATION STATE
    const [activeOffer, setActiveOffer] = useState<{ id: string, app: 'Uber' | '99', price: number, dist: number, timeToPickup: number, rating: number, destination: string } | null>(null);
    const [clickPos, setClickPos] = useState<{ x: number, y: number } | null>(null);
    const [isListening, setIsListening] = useState(false); // For Voice Command Simulation

    // --- EFFECT: SPAWN OFFERS ---
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (isRunning) {
            if (logs.length === 0 || !logs[0].message.includes('INICIAR')) {
                addLog('🚀 AutoPilot INICIADO. Aguardando chamados...', 'success');
            }

            // Expanded mock destinations to test filtering
            const baseDestinations = [
                'Centro', 'Aeroporto', 'Shopping Mueller', 'Barra Sul', 'Zona Norte',
                'Vila Nova', 'Rua das Flores', 'Favela da Rocinha', 'Comunidade do Alemão',
                'Beco do Zé', 'Morro do Dendê', 'Complexo da Maré', 'Av. Paulista'
            ];

            // CRITICAL: Ensure the User's Home Address is in the potential destination pool!
            // Otherwise they will never receive a ride home.
            const mockDestinations = [...baseDestinations];
            if (config.homeAddress) {
                // Add it multiple times to increase probability for demo purposes
                mockDestinations.push(config.homeAddress);
                mockDestinations.push(config.homeAddress);
                mockDestinations.push(config.homeAddress);
            }

            interval = setInterval(() => {
                if (!activeOffer && Math.random() > 0.6) {
                    const isUber = Math.random() > 0.5;
                    const appName = isUber ? 'Uber' : '99';
                    const randomDest = mockDestinations[Math.floor(Math.random() * mockDestinations.length)];

                    setActiveOffer({
                        id: Math.random().toString(),
                        app: appName,
                        price: Math.random() * 40 + 8,
                        dist: parseFloat((Math.random() * 12 + 1).toFixed(1)),
                        timeToPickup: Math.floor(Math.random() * 10 + 2),
                        rating: parseFloat((Math.random() * 1 + 4).toFixed(2)),
                        destination: randomDest
                    });
                }
            }, 3500);
        }
        return () => clearInterval(interval);
    }, [isRunning, activeOffer, config.homeAddress]); // Added config.homeAddress dependency


    // --- EFFECT: AUTO PILOT LOGIC (The Brain) ---
    useEffect(() => {
        if (!activeOffer || !isRunning) return;

        // SIMULATE APP DETECTION LOG (HANDSHAKE)
        const appName = activeOffer.app;
        if (appName === 'Uber') {
            addLog(`🟢 Uber Detectado! Destino: ${activeOffer.destination}`, "success");
        } else {
            addLog(`🟡 99 Pop Detectada! Destino: ${activeOffer.destination}`, "success");
        }

        // --- ASSISTIVE MODE TRIGGER ---
        if (config.isAssistiveModeEnabled) {
            handleAssistiveFeatures(activeOffer);
        }

        const reactionTime = Math.random() * 1000 + 800; // Faster reactions

        const timeout = setTimeout(() => {
            // STOP Listening if still listening
            setIsListening(false);

            const { app, price, dist, destination } = activeOffer;
            const pricePerKm = price / dist;
            let accepted = true;
            let reason = '';

            // 1. FILTROS GERAIS
            if (app === 'Uber' && !config.apps.uber) { accepted = false; reason = 'App Desativado'; }
            else if (app === '99' && !config.apps.nineNine) { accepted = false; reason = 'App Desativado'; }
            else if (dist > config.maxPickupDistance) { accepted = false; reason = `Longe (${dist}km)`; }
            else if (price < config.minTotalValue) { accepted = false; reason = `Valor Baixo (R$${price.toFixed(0)})`; }
            else if (pricePerKm < config.minPricePerKm) { accepted = false; reason = `Km Baixo (R$${pricePerKm.toFixed(2)})`; }

            // 2. MODES LOGIC
            // A. RISK PROTECTION (Active in both modes)
            if (accepted && config.isRiskProtectionEnabled) {
                const isRisk = RISK_ZONES.some(zone =>
                    destination.toLowerCase().includes(zone.toLowerCase())
                );
                if (isRisk) {
                    accepted = false;
                    reason = `🚫 ÁREA DE RISCO: ${destination}`;
                }
            }

            // B. RETURN HOME MODE
            if (accepted && config.operationMode === 'return_home') {
                if (!config.homeAddress) {
                    accepted = false;
                    reason = '⚠️ Sem Endereço de Casa';
                } else {
                    const matchesHome = destination.toLowerCase().includes(config.homeAddress.toLowerCase()) ||
                        config.homeAddress.toLowerCase().includes(destination.toLowerCase());

                    if (!matchesHome) {
                        accepted = false;
                        reason = `Fora da Rota de Casa`;
                    } else {
                        // Bonus for home match
                        addLog('🏠 Rota para Casa Detectada!', 'success');
                    }
                }
            }

            if (accepted) {
                triggerClick();
                // --- SOUND EFFECT: ACCEPT ---
                SoundManager.playSuccess();
                addLog(`[${app.toUpperCase()}] R$${price.toFixed(2)} -> CLICK! 👆✅`, 'success');
                setTimeout(() => setActiveOffer(null), 800);
            } else {
                // --- SOUND EFFECT: REJECT ---
                if (config.isAssistiveModeEnabled) {
                    const rejectUtterance = new SpeechSynthesisUtterance("Recusada.");
                    rejectUtterance.lang = 'pt-BR';
                    window.speechSynthesis.speak(rejectUtterance);
                }

                addLog(`[${app.toUpperCase()}] Recusada: ${reason} ❌`, 'error');
                setTimeout(() => setActiveOffer(null), 1500);
            }

        }, reactionTime + (config.isAssistiveModeEnabled ? 1500 : 0));

        return () => clearTimeout(timeout);
    }, [activeOffer, isRunning, config]);

    // --- ASSISTIVE FEATURES ---
    const handleAssistiveFeatures = (offer: { price: number, dist: number }) => {
        // 1. VIBRATION
        if (navigator.vibrate) {
            navigator.vibrate([0, 500, 200, 500]); // Good pattern
        }

        // 2. TTS
        const text = `Oferta de ${offer.price.toFixed(0)} reais. ${offer.dist.toFixed(0)} quilômetros.`;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'pt-BR';
        utterance.rate = 1.2;
        window.speechSynthesis.speak(utterance);
        addLog(`🗣️ FALANDO: "${text}"`, 'info');

        // 3. VOICE LISTENING VISUAL
        setTimeout(() => {
            setIsListening(true);
            addLog("🎤 Ouvindo comando 'ACEITAR'...", 'info');
        }, 1500); // Wait for speech to start
    };

    const triggerClick = () => {
        setClickPos({ x: Math.random() * 40 - 20, y: Math.random() * 40 - 20 });
        setTimeout(() => setClickPos(null), 300);
    };

    // --- HELPER FUNC ---
    const runManualTest = () => {
        const { app, price, dist } = { app: testApp, price: testPrice, dist: testDistance };

        // SIMULATE DETECTION
        if (app === 'Uber') addLog("🟢 [SIMULAÇÃO] Uber Detectado...", "success");
        else addLog("🟡 [SIMULAÇÃO] 99 Detectada...", "success");

        const pricePerKm = price / dist;
        let accepted = true;
        let reason = '';

        if (app === 'Uber' && !config.apps.uber) { accepted = false; reason = 'App Desativado'; }
        else if (app === '99' && !config.apps.nineNine) { accepted = false; reason = 'App Desativado'; }
        else if (dist > config.maxPickupDistance) { accepted = false; reason = `Longe`; }
        else if (price < config.minTotalValue) { accepted = false; reason = `Valor Baixo`; }
        else if (pricePerKm < config.minPricePerKm) { accepted = false; reason = `Km Baixo`; }

        const prefix = `[TEST-${app.toUpperCase()}]`;
        if (accepted) addLog(`${prefix} Of: R$${price.toFixed(2)} (${dist}km) -> ACEITA ✅`, 'success');
        else addLog(`${prefix} Of: R$${price.toFixed(2)} (${dist}km) -> RECUSADA (${reason}) ❌`, 'error');
    };

    const addLog = (msg: string, type: 'success' | 'info' | 'error') => {
        setLogs(prev => [{
            id: Math.random().toString(),
            message: msg,
            type: type,
            timestamp: new Date().toLocaleTimeString(),
        }, ...prev].slice(0, 8));
    };

    const toggleService = () => {
        if (!isRunning && !config.apps.uber && !config.apps.nineNine) {
            alert('Erro: Selecione pelo menos um App');
            return;
        }
        setIsRunning(!isRunning);
        if (isRunning) {
            addLog('Serviço Parado Manualmente 🛑', 'info');
            window.speechSynthesis.cancel();
            setIsListening(false);
        }
    };

    return (
        <div className="flex flex-col h-full bg-slate-950 text-slate-200 p-4 font-sans overflow-hidden relative">

            {/* --- LISTENING OVERLAY (ASSISTIVE MODE) --- */}
            {isListening && activeOffer && (
                <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center animate-in fade-in zoom-in duration-300">
                    <div className="bg-black/80 backdrop-blur-md rounded-full p-6 border-2 border-[#00D1FF] shadow-[0_0_50px_rgba(0,209,255,0.4)] flex items-center justify-center relative">
                        <div className="absolute inset-0 bg-[#00D1FF]/20 rounded-full animate-ping"></div>
                        <Mic size={32} className="text-[#00D1FF] animate-pulse" />
                    </div>
                    <div className="mt-4 bg-black/90 px-4 py-2 rounded-xl text-[#00D1FF] font-bold text-sm tracking-widest uppercase border border-[#00D1FF]/30">
                        Ouvindo "ACEITAR"...
                    </div>
                    {/* Simulated Voice Command Button */}
                    <button
                        onClick={() => {
                            addLog("🗣️ [SIM] Voz detectada: 'ACEITAR'", 'success');
                            setIsListening(false);
                            // Force confirm log visual
                        }}
                        className="mt-2 bg-slate-800 hover:bg-slate-700 text-xs text-white px-3 py-1 rounded transition-colors"
                    >
                        (Clique para Simular Voz)
                    </button>
                </div>
            )}

            {/* --- REALISTIC UBER/99 OVERLAY --- */}
            {activeOffer && (
                <div className="absolute inset-0 z-50 flex flex-col justify-end animate-in fade-in duration-200 pointer-events-none">

                    {/* MAP BACKGROUND MOCK */}
                    <div className="absolute inset-0 bg-slate-900">
                        {/* Streets */}
                        <div className="absolute top-0 left-0 w-full h-full opacity-30">
                            <div className="absolute top-1/2 left-0 w-full h-4 bg-slate-700 rotate-12 transform -translate-y-1/2"></div>
                            <div className="absolute top-0 left-1/3 h-full w-4 bg-slate-700 rotate-12"></div>
                        </div>
                        {/* Pickup Pin */}
                        <div className="absolute top-[40%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                            <div className="bg-slate-950 text-white px-2 py-1 text-xs rounded mb-1 font-bold shadow-lg border border-slate-700">5 min</div>
                            <MapPin size={32} className="text-blue-500 fill-blue-500" />
                        </div>
                    </div>

                    {/* UBER STYLE CARD (Preserve Specific Branding) */}
                    {activeOffer.app === 'Uber' && (
                        <div className="bg-slate-900 w-full rounded-t-3xl p-5 shadow-[0_-5px_30px_rgba(0,0,0,0.8)] border-t border-slate-700 animate-in slide-in-from-bottom-20 duration-300 relative">
                            {/* ... (Uber Card Content) ... */}
                            <div className="flex justify-between items-center mb-6">
                                <div className="bg-black/50 px-3 py-1 rounded-full flex items-center gap-1">
                                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                    <span className="text-xs font-bold text-gray-300">UberX</span>
                                </div>
                                <div className="flex items-center gap-1 bg-slate-800 px-2 py-1 rounded-lg">
                                    <Star size={12} className="text-white" fill="white" />
                                    <span className="text-xs font-bold">{activeOffer.rating}</span>
                                </div>
                            </div>

                            <div className="text-center mb-6">
                                <div className="flex justify-center items-baseline gap-1">
                                    <span className="text-lg font-medium text-slate-400">R$</span>
                                    <span className="text-5xl font-bold text-white tracking-tight">{activeOffer.price.toFixed(2)}</span>
                                </div>
                                <p className="text-slate-500 text-sm mt-1">Estimativa oficial</p>
                            </div>

                            <div className="flex justify-between items-center mb-8 px-4">
                                <div className="text-center">
                                    <span className="block text-2xl font-bold text-white">{activeOffer.dist}</span>
                                    <span className="text-xs text-slate-400 uppercase font-bold">Quilômetros</span>
                                </div>
                                <div className="h-8 w-[1px] bg-slate-700"></div>
                                <div className="text-center">
                                    <span className="block text-2xl font-bold text-white">{activeOffer.timeToPickup}</span>
                                    <span className="text-xs text-slate-400 uppercase font-bold">Minutos</span>
                                </div>
                            </div>

                            <div className="w-full bg-[#276EF1] h-16 rounded-xl flex items-center justify-center relative overflow-hidden shadow-lg shadow-blue-900/40">
                                <span className="text-xl font-bold tracking-wide text-white">Aceitar UberX</span>
                                {clickPos && (
                                    <div className="absolute w-28 h-28 bg-white/40 rounded-full animate-ping"
                                        style={{ left: `50%`, top: `50%`, transform: `translate(-50%, -50%) translate(${clickPos.x}px, ${clickPos.y}px)` }}
                                    />
                                )}
                            </div>
                        </div>
                    )}

                    {/* 99 STYLE CARD (Preserve Specific Branding) */}
                    {activeOffer.app === '99' && (
                        <div className="bg-white w-full rounded-t-3xl p-5 shadow-[0_-5px_30px_rgba(0,0,0,0.5)] animate-in slide-in-from-bottom-20 duration-300 relative text-black">
                            {/* ... (99 Card Content - Keep as is, it's specific branding) ... */}
                            <div className="flex justify-between items-center mb-4">
                                <div className="bg-[#eaebef] px-3 py-1 rounded-full">
                                    <span className="text-xs font-bold text-slate-700">99Pop</span>
                                </div>
                                <div className="bg-[#FFCC00] text-black text-xs font-bold px-2 py-1 rounded uppercase tracking-tighter">
                                    Prioridade
                                </div>
                            </div>
                            <div className="flex justify-between items-end mb-6 border-b border-gray-100 pb-6">
                                <div>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-sm font-bold text-gray-500">R$</span>
                                        <span className="text-5xl font-black text-black tracking-tighter">{activeOffer.price.toFixed(2)}</span>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="flex items-center gap-1 text-xs font-bold bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
                                            <Navigation size={10} /> {activeOffer.timeToPickup} min
                                        </span>
                                        <span className="text-sm font-bold text-gray-600">{activeOffer.dist} km total</span>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end">
                                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center mb-1">
                                        <ShieldCheck size={20} className="text-gray-500" />
                                    </div>
                                    <span className="text-[10px] font-bold text-gray-400">Verificado</span>
                                </div>
                            </div>
                            <div className="w-full bg-[#FFCC00] h-14 rounded-full flex items-center justify-center relative overflow-hidden shadow-lg shadow-yellow-500/30">
                                <span className="text-lg font-black uppercase tracking-wide text-black">Aceitar Corrida</span>
                                {clickPos && (
                                    <div className="absolute w-24 h-24 bg-black/10 rounded-full animate-ping"
                                        style={{ left: `50%`, top: `50%`, transform: `translate(-50%, -50%) translate(${clickPos.x}px, ${clickPos.y}px)` }}
                                    />
                                )}
                            </div>
                        </div>
                    )}

                </div>
            )}

            {/* HEADER */}
            <div className="flex justify-between items-center mb-6 pt-6 z-10">
                <h1 className="text-xl font-bold tracking-widest text-slate-200">GFC AUTO-PILOT</h1>
                <div className={`w-3 h-3 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.8)] ${isRunning ? 'bg-blue-500 shadow-blue-500/50' : 'bg-rose-500'}`}></div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pb-20 custom-scrollbar z-10">

                {/* 1. STATUS CARD (THE BRAIN) */}
                <div className="bg-slate-900 rounded-2xl p-5 border border-slate-800 shadow-sm">
                    <h2 className="text-xs font-bold text-slate-500 mb-6 tracking-widest">STATUS DE OPERAÇÃO</h2>

                    {/* Brain Circle */}
                    <div className="flex justify-center mb-6">
                        <div className={`w-24 h-24 rounded-full border-4 flex items-center justify-center transition-all duration-500 ${isRunning
                            ? 'border-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.2)] bg-blue-500/5'
                            : 'border-slate-800 bg-slate-900'
                            }`}>
                            <span className={`text-sm font-bold ${isRunning ? 'text-blue-400 animate-pulse' : 'text-slate-600'}`}>
                                {isRunning ? 'ON' : 'OFF'}
                            </span>
                        </div>
                    </div>

                    {/* ASSISTIVE MODE SWITCH */}
                    <div
                        onClick={() => setConfig({ ...config, isAssistiveModeEnabled: !config.isAssistiveModeEnabled })}
                        className={`flex items-center justify-between p-3 rounded-xl border mb-6 cursor-pointer transition-all ${config.isAssistiveModeEnabled
                            ? 'bg-slate-800 border-[#00D1FF]/50 shadow-[0_0_20px_rgba(0,209,255,0.15)]'
                            : 'bg-slate-950 border-slate-800'
                            }`}
                    >
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${config.isAssistiveModeEnabled ? 'bg-[#00D1FF]/20 text-[#00D1FF]' : 'bg-slate-800 text-slate-600'}`}>
                                <Waves size={20} />
                            </div>
                            <div className="flex flex-col">
                                <span className={`text-sm font-bold ${config.isAssistiveModeEnabled ? 'text-[#00D1FF]' : 'text-slate-400'}`}>
                                    MODO ASSISTIVO
                                </span>
                                <span className="text-[10px] text-slate-500">Voz, Vibração e Comandos</span>
                            </div>
                        </div>
                        <div className={`w-12 h-6 rounded-full p-1 relative transition-colors ${config.isAssistiveModeEnabled ? 'bg-[#00D1FF]' : 'bg-slate-700'}`}>
                            <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${config.isAssistiveModeEnabled ? 'translate-x-6' : 'translate-x-0'}`}></div>
                        </div>
                    </div>

                    {/* Toggles */}
                    <div className="flex gap-3 mb-6">
                        {/* Uber Toggle */}
                        <div
                            // Lógica: Se ativar um, desativa o outro imediatamente (Radio Button Behavior)
                            onClick={() => {
                                const newValue = !config.apps.uber;
                                setConfig({
                                    ...config,
                                    apps: {
                                        uber: newValue,
                                        nineNine: newValue ? false : config.apps.nineNine // Se ligou Uber, mata 99
                                    }
                                });
                            }}
                            className={`flex-1 p-3 rounded-xl flex flex-col items-center cursor-pointer border transition-all ${config.apps.uber ? 'bg-slate-800 border-slate-600' : 'bg-slate-950 border-transparent opacity-50'}`}
                        >
                            <span className="text-xs text-slate-400 mb-1">Uber</span>
                            <div className={`w-3 h-3 rounded-full ${config.apps.uber ? 'bg-[#00FF99] shadow-[0_0_10px_#00FF99]' : 'bg-slate-700'}`}></div>
                        </div>

                        {/* 99 Toggle */}
                        <div
                            onClick={() => {
                                const newValue = !config.apps.nineNine;
                                setConfig({
                                    ...config,
                                    apps: {
                                        nineNine: newValue,
                                        uber: newValue ? false : config.apps.uber // Se ligou 99, mata Uber
                                    }
                                });
                            }}
                            className={`flex-1 p-3 rounded-xl flex flex-col items-center cursor-pointer border transition-all ${config.apps.nineNine ? 'bg-slate-800 border-slate-600' : 'bg-slate-950 border-transparent opacity-50'}`}
                        >
                            <span className="text-xs text-slate-400 mb-1">99</span>
                            <div className={`w-3 h-3 rounded-full ${config.apps.nineNine ? 'bg-[#FFCC00] shadow-[0_0_10px_#FFCC00]' : 'bg-slate-700'}`}></div>
                        </div>
                    </div>

                    {/* Main Button */}
                    <button
                        onClick={toggleService}
                        className={`w-full py-3 rounded-xl font-bold text-white tracking-wider transition-all active:scale-95 flex items-center justify-center gap-2 ${isRunning
                            ? 'bg-rose-500 hover:bg-rose-600 shadow-[0_0_15px_rgba(244,63,94,0.2)]'
                            : 'bg-blue-600 hover:bg-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.2)]'
                            }`}
                    >
                        {isRunning ? <Square size={16} fill="white" /> : <Play size={16} fill="white" />}
                        {isRunning ? 'PARAR' : 'INICIAR'}
                    </button>
                </div>

                {/* --- ADVANCED DESTINATION CONTROLS (NEW UI) --- */}
                <div className="bg-slate-900 rounded-2xl p-0 border border-slate-800 shadow-sm mt-4">
                    {/* TABS */}
                    <div className="flex border-b border-slate-800">
                        <button
                            onClick={() => setConfig({ ...config, operationMode: 'profit_hunting' })}
                            className={`flex-1 p-3 text-[10px] font-bold tracking-widest transition-colors ${config.operationMode === 'profit_hunting' ? 'bg-slate-800 text-blue-400' : 'text-slate-500 hover:text-slate-400'}`}
                        >
                            CAÇA-LUCRO
                        </button>
                        <button
                            onClick={() => setConfig({ ...config, operationMode: 'return_home' })}
                            className={`flex-1 p-3 text-[10px] font-bold tracking-widest transition-colors ${config.operationMode === 'return_home' ? 'bg-slate-800 text-[#FF00E6]' : 'text-slate-500 hover:text-slate-400'}`}
                        >
                            VOLTAR P/ CASA
                        </button>
                    </div>

                    <div className="p-5">
                        {/* MODE: PROFIT HUNTING */}
                        {config.operationMode === 'profit_hunting' && (
                            <div className="animate-in fade-in slide-in-from-left-4 duration-300">
                                <h3 className="text-[10px] text-slate-500 mb-3 uppercase tracking-wider">Proteção Automática</h3>
                                {/* Risk Shield Toggle */}
                                <div
                                    onClick={() => setConfig({ ...config, isRiskProtectionEnabled: !config.isRiskProtectionEnabled })}
                                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${config.isRiskProtectionEnabled
                                        ? 'bg-slate-950/50 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)]'
                                        : 'bg-slate-950 border-slate-800'
                                        }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <ShieldCheck size={20} className={config.isRiskProtectionEnabled ? "text-red-500" : "text-slate-600"} />
                                        <div>
                                            <span className={`text-sm font-bold block ${config.isRiskProtectionEnabled ? 'text-white' : 'text-slate-500'}`}>Bloqueio de Risco</span>
                                            <span className="text-[10px] text-slate-500">Database GFC (Favela/Comunidade)</span>
                                        </div>
                                    </div>
                                    <div className={`w-10 h-5 rounded-full p-0.5 relative transition-colors ${config.isRiskProtectionEnabled ? 'bg-red-500' : 'bg-slate-700'}`}>
                                        <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${config.isRiskProtectionEnabled ? 'translate-x-5' : 'translate-x-0'}`}></div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* MODE: RETURN HOME */}
                        {config.operationMode === 'return_home' && (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                                <h3 className="text-[10px] text-slate-500 mb-3 uppercase tracking-wider">Destino Desejado</h3>
                                {/* Google Maps Simulated Input */}
                                <div className="relative">
                                    <div className="absolute left-3 top-3 text-slate-500">
                                        <MapPin size={16} />
                                    </div>
                                    <input
                                        type="text"
                                        value={homeInput}
                                        onChange={(e) => handleHomeInputChange(e.target.value)}
                                        placeholder="Buscar endereço no Google Maps..."
                                        className="w-full bg-slate-950 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-sm text-white focus:border-[#FF00E6] outline-none transition-colors placeholder:text-slate-600"
                                    />
                                    {/* Mock Suggestions */}
                                    {showSuggestions && (
                                        <div className="absolute top-full left-0 w-full bg-slate-900 border border-slate-700 rounded-xl mt-2 z-50 shadow-xl overflow-hidden animate-in zoom-in-95 duration-100">
                                            {/* CUSTOM SEARCH OPTION */}
                                            <div
                                                onClick={() => selectHomeAddress(homeInput)}
                                                className="p-3 text-xs text-blue-400 hover:bg-slate-800 cursor-pointer flex items-center gap-2 border-b border-slate-800 font-bold"
                                            >
                                                <MapPin size={12} />
                                                Usar endereço: "{homeInput}"
                                            </div>

                                            {['Rua da Minha Casa 123', 'Av. Paulista, 1000', 'Condomínio Jardins', 'Rua Augusta, 500'].map(addr => (
                                                <div
                                                    key={addr}
                                                    onClick={() => selectHomeAddress(addr)}
                                                    className="p-3 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer flex items-center gap-2 border-b border-slate-800 last:border-0"
                                                >
                                                    <MapPin size={12} className="text-slate-500" />
                                                    {addr}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {config.homeAddress && (
                                    <div className="mt-3 bg-[#FF00E6]/10 border border-[#FF00E6]/30 rounded-lg p-3 flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-[#FF00E6] animate-pulse"></div>
                                        <div className="flex flex-col">
                                            <span className="text-[10px] text-[#FF00E6] font-bold uppercase tracking-wider">Destino Ativo</span>
                                            <span className="text-xs text-white font-medium">{config.homeAddress}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* 2. REGRAS FINANCEIRAS (Antigo Regras de Aceite) */}
                <div className="bg-slate-900 rounded-2xl p-5 border border-slate-800 shadow-sm mt-4">
                    <h2 className="text-xs font-bold text-slate-500 mb-6 tracking-widest">REGRAS FINANCEIRAS</h2>

                    {/* Distance Slider */}
                    <div className="mb-6">
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-sm text-slate-400">Distância Máx.</span>
                            <span className="text-xl font-bold text-blue-400">{config.maxPickupDistance.toFixed(1)} km</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="100" // INCREASED TO 100KM
                            step="1"
                            value={config.maxPickupDistance}
                            onChange={(e) => setConfig({ ...config, maxPickupDistance: parseFloat(e.target.value) })}
                            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                        <div className="flex justify-between text-[10px] text-slate-600 mt-1">
                            <span>0km</span>
                            <span>50km</span>
                            <span>100km</span>
                        </div>
                    </div>

                    <div className="h-[1px] bg-slate-800 w-full my-6"></div>

                    {/* Inputs */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-[10px] text-slate-400 block mb-2 uppercase">Mín. por KM</label>
                            <div className="flex bg-slate-950 rounded-lg border border-slate-800 overflow-hidden items-center">
                                <span className="pl-3 text-slate-500 font-bold text-xs">R$</span>
                                <input
                                    type="number"
                                    value={config.minPricePerKm}
                                    onChange={(e) => setConfig({ ...config, minPricePerKm: parseFloat(e.target.value) })}
                                    className="bg-transparent text-white w-full p-2 outline-none font-bold text-sm"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-[10px] text-slate-400 block mb-2 uppercase">Mín. Total</label>
                            <div className="flex bg-slate-950 rounded-lg border border-slate-800 overflow-hidden items-center">
                                <span className="pl-3 text-slate-500 font-bold text-xs">R$</span>
                                <input
                                    type="number"
                                    value={config.minTotalValue}
                                    onChange={(e) => setConfig({ ...config, minTotalValue: parseFloat(e.target.value) })}
                                    className="bg-transparent text-white w-full p-2 outline-none font-bold text-sm"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. SIMULADOR DE DECISÃO */}
                <div className="bg-slate-900 rounded-2xl p-5 border border-slate-800 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                        <Activity size={14} className="text-blue-500" />
                        <h2 className="text-xs font-bold text-blue-500 tracking-widest">SIMULADOR DE OFERTA</h2>
                    </div>

                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            {/* Test App Source */}
                            <div className="col-span-2 flex bg-slate-950 p-1 rounded-lg border border-slate-800">
                                <button
                                    onClick={() => setTestApp('Uber')}
                                    className={`flex-1 py-1 text-xs rounded-md font-bold transition-colors ${testApp === 'Uber' ? 'bg-slate-800 text-white' : 'text-slate-500'}`}
                                >
                                    Uber
                                </button>
                                <button
                                    onClick={() => setTestApp('99')}
                                    className={`flex-1 py-1 text-xs rounded-md font-bold transition-colors ${testApp === '99' ? 'bg-slate-800 text-[#FFCC00]' : 'text-slate-500'}`}
                                >
                                    99
                                </button>
                            </div>

                            <div>
                                <label className="text-[9px] text-slate-500 block mb-1">DISTÂNCIA (KM)</label>
                                <input
                                    type="number"
                                    value={testDistance}
                                    onChange={(e) => setTestDistance(parseFloat(e.target.value))}
                                    className="bg-slate-950 text-white w-full p-2 rounded border border-slate-800 text-sm"
                                />
                            </div>
                            <div>
                                <label className="text-[9px] text-slate-500 block mb-1">PREÇO (R$)</label>
                                <input
                                    type="number"
                                    value={testPrice}
                                    onChange={(e) => setTestPrice(parseFloat(e.target.value))}
                                    className="bg-slate-950 text-white w-full p-2 rounded border border-slate-800 text-sm"
                                />
                            </div>
                        </div>

                        <button
                            onClick={runManualTest}
                            className="w-full py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-bold text-blue-400 uppercase tracking-wider transition-colors border border-slate-700"
                        >
                            Testar Regras
                        </button>
                    </div>
                </div>

                {/* 4. TERMINAL LOGS */}
                <div className="bg-black rounded-xl p-4 border border-slate-800 shadow-sm">
                    <div className="flex items-center gap-2 mb-3 border-b border-slate-800 pb-2">
                        <Terminal size={14} className="text-blue-500" />
                        <span className="text-xs font-bold text-blue-500 tracking-widest">_TERMINAL_LOGS</span>
                    </div>
                    <div className="font-mono text-xs space-y-2 min-h-[100px]">
                        {logs.length === 0 && <span className="text-slate-600">_aguardando_eventos...</span>}
                        {logs.map(log => (
                            <div key={log.id} className="animate-in fade-in slide-in-from-left-2 duration-300">
                                <span className="text-slate-600">[{log.timestamp}]</span>{' '}
                                <span className={`${log.type === 'success' ? 'text-emerald-400' : log.type === 'error' ? 'text-red-400' : 'text-slate-300'}`}>
                                    {log.message}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Spacer for Bottom Nav */}
                <div className="h-10"></div>
            </div >
        </div >
    );
};
