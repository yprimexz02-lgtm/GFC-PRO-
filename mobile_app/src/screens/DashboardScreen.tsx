import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { Wallet, Settings, Play, MapPin, Bell, Activity } from 'lucide-react-native';

const { width } = Dimensions.get('window');

interface DashboardProps {
    onNavigateToSim?: () => void;
    onNavigateToReports?: () => void;
}

export const DashboardScreen = ({ onNavigateToSim, onNavigateToReports }: DashboardProps) => {
    const [isTracking, setIsTracking] = useState(false);
    const [totalDistance, setTotalDistance] = useState(124.5);
    const [lastTrip, setLastTrip] = useState({ price: 15.40, dist: 4.2 });

    const toggleTracking = () => {
        setIsTracking(!isTracking);
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.appTitle}>GFC Pro</Text>
                    <Text style={styles.subTitle}>Olá, Motorista</Text>
                </View>
                <TouchableOpacity style={styles.iconBtn}>
                    <Settings size={24} color="#666" />
                </TouchableOpacity>
            </View>

            {/* Tracking Card */}
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <View style={styles.row}>
                        <MapPin size={18} color="#00D1FF" />
                        <Text style={styles.cardTitle}>Rastreador de Km</Text>
                    </View>
                    <View style={[styles.badge, isTracking ? styles.badgeActive : styles.badgeInactive]}>
                        <Text style={[styles.badgeText, isTracking ? { color: '#00FF99' } : { color: '#666' }]}>
                            {isTracking ? 'EM ANDAMENTO' : 'PAUSADO'}
                        </Text>
                    </View>
                </View>

                <View style={styles.trackingInfo}>
                    <View>
                        <Text style={styles.distanceText}>{totalDistance.toFixed(1)}</Text>
                        <Text style={styles.unitText}>km hoje</Text>
                    </View>
                    <TouchableOpacity
                        style={[styles.playBtn, isTracking ? { backgroundColor: '#FF4444' } : { backgroundColor: '#00D1FF' }]}
                        onPress={toggleTracking}
                    >
                        {isTracking ? <View style={styles.stopIcon} /> : <Play size={20} fill="white" color="white" />}
                    </TouchableOpacity>
                </View>

                {/* Progress Bar Mock */}
                <View style={styles.progressBarBg}>
                    <View style={styles.progressBarFill} />
                </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actions}>
                <Text style={styles.sectionTitle}>AÇÕES RÁPIDAS</Text>

                <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={onNavigateToSim}
                >
                    <View style={styles.row}>
                        <View style={[styles.iconBox, { backgroundColor: 'rgba(99, 102, 241, 0.1)' }]}>
                            <Bell size={20} color="#6366F1" />
                        </View>
                        <View style={{ marginLeft: 12 }}>
                            <Text style={styles.actionTitle}>Simular Oferta</Text>
                            <Text style={styles.actionSub}>Testar overlay visual</Text>
                        </View>
                    </View>
                    <Play size={16} color="#666" />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionBtnSecondary}
                    onPress={onNavigateToReports}
                >
                    <View style={styles.row}>
                        <View style={styles.iconBox}>
                            <Activity size={20} color="#fff" />
                        </View>
                        <Text style={styles.actionTitle}>Relatório Diário</Text>
                    </View>
                </TouchableOpacity>
            </View>

            {/* Last Trip */}
            <View style={styles.infoCard}>
                <View style={[styles.row, { marginBottom: 8 }]}>
                    <Wallet size={16} color="#888" />
                    <Text style={styles.infoTitle}>Última Corrida</Text>
                </View>
                <View style={styles.rowBetween}>
                    <Text style={styles.infoLabel}>Valor Estimado</Text>
                    <Text style={styles.infoValue}>R$ {lastTrip.price.toFixed(2)}</Text>
                </View>
                <View style={styles.rowBetween}>
                    <Text style={styles.infoLabel}>Distância Real</Text>
                    <Text style={styles.infoValue}>{lastTrip.dist.toFixed(1)} km</Text>
                </View>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    scroll: {
        padding: 20
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 30,
        marginTop: 10
    },
    appTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff'
    },
    subTitle: {
        fontSize: 12,
        color: '#666'
    },
    iconBtn: {
        padding: 8,
        backgroundColor: '#1E1E1E',
        borderRadius: 20
    },
    card: {
        backgroundColor: '#1E1E1E',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        elevation: 2
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center'
    },
    rowBetween: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 4
    },
    cardTitle: {
        color: '#fff',
        fontWeight: '600',
        marginLeft: 8,
        fontSize: 14
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
    },
    badgeActive: {
        borderColor: 'rgba(0, 255, 153, 0.3)',
        backgroundColor: 'rgba(0, 255, 153, 0.1)'
    },
    badgeInactive: {
        borderColor: '#333',
        backgroundColor: 'transparent'
    },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold'
    },
    trackingInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        marginBottom: 20
    },
    distanceText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#fff'
    },
    unitText: {
        color: '#666',
        fontSize: 14
    },
    playBtn: {
        width: 50,
        height: 50,
        borderRadius: 25,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#00D1FF',
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5
    },
    stopIcon: {
        width: 16,
        height: 16,
        backgroundColor: 'white',
        borderRadius: 4
    },
    progressBarBg: {
        height: 4,
        backgroundColor: '#333',
        borderRadius: 2,
        overflow: 'hidden'
    },
    progressBarFill: {
        height: '100%',
        width: '75%',
        backgroundColor: '#00D1FF'
    },
    actions: {
        marginBottom: 20
    },
    sectionTitle: {
        color: '#666',
        fontSize: 10,
        fontWeight: 'bold',
        marginBottom: 10,
        letterSpacing: 1
    },
    actionBtn: {
        backgroundColor: '#1E1E1E', // Using solid color instead of gradient for simplicity in standard RN
        padding: 16,
        borderRadius: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: 'rgba(99, 102, 241, 0.3)'
    },
    actionBtnSecondary: {
        backgroundColor: '#1E1E1E',
        padding: 16,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#333'
    },
    iconBox: {
        width: 36,
        height: 36,
        borderRadius: 8,
        backgroundColor: '#333',
        alignItems: 'center',
        justifyContent: 'center'
    },
    actionTitle: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14
    },
    actionSub: {
        color: '#888',
        fontSize: 12
    },
    infoCard: {
        backgroundColor: 'rgba(30, 30, 30, 0.5)',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#333'
    },
    infoTitle: {
        color: '#888',
        fontSize: 10,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        marginLeft: 8
    },
    infoLabel: {
        color: '#888',
        fontSize: 12
    },
    infoValue: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12
    }
});
