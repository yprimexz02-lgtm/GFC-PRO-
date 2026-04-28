/**
 * Logic ported from DriverAccessibilityService.kt and OverlayManager.kt
 */

export interface RideCalculation {
    profitPerKm: number;
    colorClass: string;
    textClass: string;
    actionText: string;
    actionColorHex: string; // Used for inline styles if needed
}

export const calculateRideStats = (price: number, distance: number): RideCalculation => {
    const profitPerKm = distance > 0 ? price / distance : 0.0;

    let actionText = "";
    let colorClass = ""; // Tailwind class for text
    let textClass = "";
    let actionColorHex = "";

    // Logic from OverlayManager.kt
    if (profitPerKm >= 2.0) {
        actionText = "CORRIDA EXCELENTE";
        colorClass = "text-emerald-400";
        textClass = "text-emerald-400";
        actionColorHex = "#34d399";
    } else if (profitPerKm >= 1.3) {
        actionText = "CORRIDA RAZOÁVEL";
        colorClass = "text-amber-400";
        textClass = "text-amber-400";
        actionColorHex = "#fbbf24";
    } else {
        actionText = "RECUSE IMEDIATAMENTE";
        colorClass = "text-rose-500";
        textClass = "text-rose-500";
        actionColorHex = "#f43f5e";
    }

    return {
        profitPerKm,
        colorClass,
        textClass,
        actionText,
        actionColorHex
    };
};

export const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

export const formatDistance = (value: number) => {
    return `${value.toFixed(1).replace('.', ',')} km`;
};