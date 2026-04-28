import React, { useState } from 'react';
import { SafeAreaView, StatusBar, StyleSheet, View, TouchableOpacity, Text } from 'react-native';
import { Home, Play, Calculator, User } from 'lucide-react-native'; // Using standard names for better typing if needed, Lucide React Native exports might vary

// Screens
import { AutoPilotScreen } from './src/screens/AutoPilotScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { CalculatorScreen } from './src/screens/CalculatorScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { ReportsScreen } from './src/screens/ReportsScreen';

type Screen = 'HOME' | 'AUTOPILOT' | 'CALCULATOR' | 'PROFILE' | 'REPORTS';


// Error Boundary Component
class ErrorBoundary extends React.Component<any, any> {
    state = { hasError: false, error: null };
    static getDerivedStateFromError(error) { return { hasError: true, error }; }
    componentDidCatch(error, errorInfo) { console.error(error, errorInfo); }
    render() {
        if (this.state.hasError) {
            return (
                <View style={{ flex: 1, backgroundColor: 'red', padding: 20, justifyContent: 'center' }}>
                    <Text style={{ color: 'white', fontSize: 20, fontWeight: 'bold' }}>CRASH DETECTADO!</Text>
                    <Text style={{ color: 'white', marginTop: 10 }}>{this.state.error?.toString()}</Text>
                </View>
            );
        }
        return (this as any).props.children;
    }
}

export default function App() {
    const [currentScreen, setCurrentScreen] = useState<Screen>('AUTOPILOT'); // Start on AutoPilot as per user previous workflow

    const renderScreen = () => {
        try {
            switch (currentScreen) {
                case 'HOME': return <DashboardScreen
                    onNavigateToSim={() => setCurrentScreen('CALCULATOR')}
                    onNavigateToReports={() => setCurrentScreen('REPORTS')}
                />;
                case 'AUTOPILOT': return <AutoPilotScreen />;
                case 'CALCULATOR': return <CalculatorScreen />;
                case 'PROFILE': return <ProfileScreen />;
                case 'REPORTS': return <ReportsScreen navigation={{ goBack: () => setCurrentScreen('HOME') }} />;
                default: return <AutoPilotScreen />;
            }
        } catch (e) {
            return <Text style={{ color: 'red' }}>Erro ao renderizar tela: {e}</Text>
        }
    };

    return (
        <ErrorBoundary>
            <SafeAreaView style={styles.container}>
                <StatusBar barStyle="light-content" backgroundColor="#121212" />

                <View style={styles.content}>
                    {renderScreen()}
                </View>

                {/* Bottom Tab Bar */}
                <View style={styles.tabBar}>
                    <TouchableOpacity
                        style={styles.tabItem}
                        onPress={() => setCurrentScreen('HOME')}
                    >
                        <Home size={24} color={currentScreen === 'HOME' ? '#00D1FF' : '#666'} />
                        <Text style={[styles.tabLabel, currentScreen === 'HOME' && styles.tabLabelActive]}>Início</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.tabItem}
                        onPress={() => setCurrentScreen('AUTOPILOT')}
                    >
                        <Play size={24} fill={currentScreen === 'AUTOPILOT' ? '#00FF99' : 'none'} color={currentScreen === 'AUTOPILOT' ? '#00FF99' : '#666'} />
                        <Text style={[styles.tabLabel, currentScreen === 'AUTOPILOT' && { color: '#00FF99' }]}>Robô</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.tabItem}
                        onPress={() => setCurrentScreen('CALCULATOR')}
                    >
                        <Calculator size={24} color={currentScreen === 'CALCULATOR' ? '#FF00E6' : '#666'} />
                        <Text style={[styles.tabLabel, currentScreen === 'CALCULATOR' && { color: '#FF00E6' }]}>Calc</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.tabItem}
                        onPress={() => setCurrentScreen('PROFILE')}
                    >
                        <User size={24} color={currentScreen === 'PROFILE' ? '#fff' : '#666'} />
                        <Text style={[styles.tabLabel, currentScreen === 'PROFILE' && { color: '#fff' }]}>Perfil</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </ErrorBoundary>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
    },
    content: {
        flex: 1,
    },
    tabBar: {
        flexDirection: 'row',
        backgroundColor: '#1E1E1E',
        borderTopWidth: 1,
        borderTopColor: '#333',
        paddingVertical: 10,
        paddingBottom: 20, // Space for Safe Area bottom
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4
    },
    tabLabel: {
        fontSize: 10,
        color: '#666',
        fontWeight: '600'
    },
    tabLabelActive: {
        color: '#00D1FF'
    }
});
