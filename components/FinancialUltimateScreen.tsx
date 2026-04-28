import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ArrowUpRight, ArrowDownRight, Calendar, Filter, TrendingUp, Car, Fuel, Coffee, Plus, Minus, Target, FileText, X, DollarSign, Tag, Save, CheckCircle2, SlidersHorizontal, ChevronRight } from 'lucide-react';
import { formatCurrency } from '../utils/calculations';
import { motion, AnimatePresence } from 'framer-motion';
import { useUser } from '@clerk/clerk-react';
import { api } from '../services/api';

// --- Types ---
type TimeRange = '1D' | '1S' | '1M' | '1A';
type TransactionType = 'income' | 'expense';
type FilterType = 'all' | 'income' | 'expense';

interface Transaction {
    id: string;
    type: TransactionType;
    category: string;
    description: string;
    amount: number;
    date: Date;
}

// --- Icons Helper ---
const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
        case 'uber':
        case '99':
        case 'particular':
        case 'corrida':
            return <Car size={18} className="text-white" />;
        case 'combustível':
        case 'gasolina':
        case 'etanol':
            return <Fuel size={18} className="text-white" />;
        case 'alimentação':
        case 'lanche':
        case 'almoço':
            return <Coffee size={18} className="text-white" />;
        default:
            return <Tag size={18} className="text-white" />;
    }
};

const getCategoryColor = (category: string, type: TransactionType) => {
    if (type === 'income') {
        if (category.toLowerCase().includes('uber')) return 'bg-slate-800 border-slate-700 text-purple-400';
        if (category.toLowerCase().includes('99')) return 'bg-slate-800 border-slate-700 text-amber-400';
        return 'bg-slate-800 border-slate-700 text-emerald-400';
    } else {
        if (category.toLowerCase().includes('combustível')) return 'bg-slate-800 border-slate-700 text-rose-400';
        if (category.toLowerCase().includes('alimentação')) return 'bg-slate-800 border-slate-700 text-rose-300';
        return 'bg-slate-800 border-slate-700 text-slate-300';
    }
};

// --- Real Data Generator ---
const processChartData = (transactions: Transaction[], range: TimeRange) => {
    const now = new Date();
    const data: { label: string; value: number }[] = [];

    if (range === '1D') {
        // Last 24 hours (Hourly)
        for (let i = 0; i < 24; i++) {
            const hour = i;
            // Filter transactions for this specific hour of today
            const val = transactions
                .filter(t => {
                    const d = new Date(t.date);
                    return d.getDate() === now.getDate() &&
                        d.getMonth() === now.getMonth() &&
                        d.getFullYear() === now.getFullYear() &&
                        d.getHours() === hour;
                })
                .reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);

            data.push({ label: `${hour}h`, value: val });
        }
    }
    else if (range === '1S') {
        // Last 7 days
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(d.getDate() - i);
            const dayStr = d.toLocaleDateString('pt-BR', { weekday: 'short' });

            const val = transactions
                .filter(t => new Date(t.date).toDateString() === d.toDateString())
                .reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);

            data.push({ label: dayStr.slice(0, 3), value: val });
        }
    }
    else if (range === '1M') {
        // Days of current month
        const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        for (let i = 1; i <= daysInMonth; i++) {
            const val = transactions
                .filter(t => {
                    const d = new Date(t.date);
                    return d.getDate() === i && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                })
                .reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);

            data.push({ label: `${i}`, value: val });
        }
    }
    else if (range === '1A') {
        // Months of Year
        const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        months.forEach((m, idx) => {
            const val = transactions
                .filter(t => new Date(t.date).getMonth() === idx && new Date(t.date).getFullYear() === now.getFullYear())
                .reduce((acc, t) => acc + (t.type === 'income' ? t.amount : -t.amount), 0);

            data.push({ label: m, value: val });
        });
    }

    // Accumulate values if needed, or show individual?
    // Financial charts usually show Trend line. Let's make it accumulated for specific visual,
    // OR just raw profit per period. The mock was "value around 1000", suggesting a saldo.
    // Let's do ACCUMULATED BALANCE approach starting from 0 (or actual balance??).
    // Actually, "Evolution" usually means "Balance over time".
    // Let's simple accumulate the periods for a nice line.

    let acc = 0;
    return data.map(d => {
        acc += d.value;
        return { ...d, value: acc };
    });
};


// --- Custom Interactive Area Chart Component ---
const InteractiveAreaChart = ({ data, range }: { data: any[], range: TimeRange }) => {
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const width = 100;
    const height = 50;
    const padding = 2;

    const values = data.map(d => d.value);
    const min = Math.min(...values) * 0.9;
    const max = Math.max(...values) * 1.1;

    const getX = (index: number) => (index / (data.length - 1)) * (width - padding * 2) + padding;
    const getY = (value: number) => height - padding - ((value - min) / (max - min)) * (height - padding * 2);

    const points = data.map((d, i) => `${getX(i)},${getY(d.value)}`).join(' ');
    const areaPath = `${points} ${width - padding},${height} ${padding},${height}`;

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
        const x = clientX - rect.left;
        const relativeX = x / rect.width;

        let index = Math.round(relativeX * (data.length - 1));
        index = Math.max(0, Math.min(index, data.length - 1));
        setActiveIndex(index);
    };

    const handleLeave = () => setActiveIndex(null);
    const activePoint = activeIndex !== null ? data[activeIndex] : null;

    return (
        <div
            ref={containerRef}
            className="w-full h-64 relative touch-none select-none"
            onMouseMove={handleMouseMove}
            onTouchMove={handleMouseMove}
            onMouseLeave={handleLeave}
            onTouchEnd={handleLeave}
        >
            {activePoint && (
                <div
                    className="absolute top-0 bg-slate-800 border border-slate-700 shadow-xl rounded-lg p-2 z-10 pointer-events-none transition-all duration-75 flex flex-col items-center min-w-[100px]"
                    style={{
                        left: `${(activeIndex! / (data.length - 1)) * 100}%`,
                        transform: 'translateX(-50%) translateY(-110%)'
                    }}
                >
                    <span className="text-xs text-slate-400 font-medium mb-1">{activePoint.label}</span>
                    <span className="text-sm font-bold text-white">{formatCurrency(activePoint.value)}</span>
                    <div className="w-2 h-2 bg-slate-800 border-r border-b border-slate-700 absolute -bottom-1 rotate-45"></div>
                </div>
            )}

            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
                <defs>
                    <linearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#818cf8" stopOpacity="0.5" />
                        <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <line x1="0" y1={height - padding} x2={width} y2={height - padding} stroke="#334155" strokeWidth="0.5" strokeDasharray="2 2" />
                <line x1="0" y1={padding} x2={width} y2={padding} stroke="#334155" strokeWidth="0.5" strokeDasharray="2 2" />
                <motion.polygon
                    key={`area-${range}`} // Force re-render animation on range change
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.8 }}
                    points={areaPath}
                    fill="url(#gradient)"
                />
                <motion.polyline
                    key={`line-${range}`} // Force re-render animation on range change
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 1.2, ease: "easeOut" }}
                    points={points}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                {activeIndex !== null && (
                    <g>
                        <line x1={getX(activeIndex)} y1={padding} x2={getX(activeIndex)} y2={height - padding} stroke="#cbd5e1" strokeWidth="0.5" strokeDasharray="2" />
                        <circle cx={getX(activeIndex)} cy={getY(data[activeIndex].value)} r="2" fill="white" stroke="#6366f1" strokeWidth="1" />
                    </g>
                )}
            </svg>
        </div>
    );
};

// --- Donut Chart ---
const DonutChart = ({ transactions }: { transactions: Transaction[] }) => {
    // 1. Calculate Totals
    const incomeTxs = transactions.filter(t => t.type === 'income');
    const totalIncome = incomeTxs.reduce((acc, t) => acc + t.amount, 0);

    const uberSum = incomeTxs.filter(t => t.category.toLowerCase().includes('uber')).reduce((acc, t) => acc + t.amount, 0);
    const popSum = incomeTxs.filter(t => t.category.toLowerCase().includes('99')).reduce((acc, t) => acc + t.amount, 0);
    const privateSum = incomeTxs.filter(t => t.category.toLowerCase().includes('particular') || t.category.toLowerCase().includes('indriver')).reduce((acc, t) => acc + t.amount, 0);

    // 2. Calculate Percentages
    const uberVal = totalIncome > 0 ? (uberSum / totalIncome) * 100 : 0;
    const popVal = totalIncome > 0 ? (popSum / totalIncome) * 100 : 0;
    const privateVal = totalIncome > 0 ? (privateSum / totalIncome) * 100 : 0;
    // Remainder could be "Outros", but let's stick to these 3 for the visual, optionally normalized or just raw.
    // If we only have these 3 categories, it sums to <= 100%.

    const r = 40;
    const circ = 2 * Math.PI * r;

    return (
        <div className="flex items-center gap-6">
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="relative w-32 h-32 flex items-center justify-center"
            >
                <svg className="w-full h-full -rotate-90 transform">
                    {/* Background Circle */}
                    <circle cx="50%" cy="50%" r={r} fill="transparent" stroke="#1e293b" strokeWidth="12" />

                    {/* Uber Segment */}
                    <motion.circle
                        initial={{ strokeDashoffset: circ }}
                        animate={{ strokeDashoffset: circ - ((uberVal / 100) * circ) }}
                        transition={{ duration: 1, delay: 0.2, ease: "circOut" }}
                        cx="50%" cy="50%" r={r} fill="transparent" stroke="#8b5cf6" strokeWidth="12"
                        strokeDasharray={circ} strokeLinecap="round"
                    />

                    {/* 99 Segment */}
                    <motion.circle
                        initial={{ strokeDashoffset: circ }}
                        animate={{ strokeDashoffset: circ - ((popVal / 100) * circ) - ((uberVal / 100) * circ) }}
                        transition={{ duration: 1, delay: 0.4, ease: "circOut" }}
                        cx="50%" cy="50%" r={r} fill="transparent" stroke="#f59e0b" strokeWidth="12"
                        strokeDasharray={`${(popVal / 100) * circ} ${circ}`}
                        strokeLinecap="round" style={{ transformOrigin: 'center', transform: `rotate(${(uberVal / 100) * 360}deg)` }}
                    />

                    {/* Particular Segment */}
                    <motion.circle
                        initial={{ strokeDashoffset: circ }}
                        animate={{ strokeDashoffset: circ - ((privateVal / 100) * circ) - (((uberVal + popVal) / 100) * circ) }}
                        transition={{ duration: 1, delay: 0.6, ease: "circOut" }}
                        cx="50%" cy="50%" r={r} fill="transparent" stroke="#10b981" strokeWidth="12"
                        strokeDasharray={`${(privateVal / 100) * circ} ${circ}`}
                        style={{ transformOrigin: 'center', transform: `rotate(${((uberVal + popVal) / 100) * 360}deg)` }} strokeLinecap="round"
                    />
                </svg>
                <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.8 }} className="absolute flex flex-col items-center">
                    <span className="text-xs text-slate-400 font-medium">Total</span>
                    <span className="text-sm font-bold text-white">100%</span>
                </motion.div>
            </motion.div>
            <div className="space-y-3">
                <div className="flex items-center gap-3"><div className="w-3 h-3 rounded-full bg-purple-500"></div><div><p className="text-xs text-slate-400">Uber Pro</p><p className="text-sm font-bold text-white">{Math.round(uberVal)}%</p></div></div>
                <div className="flex items-center gap-3"><div className="w-3 h-3 rounded-full bg-amber-500"></div><div><p className="text-xs text-slate-400">99 Pop</p><p className="text-sm font-bold text-white">{Math.round(popVal)}%</p></div></div>
                <div className="flex items-center gap-3"><div className="w-3 h-3 rounded-full bg-emerald-500"></div><div><p className="text-xs text-slate-400">Particular</p><p className="text-sm font-bold text-white">{Math.round(privateVal)}%</p></div></div>
            </div>
        </div>
    );
};

// --- Modals ---

interface TransactionModalProps {
    isOpen: boolean;
    type: TransactionType;
    onClose: () => void;
    onSave: (transaction: Omit<Transaction, 'id' | 'date'>) => void;
}

const TransactionModal: React.FC<TransactionModalProps> = ({ isOpen, type, onClose, onSave }) => {
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState(type === 'income' ? 'Uber' : 'Combustível');

    useEffect(() => {
        if (isOpen) {
            setAmount('');
            setDescription('');
            setCategory(type === 'income' ? 'Uber' : 'Combustível');
        }
    }, [isOpen, type]);

    const handleSave = () => {
        if (!amount) return;
        onSave({
            type,
            category,
            description: description || (type === 'income' ? 'Corrida Manual' : 'Despesa'),
            amount: parseFloat(amount.replace(',', '.')),
        });
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 z-40 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="absolute bottom-0 left-0 right-0 bg-slate-900 rounded-t-3xl z-50 p-6 border-t border-white/10 shadow-2xl"
                    >
                        <div className="w-12 h-1 bg-slate-700 rounded-full mx-auto mb-6" />

                        <div className="flex items-center gap-3 mb-6">
                            <div className={`p-3 rounded-xl ${type === 'income' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                                {type === 'income' ? <Plus size={24} /> : <Minus size={24} />}
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white">{type === 'income' ? 'Nova Receita' : 'Nova Despesa'}</h2>
                                <p className="text-sm text-slate-400">Adicione manualmente ao relatório</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Valor (R$)</label>
                                <div className="relative mt-1">
                                    <DollarSign size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="number"
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        placeholder="0,00"
                                        className="w-full bg-slate-800 border border-slate-700 rounded-xl py-4 pl-12 pr-4 text-white text-lg font-bold focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                                        autoFocus
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Categoria</label>
                                    <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl py-4 px-4 text-white text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                                    >
                                        {type === 'income' ? (
                                            <>
                                                <option value="Uber">Uber</option>
                                                <option value="99">99Pop</option>
                                                <option value="Particular">Particular</option>
                                                <option value="Indriver">Indriver</option>
                                            </>
                                        ) : (
                                            <>
                                                <option value="Combustível">Combustível</option>
                                                <option value="Alimentação">Alimentação</option>
                                                <option value="Manutenção">Manutenção</option>
                                                <option value="Outros">Outros</option>
                                            </>
                                        )}
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Descrição</label>
                                    <input
                                        type="text"
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        placeholder={type === 'income' ? 'Ex: Corrida Extra' : 'Ex: Almoço'}
                                        className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl py-4 px-4 text-white text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                </div>
                            </div>

                            <button
                                onClick={handleSave}
                                className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 mt-4 transition-all active:scale-[0.98] ${type === 'income' ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/20' : 'bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/20'}`}
                            >
                                <Save size={20} />
                                Salvar Lançamento
                            </button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

const CalendarModal = ({ isOpen, onClose, currentRange, onSelect }: { isOpen: boolean, onClose: () => void, currentRange: TimeRange, onSelect: (r: TimeRange) => void }) => {
    const ranges: { label: string; value: TimeRange }[] = [
        { label: 'Hoje (24h)', value: '1D' },
        { label: 'Esta Semana', value: '1S' },
        { label: 'Este Mês', value: '1M' },
        { label: 'Este Ano', value: '1A' },
    ];

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 z-40 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="absolute bottom-0 left-0 right-0 bg-slate-900 rounded-t-3xl z-50 p-6 border-t border-white/10 shadow-2xl"
                    >
                        <div className="w-12 h-1 bg-slate-700 rounded-full mx-auto mb-6" />
                        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><Calendar size={20} /> Selecionar Período</h2>
                        <div className="space-y-2">
                            {ranges.map((r) => (
                                <button
                                    key={r.value}
                                    onClick={() => { onSelect(r.value); onClose(); }}
                                    className={`w-full p-4 rounded-xl flex items-center justify-between transition-all active:scale-[0.98] ${currentRange === r.value ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                                >
                                    <span className="font-medium">{r.label}</span>
                                    {currentRange === r.value && <CheckCircle2 size={20} className="text-white" />}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    )
}

const FilterModal = ({ isOpen, onClose, currentFilter, onSelect }: { isOpen: boolean, onClose: () => void, currentFilter: FilterType, onSelect: (f: FilterType) => void }) => {
    const filters: { label: string; value: FilterType }[] = [
        { label: 'Todas as Transações', value: 'all' },
        { label: 'Apenas Receitas', value: 'income' },
        { label: 'Apenas Despesas', value: 'expense' },
    ];

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 z-40 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="absolute bottom-0 left-0 right-0 bg-slate-900 rounded-t-3xl z-50 p-6 border-t border-white/10 shadow-2xl"
                    >
                        <div className="w-12 h-1 bg-slate-700 rounded-full mx-auto mb-6" />
                        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><Filter size={20} /> Filtrar Histórico</h2>
                        <div className="space-y-2">
                            {filters.map((f) => (
                                <button
                                    key={f.value}
                                    onClick={() => { onSelect(f.value); onClose(); }}
                                    className={`w-full p-4 rounded-xl flex items-center justify-between transition-all active:scale-[0.98] ${currentFilter === f.value ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                                >
                                    <span className="font-medium">{f.label}</span>
                                    {currentFilter === f.value && <CheckCircle2 size={20} className="text-white" />}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    )

}

const GoalModal = ({
    isOpen,
    onClose,
    currentGoal,
    onSave,
    mode,
    onModeChange
}: {
    isOpen: boolean,
    onClose: () => void,
    currentGoal: number,
    onSave: (val: number) => void,
    mode: 'monthly' | 'daily',
    onModeChange: (m: 'monthly' | 'daily') => void
}) => {
    const [value, setValue] = useState(currentGoal > 0 ? currentGoal.toString() : '');

    useEffect(() => {
        if (isOpen) setValue(currentGoal > 0 ? currentGoal.toString() : '');
    }, [isOpen, currentGoal, mode]);

    const handleSave = () => {
        const num = parseFloat(value.replace(',', '.'));
        if (!isNaN(num) && num > 0) {
            onSave(num);
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                onClick={onClose}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <div className="relative w-full max-w-xs bg-slate-900 rounded-3xl p-6 border border-white/10 shadow-2xl">
                <div className="flex flex-col items-center text-center">

                    {/* Mode Toggle */}
                    <div className="w-full bg-slate-800 p-1 rounded-xl flex mb-6">
                        <button
                            onClick={() => onModeChange('monthly')}
                            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${mode === 'monthly' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                        >
                            Mensal
                        </button>
                        <button
                            onClick={() => onModeChange('daily')}
                            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${mode === 'daily' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                        >
                            Diária
                        </button>
                    </div>

                    <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-4 ring-4 ${mode === 'monthly' ? 'bg-blue-500/20 ring-blue-500/10' : 'bg-emerald-500/20 ring-emerald-500/10'}`}>
                        <Target size={28} className={mode === 'monthly' ? 'text-blue-400' : 'text-emerald-400'} />
                    </div>

                    <h2 className="text-xl font-bold text-white mb-2">
                        {mode === 'monthly' ? 'Definir Meta Mensal' : 'Definir Meta Diária'}
                    </h2>
                    <p className="text-sm text-slate-400 mb-6">
                        {mode === 'monthly' ? 'Quanto você quer faturar este mês?' : 'Qual o seu alvo de hoje?'}
                    </p>

                    <div className="relative w-full mb-6">
                        <DollarSign size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="number"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            placeholder={mode === 'monthly' ? "5000.00" : "300.00"}
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl py-4 pl-12 pr-4 text-white text-xl font-bold focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-center"
                            autoFocus
                        />
                    </div>

                    <button
                        onClick={handleSave}
                        className={`w-full text-white font-bold py-4 rounded-xl shadow-lg active:scale-[0.98] transition-all ${mode === 'monthly' ? 'bg-blue-600 hover:bg-blue-500 shadow-blue-500/20' : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20'}`}
                    >
                        Salvar Meta {mode === 'monthly' ? 'Mensal' : 'Diária'} 🎯
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- Main Screen ---
export const FinancialUltimateScreen: React.FC = () => {
    const { user } = useUser();
    const [transactions, setTransactions] = useState<Transaction[]>([]);

    const [timeRange, setTimeRange] = useState<TimeRange>('1S');
    const chartData = useMemo(() => processChartData(transactions, timeRange), [transactions, timeRange]);

    // Fetch Data on Load
    useEffect(() => {
        if (!user?.id) return;

        // Initial Fetch
        api.getFinanceiro(user.id).then(data => {
            // Convert strings back to Date objects if needed
            const validTransactions = data.transactions.map((t: any) => ({
                ...t,
                date: new Date(t.date)
            }));
            setTransactions(validTransactions);
        });
    }, [user?.id]);

    // Modal States
    const [addModalOpen, setAddModalOpen] = useState(false);
    const [addModalType, setAddModalType] = useState<TransactionType>('income');

    const [calendarOpen, setCalendarOpen] = useState(false);
    const [filterOpen, setFilterOpen] = useState(false);
    const [filterType, setFilterType] = useState<FilterType>('all');

    // GOALS LOGIC
    const [goalModalOpen, setGoalModalOpen] = useState(false);
    const [goalMode, setGoalMode] = useState<'monthly' | 'daily'>('monthly'); // New Toggle State
    const [monthlyGoal, setMonthlyGoal] = useState(0);
    const [dailyGoal, setDailyGoal] = useState(0);

    // Load Goals from Storage
    useEffect(() => {
        const savedMonth = localStorage.getItem('gfc_monthly_goal');
        const savedDay = localStorage.getItem('gfc_daily_goal');
        if (savedMonth) setMonthlyGoal(parseFloat(savedMonth));
        if (savedDay) setDailyGoal(parseFloat(savedDay));
    }, []);

    const handleSaveGoal = (val: number) => {
        if (goalMode === 'monthly') {
            setMonthlyGoal(val);
            localStorage.setItem('gfc_monthly_goal', val.toString());
        } else {
            setDailyGoal(val);
            localStorage.setItem('gfc_daily_goal', val.toString());
        }
    };

    // Derived State
    const totalRevenue = transactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
    const totalCost = transactions.filter(t => t.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
    const totalProfit = totalRevenue - totalCost;

    // Daily Revenue Calculation
    const dailyRevenue = useMemo(() => {
        const today = new Date().toDateString();
        return transactions
            .filter(t => t.type === 'income' && new Date(t.date).toDateString() === today)
            .reduce((acc, curr) => acc + curr.amount, 0);
    }, [transactions]);

    // Goal Progress
    const goalProgress = goalMode === 'monthly'
        ? (monthlyGoal > 0 ? Math.min((totalRevenue / monthlyGoal) * 100, 100) : 0)
        : (dailyGoal > 0 ? Math.min((dailyRevenue / dailyGoal) * 100, 100) : 0);

    const currentGoalValue = goalMode === 'monthly' ? monthlyGoal : dailyGoal;
    const currentActualValue = goalMode === 'monthly' ? totalRevenue : dailyRevenue;
    const remainingGoal = Math.max(0, currentGoalValue - currentActualValue);

    // Filter Logic
    const filteredTransactions = useMemo(() => {
        return transactions.filter(t => {
            if (filterType === 'all') return true;
            return t.type === filterType;
        });
    }, [transactions, filterType]);

    const handleAddTransaction = async (newTx: Omit<Transaction, 'id' | 'date'>) => {
        if (!user?.id) {
            alert("Erro: Usuário não identificado. Tente recarregar a página.");
            return;
        }

        const txPayload: any = {
            ...newTx,
            id: Math.random().toString(36).substr(2, 9),
            date: new Date().toISOString()
        };

        const savedTx = await api.saveTransaction(txPayload, user.id);

        if (savedTx) {
            // Optimistic Update
            setTransactions(prev => [{ ...txPayload, date: new Date() }, ...prev]);
            alert("Lançamento salvo com sucesso!");
        } else {
            alert("Falha ao salvar. Verifique se:\n1. O servidor está rodando\n2. Você executou o script SQL 'supabase_update_transactions.sql' no Supabase.");
        }
    };

    const openAddModal = (type: TransactionType) => {
        setAddModalType(type);
        setAddModalOpen(true);
    };

    return (
        <div className="h-full w-full bg-slate-950 text-white flex flex-col font-sans overflow-y-auto relative">
            {/* Header */}
            <div className="px-6 pt-12 pb-4 flex justify-between items-center bg-slate-900/50 backdrop-blur-md sticky top-0 z-20 border-b border-white/5">
                <h1 className="text-lg font-bold text-white">Financeiro</h1>
                <div className="flex gap-2">
                    <button
                        onClick={() => setCalendarOpen(true)}
                        className={`p-2 rounded-full transition-colors active:scale-95 ${timeRange !== '1S' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                    >
                        <Calendar size={18} />
                    </button>
                    <button
                        onClick={() => setFilterOpen(true)}
                        className={`p-2 rounded-full transition-colors active:scale-95 ${filterType !== 'all' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                    >
                        <Filter size={18} />
                    </button>
                </div>
            </div>

            <div className="p-6 pb-24 space-y-8">

                {/* 1. HERO CARD */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-900 p-6 shadow-2xl border border-white/10 group"
                >
                    <div className="absolute -top-20 -right-20 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl group-hover:bg-indigo-500/30 transition-all duration-700"></div>
                    <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl"></div>

                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-2 opacity-80">
                            <span className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Lucro Líquido</span>
                            <div className="bg-white/10 px-2 py-0.5 rounded text-[10px] text-white backdrop-blur-sm border border-white/10">Visão Geral</div>
                        </div>

                        <div className="flex items-baseline gap-1 mb-6">
                            <span className="text-2xl font-medium text-indigo-200">R$</span>
                            <span className="text-5xl font-bold text-white tracking-tighter drop-shadow-lg">
                                {totalProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                        </div>

                        {/* GOAL PROGRESS BAR */}
                        {currentGoalValue > 0 ? (
                            <div className="mb-6 cursor-pointer" onClick={() => setGoalModalOpen(true)}>
                                <div className="flex justify-between items-end mb-2">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider">
                                            {goalMode === 'monthly' ? 'Meta Mensal' : 'Meta Diária'}
                                        </span>
                                        <div className="bg-white/10 px-1.5 py-0.5 rounded text-[8px] text-white">
                                            {goalMode === 'monthly' ? '📅' : '☀️'}
                                        </div>
                                    </div>
                                    <span className="text-xs font-bold text-white">{Math.round(goalProgress)}%</span>
                                </div>
                                <div className="w-full h-3 bg-slate-800/50 rounded-full overflow-hidden border border-white/5">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${goalProgress}%` }}
                                        transition={{ duration: 1.5, ease: "circOut" }}
                                        className={`h-full bg-gradient-to-r shadow-[0_0_12px_rgba(52,211,153,0.5)] ${goalMode === 'monthly' ? 'from-emerald-400 to-blue-500' : 'from-amber-400 to-orange-500'}`}
                                    />
                                </div>
                                <p className="text-[10px] text-slate-400 mt-1 text-right">
                                    Faltam {formatCurrency(remainingGoal)} para bater a meta
                                </p>
                            </div>
                        ) : (
                            <div className="mb-6 p-3 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between cursor-pointer hover:bg-white/10 transition-colors" onClick={() => setGoalModalOpen(true)}>
                                <div className="flex items-center gap-2">
                                    <Target size={16} className="text-slate-400" />
                                    <span className="text-xs text-slate-300">Definir metas?</span>
                                </div>
                                <ChevronRight size={14} className="text-slate-500" />
                            </div>
                        )}



                        <div className="flex bg-black/20 p-1 rounded-xl backdrop-blur-sm border border-white/5">
                            {(['1D', '1S', '1M', '1A'] as TimeRange[]).map((t) => (
                                <button
                                    key={t}
                                    onClick={() => setTimeRange(t)}
                                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${timeRange === t
                                        ? 'bg-indigo-500 text-white shadow-lg'
                                        : 'text-slate-400 hover:bg-white/5'
                                        }`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>
                </motion.div>

                {/* 2. QUICK ACTIONS */}
                <div>
                    <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4 px-1">Ações Rápidas</h3>
                    <div className="grid grid-cols-4 gap-4">
                        <motion.button whileTap={{ scale: 0.9 }} onClick={() => openAddModal('income')} className="flex flex-col items-center gap-2">
                            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shadow-lg">
                                <Plus size={24} />
                            </div>
                            <span className="text-[10px] font-bold text-slate-400">Receita</span>
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.9 }} onClick={() => openAddModal('expense')} className="flex flex-col items-center gap-2">
                            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 shadow-lg">
                                <Minus size={24} />
                            </div>
                            <span className="text-[10px] font-bold text-slate-400">Despesa</span>
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.9 }} onClick={() => setGoalModalOpen(true)} className="flex flex-col items-center gap-2">
                            <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 shadow-lg">
                                <Target size={24} />
                            </div>
                            <span className="text-[10px] font-bold text-slate-400">Meta</span>
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.9 }} onClick={() => alert("Exportar PDF: Em breve")} className="flex flex-col items-center gap-2">
                            <div className="p-4 rounded-2xl bg-slate-700/50 border border-slate-600 text-slate-300 shadow-lg">
                                <FileText size={24} />
                            </div>
                            <span className="text-[10px] font-bold text-slate-400">Exportar</span>
                        </motion.button>
                    </div>
                </div>

                {/* 3. TREND CHART */}
                <div className="space-y-4">
                    <div className="flex justify-between items-center px-1">
                        <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                            <TrendingUp size={16} className="text-indigo-400" />
                            Evolução
                        </h3>
                    </div>
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
                        className="bg-slate-900 border border-slate-800 rounded-3xl p-4 shadow-inner"
                    >
                        <InteractiveAreaChart data={chartData} range={timeRange} />
                    </motion.div>
                </div>

                {/* 4. BREAKDOWN DE ORIGEM */}
                <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider px-1">Fontes de Renda</h3>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="bg-slate-900 border border-slate-800 rounded-3xl p-6"
                    >
                        <DonutChart transactions={transactions} />
                    </motion.div>
                </div>

                {/* 5. HISTÓRICO DE TRANSAÇÕES */}
                <div className="space-y-4">
                    <div className="flex justify-between items-end px-1">
                        <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Histórico Recente</h3>
                        {filterType !== 'all' && (
                            <span className="text-[10px] text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                                Filtrado: {filterType === 'income' ? 'Receitas' : 'Despesas'}
                            </span>
                        )}
                    </div>

                    <div className="space-y-2 min-h-[100px]">
                        <AnimatePresence mode='popLayout'>
                            {filteredTransactions.length > 0 ? (
                                filteredTransactions.map((t) => (
                                    <motion.div
                                        key={t.id}
                                        layout
                                        initial={{ opacity: 0, x: -20, scale: 0.95 }}
                                        animate={{ opacity: 1, x: 0, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        className={`flex items-center justify-between p-4 rounded-2xl transition-colors border ${getCategoryColor(t.category, t.type)}`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-white/10`}>
                                                {getCategoryIcon(t.category)}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-white">{t.description}</p>
                                                <p className="text-xs text-white/50">{t.date.toLocaleDateString('pt-BR')} • {t.date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
                                            </div>
                                        </div>
                                        <span className={`text-sm font-bold ${t.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                            {t.type === 'income' ? '+' : '-'} {formatCurrency(t.amount)}
                                        </span>
                                    </motion.div>
                                ))
                            ) : (
                                <motion.div
                                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                    className="text-center py-8 text-slate-500 text-sm"
                                >
                                    Nenhuma transação encontrada para este filtro.
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>

            {/* Modals Layer */}
            <TransactionModal
                isOpen={addModalOpen}
                type={addModalType}
                onClose={() => setAddModalOpen(false)}
                onSave={handleAddTransaction}
            />

            <CalendarModal
                isOpen={calendarOpen}
                onClose={() => setCalendarOpen(false)}
                currentRange={timeRange}
                onSelect={setTimeRange}
            />

            <FilterModal
                isOpen={filterOpen}
                onClose={() => setFilterOpen(false)}
                currentFilter={filterType}
                onSelect={setFilterType}
            />

            {/* Goal Modal */}
            <GoalModal
                isOpen={goalModalOpen}
                onClose={() => setGoalModalOpen(false)}
                currentGoal={goalMode === 'monthly' ? monthlyGoal : dailyGoal}
                onSave={handleSaveGoal}
                mode={goalMode}
                onModeChange={setGoalMode}
            />
        </div>
    );
};