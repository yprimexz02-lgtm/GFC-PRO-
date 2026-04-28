import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Switch,
    TouchableOpacity,
    ScrollView,
    NativeModules,
    NativeEventEmitter,
    Alert,
    TextInput,
    Dimensions,
    StatusBar,
    SafeAreaView,
    ActivityIndicator
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';

// --- TYPES ---
interface AutoPilotConfig {
    minPricePerKm: number;
    maxPickupDistance: number;
    minTotalValue: number;
    apps: {
        uber: boolean;
        nineNine: boolean;
    };
    isAssistiveModeEnabled: boolean;
    bannedDestinations: string[];
    targetDestination: string;
    isDirectionalModeEnabled: boolean;
}

interface LogEntry {
    id: string;
    message: string;
    type: 'success' | 'info' | 'error';
    timestamp: string;
}

const STORAGE_KEY = '@gfc_autopilot_config';
const { width } = Dimensions.get('window');

// Access the Real Native Module
const { AutoPilotModule } = NativeModules;

export const AutoPilotScreen = () => {
    // --- STATE ---
    const [isRunning, setIsRunning] = useState(false);
    const [isInitializing, setIsInitializing] = useState(true);
    const [nativeModuleError, setNativeModuleError] = useState(false);

    const [config, setConfig] = useState<AutoPilotConfig>({
        minPricePerKm: 2.0,
        maxPickupDistance: 3.0,
        minTotalValue: 10.0,
        apps: { uber: true, nineNine: false },
        isAssistiveModeEnabled: false,
        bannedDestinations: [],
        targetDestination: '',
        isDirectionalModeEnabled: false
    });
    const [logs, setLogs] = useState<LogEntry[]>([]);

    // Local state for inputs
    const [pricePerKmInput, setPricePerKmInput] = useState('2.0');
    const [minTotalInput, setMinTotalInput] = useState('10.0');
    const [bannedInput, setBannedInput] = useState('');
    const [targetInput, setTargetInput] = useState('');

    // --- LIFECYCLE ---
    useEffect(() => {
        const init = async () => {
            if (!AutoPilotModule) {
                console.warn("AutoPilotModule Native Module not found!");
                setNativeModuleError(true);
                setIsInitializing(false);
                return;
            }

            // Safe initialization
            try {
                await loadConfig();
            } catch (e) {
                console.error("Config load failed", e);
            } finally {
                setIsInitializing(false);
            }
        };

        init();

        let eventEmitter: NativeEventEmitter | null = null;
        let subscription: any = null;

        if (AutoPilotModule) {
            try {
                eventEmitter = new NativeEventEmitter(AutoPilotModule);
                subscription = eventEmitter.addListener('LOG_EVENT', handleNativeLog);
            } catch (e) {
                console.error("Event Listener Fail", e);
            }
        }

        return () => {
            if (subscription) subscription.remove();
        };
    }, []);

    // Sync config -> inputs
    useEffect(() => {
        setPricePerKmInput(config.minPricePerKm.toString());
        setMinTotalInput(config.minTotalValue.toString());
        setBannedInput(config.bannedDestinations.join(', '));
        setTargetInput(config.targetDestination);
    }, [config.minPricePerKm, config.minTotalValue, config.bannedDestinations, config.targetDestination]);

    const loadConfig = async () => {
        try {
            const saved = await AsyncStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                setConfig({
                    ...config,
                    ...parsed,
                    bannedDestinations: parsed.bannedDestinations || [],
                    targetDestination: parsed.targetDestination || '',
                    isDirectionalModeEnabled: parsed.isDirectionalModeEnabled || false
                });
            }
        } catch (e) {
            console.error('Failed to load config', e);
        }
    };

    const handleNativeLog = (event: any) => {
        const newLog: LogEntry = {
            id: Math.random().toString(),
            message: event.message || JSON.stringify(event),
            type: event.type || 'info',
            timestamp: new Date().toLocaleTimeString(),
        };
        setLogs(prev => [newLog, ...prev].slice(0, 5));
    };

    // --- ACTIONS ---
    const handlePriceChange = (text: string) => {
        setPricePerKmInput(text);
        const val = parseFloat(text);
        if (!isNaN(val)) {
            setConfig(prev => ({ ...prev, minPricePerKm: val }));
        }
    };

    const handleTotalValueChange = (text: string) => {
        setMinTotalInput(text);
        const val = parseFloat(text);
        if (!isNaN(val)) {
            setConfig(prev => ({ ...prev, minTotalValue: val }));
        }
    };

    const handleBannedChange = (text: string) => {
        setBannedInput(text);
        const list = text.split(',').map(s => s.trim()).filter(s => s.length > 0);
        setConfig(prev => ({ ...prev, bannedDestinations: list }));
    };

    const handleTargetChange = (text: string) => {
        setTargetInput(text);
        setConfig(prev => ({ ...prev, targetDestination: text.trim() }));
    };

    const toggleService = async () => {
        if (!AutoPilotModule) {
            Alert.alert("Erro Técnico", "O Módulo Nativo não está linkado corretamente neste build.");
            return;
        }

        if (isRunning) {
            try {
                AutoPilotModule.stopService();
            } catch (e) {
                Alert.alert("Erro", "Falha ao parar o serviço");
            }
            setIsRunning(false);
            addLog('Serviço Parado Manualmente 🛑', 'info');
        } else {
            if (!config.apps.uber && !config.apps.nineNine) {
                Alert.alert('Erro', 'Selecione pelo menos um App (Uber ou 99).');
                return;
            }

            try {
                await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(config));
                AutoPilotModule.startService(config);
                setIsRunning(true);
                addLog('🚀 AutoPilot INICIADO', 'success');
            } catch (e) {
                Alert.alert('Erro', 'Falha ao iniciar serviço native: ' + e);
            }
        }
    };

    const addLog = (msg: string, type: 'success' | 'info' | 'error') => {
        setLogs(prev => [{
            id: Math.random().toString(),
            message: msg,
            type: type,
            timestamp: new Date().toLocaleTimeString(),
        }, ...prev].slice(0, 5));
    };

    // --- RENDER ---
    if (isInitializing) {
        return (
            <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#00FF99" />
                <Text style={{ color: '#00FF99', marginTop: 10 }}>Iniciando Sistemas...</Text>
            </View>
        );
    }

    if (nativeModuleError) {
        return (
            <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
                <Text style={{ color: '#FF4444', fontSize: 18, marginBottom: 10, textAlign: 'center' }}>⚠️ Erro de Inicialização</Text>
                <Text style={{ color: '#CCC', textAlign: 'center' }}>O Módulo Nativo 'AutoPilotModule' não foi carregado corretamente.</Text>
                <Text style={{ color: '#666', marginTop: 20, textAlign: 'center' }}>Tente reconstruir o app com: npx expo run:android</Text>
            </View>
        );
    }

    return (
        <ScrollView contentContainerStyle={styles.scroll}>
            {/* 1. STATUS CARD */}
            <View style={styles.card}>
                <Text style={styles.cardTitle}>STATUS DE OPERAÇÃO</Text>
                <View style={styles.brainContainer}>
                    <View style={[styles.brainCircle, isRunning && styles.brainPulsing]}>
                        <Text style={styles.brainText}>{isRunning ? 'ONLINE' : 'OFFLINE'}</Text>
                    </View>
                </View>

                <View style={styles.togglesRow}>
                    <View style={styles.toggleItem}>
                        <Text style={styles.label}>Uber Driver</Text>
                        <Switch
                            value={config.apps.uber}
                            onValueChange={v => setConfig(prev => ({
                                ...prev,
                                apps: { uber: v, nineNine: v ? false : prev.apps.nineNine }
                            }))}
                            trackColor={{ false: '#333', true: 'rgba(0, 255, 153, 0.3)' }}
                            thumbColor={config.apps.uber ? '#00FF99' : '#666'}
                        />
                    </View>
                    <View style={styles.toggleItem}>
                        <Text style={styles.label}>99 Pop</Text>
                        <Switch
                            value={config.apps.nineNine}
                            onValueChange={v => setConfig(prev => ({
                                ...prev,
                                apps: { nineNine: v, uber: v ? false : prev.apps.uber }
                            }))}
                            trackColor={{ false: '#333', true: 'rgba(255, 204, 0, 0.3)' }}
                            thumbColor={config.apps.nineNine ? '#FFCC00' : '#666'}
                        />
                    </View>
                </View>

                <TouchableOpacity
                    style={[styles.mainButton, isRunning ? styles.btnStop : styles.btnStart]}
                    onPress={toggleService}
                >
                    <Text style={styles.btnText}>{isRunning ? 'PARAR SISTEMA' : 'INICIAR ROBÔ'}</Text>
                </TouchableOpacity>
            </View>

            {/* 1.5. MODO ASSISTIVO */}
            <View style={styles.card}>
                <View style={styles.filterRow}>
                    <View style={{ flex: 1 }}>
                        <Text style={[styles.cardTitle, { color: '#00D1FF', marginBottom: 4 }]}>MODO ASSISTIVO</Text>
                        <Text style={{ color: '#666', fontSize: 10, marginBottom: 8 }}>Voz, Vibração e Comandos</Text>
                    </View>
                    <Switch
                        value={config.isAssistiveModeEnabled}
                        onValueChange={v => setConfig({ ...config, isAssistiveModeEnabled: v })}
                        trackColor={{ false: '#333', true: 'rgba(0, 209, 255, 0.3)' }}
                        thumbColor={config.isAssistiveModeEnabled ? '#00D1FF' : '#666'}
                    />
                </View>
            </View>

            {/* 2. FILTROS SMART */}
            <View style={styles.card}>
                <Text style={[styles.cardTitle, { color: '#FF00E6' }]}>FILTROS DE DESTINO (SMART)</Text>

                <View style={styles.filterRow}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.label}>Direcionamento Inteligente</Text>
                        <Text style={{ color: '#666', fontSize: 10 }}>Só aceita se for para o Destino.</Text>
                    </View>
                    <Switch
                        value={config.isDirectionalModeEnabled}
                        onValueChange={v => setConfig({ ...config, isDirectionalModeEnabled: v })}
                        trackColor={{ false: '#333', true: 'rgba(255, 0, 230, 0.3)' }}
                        thumbColor={config.isDirectionalModeEnabled ? '#FF00E6' : '#666'}
                    />
                </View>

                <View style={styles.inputRow}>
                    <Text style={styles.label}>Destino Alvo</Text>
                    <TextInput
                        style={[styles.input, { borderColor: config.isDirectionalModeEnabled ? '#FF00E6' : '#333' }]}
                        placeholder="Ex: Centro"
                        placeholderTextColor="#444"
                        value={targetInput}
                        onChangeText={handleTargetChange}
                    />
                </View>

                <View style={styles.inputRow}>
                    <Text style={[styles.label, { color: '#FF4444' }]}>Áreas Banidas</Text>
                    <TextInput
                        style={[styles.input, { borderColor: '#FF4444' }]}
                        placeholder="Ex: Bairro X"
                        placeholderTextColor="#444"
                        value={bannedInput}
                        onChangeText={handleBannedChange}
                        multiline
                    />
                </View>
            </View>

            {/* 3. REGRAS FINANCEIRAS */}
            <View style={styles.card}>
                <Text style={styles.cardTitle}>REGRAS FINANCEIRAS</Text>

                <View style={styles.filterRow}>
                    <Text style={styles.label}>Distância Máx. Busca</Text>
                    <Text style={styles.valueHighlight}>{config.maxPickupDistance.toFixed(1)} km</Text>
                </View>
                <Slider
                    style={{ width: '100%', height: 40 }}
                    minimumValue={0}
                    maximumValue={10}
                    step={0.5}
                    value={config.maxPickupDistance}
                    onValueChange={v => setConfig({ ...config, maxPickupDistance: v })}
                    minimumTrackTintColor="#00FF99"
                    maximumTrackTintColor="#333"
                    thumbTintColor="#00FF99"
                />

                <View style={styles.divider} />

                <View style={styles.inputRow}>
                    <Text style={styles.label}>Mínimo por KM (R$)</Text>
                    <TextInput
                        style={styles.input}
                        keyboardType="numeric"
                        value={pricePerKmInput}
                        onChangeText={handlePriceChange}
                    />
                </View>

                <View style={styles.inputRow}>
                    <Text style={styles.label}>Ganho Mínimo Total (R$)</Text>
                    <TextInput
                        style={styles.input}
                        keyboardType="numeric"
                        value={minTotalInput}
                        onChangeText={handleTotalValueChange}
                    />
                </View>
            </View>

            {/* LOGS */}
            <View style={[styles.card, styles.terminalCard]}>
                <Text style={[styles.cardTitle, { color: '#00FF99' }]}>_TERMINAL_LOGS</Text>
                <View style={styles.terminalWindow}>
                    {logs.length === 0 && <Text style={styles.logText}>_aguardando_eventos...</Text>}
                    {logs.map(log => (
                        <Text key={log.id} style={styles.logText}>
                            <Text style={{ color: '#666' }}>[{log.timestamp}] </Text>
                            {log.message}
                        </Text>
                    ))}
                </View>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    scroll: {
        paddingHorizontal: 16,
        paddingBottom: 40,
        paddingTop: 16
    },
    card: {
        backgroundColor: '#1E1E1E',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#333',
    },
    cardTitle: {
        color: '#888',
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 16,
        textTransform: 'uppercase',
    },
    brainContainer: {
        alignItems: 'center',
        marginBottom: 24,
    },
    brainCircle: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 2,
        borderColor: '#333',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#181818',
    },
    brainPulsing: {
        borderColor: '#00FF99',
        shadowColor: '#00FF99',
        shadowOpacity: 0.4,
        shadowRadius: 20,
    },
    brainText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    togglesRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    toggleItem: {
        flex: 1,
        alignItems: 'center',
        backgroundColor: '#252525',
        padding: 12,
        borderRadius: 12,
        marginHorizontal: 4,
    },
    label: {
        color: '#CCC',
        fontSize: 14,
        marginBottom: 8,
    },
    mainButton: {
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    btnStart: {
        backgroundColor: '#00FF99',
    },
    btnStop: {
        backgroundColor: '#FF4444',
    },
    btnText: {
        color: '#000',
        fontSize: 16,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    filterRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    valueHighlight: {
        color: '#00FF99',
        fontSize: 22,
        fontWeight: 'bold',
    },
    inputRow: {
        marginBottom: 16,
    },
    input: {
        backgroundColor: '#121212',
        color: '#FFF',
        padding: 12,
        borderRadius: 8,
        fontSize: 18,
        borderWidth: 1,
        borderColor: '#333',
    },
    divider: {
        height: 1,
        backgroundColor: '#333',
        marginVertical: 16,
    },
    terminalCard: {
        borderColor: '#00FF99',
        backgroundColor: '#000',
    },
    terminalWindow: {
        minHeight: 100,
    },
    logText: {
        fontFamily: 'monospace',
        color: '#00FF99',
        fontSize: 12,
        marginBottom: 4,
    }
});
