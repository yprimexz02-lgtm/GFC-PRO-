import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { Activity, Play, Square, ExternalLink, RefreshCw } from 'lucide-react-native';

const { width } = Dimensions.get('window');

interface LogEntry {
    id: string;
    message: string;
    type: 'success' | 'info' | 'error';
    timestamp: string;
}

export const CalculatorScreen = () => {
    const [isActive, setIsActive] = useState(false);
    const [logs, setLogs] = useState<LogEntry[]>([]);

    const addLog = (msg: string, type: 'success' | 'info' | 'error') => {
        setLogs(prev => [{
            id: Math.random().toString(),
            message: msg,
            type: type,
            timestamp: new Date().toLocaleTimeString(),
        }, ...prev].slice(0, 8));
    };

    const toggle = () => {
        if (!isActive) {
            setIsActive(true);
            addLog('🔗 Conectando ao Uber Driver...', 'info');
            setTimeout(() => addLog('🔗 Conectando ao 99 Motorista...', 'info'), 500);
            setTimeout(() => addLog('✅ Monitoramento Ativo', 'success'), 1000);
        } else {
            setIsActive(false);
            addLog('Calculadora Pausada ⏸️', 'info');
        }
    };

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isActive) {
            interval = setInterval(() => {
                if (Math.random() > 0.7) {
                    addLog('🔎 Escaneando tela...', 'info');
                }
            }, 3000);
        }
        return () => clearInterval(interval);
    }, [isActive]);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>PROFIT CALCULATOR</Text>
                <View style={[styles.indicator, isActive ? styles.indicatorActive : styles.indicatorInactive]} />
            </View>

            <ScrollView contentContainerStyle={styles.scroll}>
                {/* Status Card */}
                <View style={styles.card}>
                    <Text style={styles.cardLabel}>STATUS DO SERVIÇO</Text>

                    <View style={styles.brainWrapper}>
                        {isActive && <View style={styles.pulseRing} />}
                        <View style={[styles.brainCircle, isActive && { borderColor: '#00D1FF' }]}>
                            <Activity size={32} color={isActive ? '#00D1FF' : '#444'} />
                            <Text style={[styles.statusText, isActive ? { color: '#00D1FF' } : { color: '#666' }]}>
                                {isActive ? 'ONLINE' : 'OFFLINE'}
                            </Text>
                        </View>
                    </View>

                    <Text style={styles.description}>
                        A calculadora irá detectar automaticamente ofertas dos aplicativos abaixo e exibir o lucro real na tela.
                    </Text>

                    <TouchableOpacity
                        style={[styles.mainBtn, isActive ? styles.mainBtnStop : styles.mainBtnStart]}
                        onPress={toggle}
                    >
                        {isActive ? <Square size={16} color="#000" fill="#000" /> : <Play size={16} color="#000" fill="#000" />}
                        <Text style={styles.btnText}>
                            {isActive ? 'PARAR SERVIÇO' : 'INICIAR MONITORAMENTO'}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Integrations Grid */}
                <View style={styles.grid}>
                    <View style={[styles.appItem, isActive && { borderColor: 'rgba(0, 209, 255, 0.3)', backgroundColor: '#1E1E1E' }]}>
                        <View style={[styles.appIcon, { backgroundColor: '#000' }]}>
                            <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 10 }}>UBER</Text>
                        </View>
                        <View>
                            <Text style={styles.appName}>Uber Driver</Text>
                            <Text style={[styles.appStatus, isActive ? { color: '#00FF99' } : { color: '#666' }]}>
                                {isActive ? 'Conectado' : 'Aguardando'}
                            </Text>
                        </View>
                    </View>

                    <View style={[styles.appItem, isActive && { borderColor: 'rgba(255, 204, 0, 0.3)', backgroundColor: '#1E1E1E' }]}>
                        <View style={[styles.appIcon, { backgroundColor: '#FFCC00' }]}>
                            <Text style={{ color: '#000', fontWeight: 'bold', fontSize: 10 }}>99</Text>
                        </View>
                        <View>
                            <Text style={styles.appName}>99 Motorista</Text>
                            <Text style={[styles.appStatus, isActive ? { color: '#00FF99' } : { color: '#666' }]}>
                                {isActive ? 'Conectado' : 'Aguardando'}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Terminal Logs */}
                <View style={styles.terminal}>
                    <View style={styles.terminalHeader}>
                        <RefreshCw size={12} color="#00D1FF" />
                        <Text style={styles.terminalTitle}>SYSTEM_LOGS</Text>
                    </View>
                    <View style={styles.logsBody}>
                        {logs.length === 0 && <Text style={{ color: '#444', fontSize: 10 }}>_waiting_for_connection...</Text>}
                        {logs.map(log => (
                            <View key={log.id} style={styles.logRow}>
                                <Text style={styles.logTime}>[{log.timestamp}]</Text>
                                <Text style={[
                                    styles.logMsg,
                                    log.type === 'success' && { color: '#00FF99' },
                                    log.type === 'error' && { color: '#FF4444' },
                                    log.type === 'info' && { color: '#00D1FF' }
                                ]}>
                                    {log.message}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0F172A', // Slate 950ish
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingTop: 30
    },
    headerTitle: {
        color: '#00D1FF',
        fontSize: 16,
        fontWeight: 'bold',
        letterSpacing: 2
    },
    indicator: {
        width: 10,
        height: 10,
        borderRadius: 5,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.5)'
    },
    indicatorActive: {
        backgroundColor: '#00D1FF',
        shadowColor: '#00D1FF',
        shadowRadius: 10
    },
    indicatorInactive: {
        backgroundColor: '#F43F5E' // Rose 500
    },
    scroll: {
        padding: 20
    },
    card: {
        backgroundColor: '#0F172A',
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        borderColor: '#1E293B',
        marginBottom: 20,
        alignItems: 'center'
    },
    cardLabel: {
        color: '#64748B',
        fontSize: 10,
        fontWeight: 'bold',
        letterSpacing: 1,
        marginBottom: 20,
        alignSelf: 'flex-start'
    },
    brainWrapper: {
        width: 130,
        height: 130,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
        position: 'relative'
    },
    pulseRing: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 65,
        borderWidth: 1,
        borderColor: 'rgba(0, 209, 255, 0.3)',
    },
    brainCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#0F172A',
        borderWidth: 4,
        borderColor: '#1E293B',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1
    },
    statusText: {
        marginTop: 8,
        fontSize: 14,
        fontWeight: 'bold'
    },
    description: {
        color: '#64748B',
        fontSize: 12,
        textAlign: 'center',
        marginBottom: 24,
        paddingHorizontal: 10
    },
    mainBtn: {
        width: '100%',
        paddingVertical: 16,
        borderRadius: 12,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8
    },
    mainBtnStart: {
        backgroundColor: '#334155',
    },
    mainBtnStop: {
        backgroundColor: '#00D1FF',
        shadowColor: '#00D1FF',
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 10
    },
    btnText: {
        color: '#000', // Simulator uses dark text on button? Yes slate-950 on active
        fontWeight: 'bold',
        fontSize: 14,
        letterSpacing: 1
    },
    grid: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 20
    },
    appItem: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.5)',
        borderWidth: 1,
        borderColor: '#1E293B',
        padding: 12,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12
    },
    appIcon: {
        width: 32,
        height: 32,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center'
    },
    appName: {
        color: '#CBD5E1',
        fontSize: 12,
        fontWeight: 'bold'
    },
    appStatus: {
        fontSize: 10
    },
    terminal: {
        backgroundColor: '#000',
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: 'rgba(0, 209, 255, 0.2)'
    },
    terminalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#1E293B',
        paddingBottom: 8
    },
    terminalTitle: {
        color: '#00D1FF',
        fontSize: 10,
        fontWeight: 'bold',
        letterSpacing: 2
    },
    logsBody: {
        minHeight: 100
    },
    logRow: {
        flexDirection: 'row',
        gap: 6,
        marginBottom: 4
    },
    logTime: {
        color: '#475569',
        fontSize: 10,
        fontFamily: 'monospace'
    },
    logMsg: {
        fontSize: 10,
        fontFamily: 'monospace',
        flex: 1
    }
});
