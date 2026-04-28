import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity } from 'react-native';
import Svg, { Path, Line, Circle, Defs, LinearGradient, Stop, Polygon, Polyline } from 'react-native-svg';
import { ArrowLeft, Calendar, Filter } from 'lucide-react-native';

const { width } = Dimensions.get('window');

// --- Mock Data Types ---
type TimeRange = '1D' | '1S' | '1M';

interface ChartPoint {
    label: string;
    value: number;
}

// --- Logic Adapted from FinancialUltimateScreen.tsx ---
// Simulating data since we don't have the full backend connected in this standalone screen yet
const generateData = (range: TimeRange): ChartPoint[] => {
    // This mocks the 'processChartData' from the web component
    const data: ChartPoint[] = [];
    let baseValue = 150; // Starting daily accumulation

    if (range === '1D') {
        // Hourly for today
        for (let i = 0; i <= 24; i += 4) {
            baseValue += Math.random() * 40;
            data.push({ label: `${i}h`, value: baseValue });
        }
    } else if (range === '1S') {
        // Daily for week
        const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'];
        days.forEach(d => {
            baseValue += Math.random() * 150;
            data.push({ label: d, value: baseValue });
        });
    } else {
        // Monthly
        const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'];
        months.forEach(m => {
            baseValue += Math.random() * 1000;
            data.push({ label: m, value: baseValue });
        });
    }
    return data;
};

export const ReportsScreen = ({ navigation }: { navigation: any }) => {
    const [range, setRange] = useState<TimeRange>('1S');
    const data = useMemo(() => generateData(range), [range]);

    // Graph Dimensions
    const graphHeight = 220;
    const graphWidth = width - 40; // Padding 20 * 2
    const padding = 10;

    // Scaling
    const values = data.map(d => d.value);
    const min = Math.min(...values) * 0.9;
    const max = Math.max(...values) * 1.1;

    const getX = (index: number) => (index / (data.length - 1)) * (graphWidth - padding * 2) + padding;
    const getY = (value: number) => graphHeight - padding - ((value - min) / (max - min)) * (graphHeight - padding * 2);

    // SVG Paths
    const points = data.map((d, i) => `${getX(i)},${getY(d.value)}`).join(' ');
    // Area closes at bottom
    const areaPath = `${points} ${graphWidth - padding},${graphHeight} ${padding},${graphHeight}`;

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <ArrowLeft size={24} color="#FFF" />
                </TouchableOpacity>
                <Text style={styles.title}>Relatório Financeiro</Text>
                <TouchableOpacity style={styles.iconBtn}>
                    <Calendar size={20} color="#666" />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scroll}>

                {/* Chart Card */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <View>
                            <Text style={styles.cardLabel}>Lucro Líquido</Text>
                            <Text style={styles.cardValue}>
                                R$ {data[data.length - 1].value.toFixed(2)}
                            </Text>
                        </View>
                        <View style={styles.rangeSelector}>
                            {(['1D', '1S', '1M'] as TimeRange[]).map((r) => (
                                <TouchableOpacity
                                    key={r}
                                    onPress={() => setRange(r)}
                                    style={[styles.rangeBtn, range === r && styles.rangeBtnActive]}
                                >
                                    <Text style={[styles.rangeText, range === r && styles.rangeTextActive]}>{r}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* Chart Implementation */}
                    <View style={{ height: graphHeight, marginTop: 20 }}>
                        <Svg width={graphWidth} height={graphHeight}>
                            <Defs>
                                <LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                                    <Stop offset="0" stopColor="#6366F1" stopOpacity="0.5" />
                                    <Stop offset="1" stopColor="#6366F1" stopOpacity="0" />
                                </LinearGradient>
                            </Defs>

                            {/* Grid Lines */}
                            <Line x1="0" y1={padding} x2={graphWidth} y2={padding} stroke="#333" strokeDasharray="4 4" />
                            <Line x1="0" y1={graphHeight / 2} x2={graphWidth} y2={graphHeight / 2} stroke="#333" strokeDasharray="4 4" />
                            <Line x1="0" y1={graphHeight - padding} x2={graphWidth} y2={graphHeight - padding} stroke="#333" strokeDasharray="4 4" />

                            {/* Area */}
                            <Polygon
                                points={areaPath}
                                fill="url(#grad)"
                            />

                            {/* Line */}
                            <Polyline
                                points={points}
                                fill="none"
                                stroke="#6366F1"
                                strokeWidth="3"
                            />

                            {/* Dots */}
                            {data.map((d, i) => (
                                <Circle
                                    key={i}
                                    cx={getX(i)}
                                    cy={getY(d.value)}
                                    r="4"
                                    fill="#FFF"
                                    stroke="#6366F1"
                                    strokeWidth="2"
                                />
                            ))}
                        </Svg>

                        {/* X Axis Labels */}
                        <View style={styles.xAxis}>
                            {data.map((d, i) => (
                                <Text key={i} style={styles.axisLabel}>{d.label}</Text>
                            ))}
                        </View>
                    </View>
                </View>

                {/* Radar Details (Val/Km) */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>RADAR DE RENTABILIDADE</Text>
                    <View style={styles.statRow}>
                        <Text style={styles.statLabel}>Média R$/Km</Text>
                        <Text style={[styles.statValue, { color: '#00FF99' }]}>R$ 2.45</Text>
                    </View>
                    <View style={styles.statRow}>
                        <Text style={styles.statLabel}>Média R$/Hora</Text>
                        <Text style={styles.statValue}>R$ 32.50</Text>
                    </View>
                    <View style={styles.statRow}>
                        <Text style={styles.statLabel}>Eficiência na Rota</Text>
                        <Text style={[styles.statValue, { color: '#FFCC00' }]}>92%</Text>
                    </View>
                </View>

            </ScrollView>
        </View>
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
        paddingHorizontal: 20,
        paddingTop: 40,
        paddingBottom: 20,
        backgroundColor: '#1E1E1E'
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#FFF'
    },
    backBtn: {
        padding: 8
    },
    iconBtn: {
        padding: 8,
        backgroundColor: '#333',
        borderRadius: 12
    },
    card: {
        backgroundColor: '#1E1E1E',
        borderRadius: 20,
        padding: 20,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#333'
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start'
    },
    cardLabel: {
        color: '#888',
        fontSize: 12,
        fontWeight: '600',
        textTransform: 'uppercase'
    },
    cardValue: {
        color: '#FFF',
        fontSize: 28,
        fontWeight: 'bold',
        marginTop: 4
    },
    rangeSelector: {
        flexDirection: 'row',
        backgroundColor: '#121212',
        borderRadius: 10,
        padding: 4
    },
    rangeBtn: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8
    },
    rangeBtnActive: {
        backgroundColor: '#333'
    },
    rangeText: {
        color: '#666',
        fontSize: 12,
        fontWeight: 'bold'
    },
    rangeTextActive: {
        color: '#FFF'
    },
    xAxis: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
        paddingHorizontal: 10
    },
    axisLabel: {
        color: '#444',
        fontSize: 10
    },
    sectionTitle: {
        color: '#666',
        fontSize: 10,
        fontWeight: 'bold',
        marginBottom: 16,
        letterSpacing: 1
    },
    statRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#252525',
        paddingBottom: 8
    },
    statLabel: {
        color: '#CCC',
        fontSize: 14
    },
    statValue: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16
    }
});
