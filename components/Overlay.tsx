import React from 'react';
import { X, TrendingUp, Navigation, DollarSign } from 'lucide-react';
import { calculateRideStats, formatCurrency, formatDistance } from '../utils/calculations';

interface OverlayProps {
    price: number;
    distance: number;
    appSource: 'Uber' | '99';
    onClose: () => void;
    onAccept?: () => void;
}

/**
 * This component is a direct visual translation of `overlay_offer_layout.xml`
 * but upgraded with modern glassmorphism and cleaner typography.
 */
export const Overlay: React.FC<OverlayProps> = ({ price, distance, appSource, onClose, onAccept }) => {
    const stats = calculateRideStats(price, distance);
    const isUber = appSource === 'Uber';

    return (
        <div className="w-full animate-slide-down px-4 pt-12 absolute top-0 left-0 z-50 pointer-events-none">
            {/* ... */}
            <div className="pointer-events-auto bg-slate-900/95 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl overflow-hidden ring-1 ring-white/10">

                {/* Header Row - Dynamic Branding */}
                <div className={`flex justify-between items-center p-4 border-b border-white/5 ${isUber ? 'bg-black/40' : 'bg-yellow-500/10'}`}>
                    <div className="flex items-center gap-2">
                        <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${isUber ? 'bg-white text-black' : 'bg-yellow-400 text-black'}`}>
                            {isUber ? 'Uber X' : '99 Pop'}
                        </div>
                        <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                            • Nova Oferta
                        </span>
                    </div>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onClose();
                        }}
                        className="p-1 rounded-full hover:bg-white/10 transition-colors text-slate-400 hover:text-white"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="p-5">
                    {/* Main Stats: Profit/KM */}
                    <div className="flex items-baseline justify-between mb-6">
                        <span className="text-slate-400 text-sm font-medium">Lucro/km</span>
                        <div className="flex items-baseline gap-1">
                            <span className="text-sm font-medium text-slate-500">R$</span>
                            <span className={`text-4xl font-extrabold tracking-tight ${stats.colorClass}`}>
                                {stats.profitPerKm.toFixed(2).replace('.', ',')}
                            </span>
                        </div>
                    </div>

                    {/* Details Row (Grid instead of nested LinearLayouts) */}
                    <div className="grid grid-cols-2 gap-0 border border-white/10 rounded-xl bg-black/20 overflow-hidden">
                        {/* Price */}
                        <div className="p-3 flex flex-col items-center justify-center border-r border-white/10 relative group">
                            <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-blue-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                                <DollarSign size={10} /> Total
                            </span>
                            <span className="text-lg font-bold text-white">
                                {formatCurrency(price)}
                            </span>
                        </div>

                        {/* Distance */}
                        <div className="p-3 flex flex-col items-center justify-center relative group">
                            <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-purple-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                                <Navigation size={10} /> Distância
                            </span>
                            <span className="text-lg font-bold text-white">
                                {formatDistance(distance)}
                            </span>
                        </div>
                    </div>

                    {/* Footer / Action Hint */}
                    <div
                        onClick={onAccept}
                        className={`mt-5 text-center font-bold text-sm tracking-wide py-3 px-3 rounded-xl cursor-pointer hover:brightness-110 active:scale-[0.98] transition-all border border-dashed border-white/10 shadow-lg ${stats.colorClass.replace('text-', 'bg-').replace('400', '500/20').replace('500', '500/20')}`}
                    >
                        {stats.actionText} (Toque para Aceitar)
                    </div>
                </div>
            </div>
        </div>
    );
};