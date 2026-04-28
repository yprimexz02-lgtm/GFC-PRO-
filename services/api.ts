// Configuração da API
// IMPORTANTE: Para testar no celular Android/Expo Go, troque 'localhost' pelo seu IPv4 local (ex: 192.168.1.15)
// No emulador Android Studio, use '10.0.2.2'
const BASE_URL = 'http://localhost:8080/api';

export interface PixResponse {
    copia_cola: string;
    qr_imagem: string;
    payment_id: string;
    status: string;
    errorDetails?: string;
}

export interface CardPaymentResponse {
    id: string;
    status: string;
    status_detail: string;
}

export interface CardPaymentData {
    token: string;
    transaction_amount: number;
    payment_method_id: string;
    email: string;
    installments: number;
    issuer_id?: string;
}

export interface Transaction {
    id: string;
    type: 'income' | 'expense';
    category: string;
    description: string;
    amount: number;
    date: Date | string; // Handle ISO string from backend
}

export const api = {
    // --- FINANCIAL DATA (Supabase) ---

    getDashboard: async (userId: string): Promise<any> => {
        try {
            const response = await fetch(`${BASE_URL}/dashboard?user_id=${userId}`);
            if (!response.ok) {
                // Se der 404/500, lançamos erro para a UI tratar
                throw new Error(`Erro API: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error("Erro ao buscar dashboard:", error);
            // Retorna null explícito para UI mostrar 'Erro de Conexão' ou similar
            return null;
        }
    },

    getFinanceiro: async (userId: string): Promise<{ transactions: Transaction[], rides: any[] }> => {
        try {
            const response = await fetch(`${BASE_URL}/financeiro?user_id=${userId}`);
            if (!response.ok) throw new Error("Falha ao buscar dados financeiros");
            return await response.json();
        } catch (error) {
            console.warn("Erro ao buscar financeiro (Offline?):", error);
            // Poderíamos retornar cache local aqui. Por enquanto, retornamos erro para evitar 'Dados Zerados' falsos.
            throw error;
        }
    },

    saveTransaction: async (transaction: Transaction, userId: string): Promise<Transaction | null> => {
        try {
            const response = await fetch(`${BASE_URL}/salvar_transacao`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: userId,
                    type: transaction.type,
                    category: transaction.category,
                    description: transaction.description,
                    amount: transaction.amount,
                    date: transaction.date
                }),
            });

            if (!response.ok) throw new Error("Falha ao salvar transação");
            const data = await response.json();
            return { ...transaction, id: data.id || transaction.id };
        } catch (error) {
            console.error("Falha de rede ao salvar:", error);
            // Aqui a UI deve oferecer opção de 'Tentar Novamente'
            alert("Erro de Conexão: Não foi possível salvar no servidor.");
            return null;
        }
    },

    // --- PAYMENTS (Existing) ---

    generatePixPayment: async (userEmail: string, userId: string): Promise<PixResponse> => {
        try {
            const response = await fetch(`${BASE_URL}/pagar_pix`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: userEmail, user_id: userId }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Erro Pagamento: ${response.statusText}`);
            }

            return await response.json();
        } catch (error: any) {
            console.error("Erro Crítico Pix:", error);
            throw new Error("Falha ao conectar com Mercado Pago. Verifique sua internet.");
        }
    },

    processCardPayment: async (paymentData: CardPaymentData): Promise<CardPaymentResponse> => {
        try {
            const response = await fetch(`${BASE_URL}/pagar_cartao`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(paymentData),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Erro desconhecido ao processar cartão");
            }

            return data;
        } catch (error) {
            console.error("Erro Cartão:", error);
            throw error;
        }
    },

    checkPaymentStatus: async (paymentId: string): Promise<string> => {
        try {
            const response = await fetch(`${BASE_URL}/status/${paymentId}`);
            if (!response.ok) return "pending";
            const data = await response.json();
            return data.status;
        } catch (error) {
            return "error"; // UI pode decidir parar de tentar ou mostrar aviso
        }
    }
};