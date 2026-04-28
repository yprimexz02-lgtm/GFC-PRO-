-- Tabela de Perfis de Usuário
CREATE TABLE profiles (
    user_id TEXT PRIMARY KEY, -- ID do Clerk
    email TEXT,
    status_plano TEXT DEFAULT 'free',
    data_expiracao TIMESTAMP
);

-- Tabela de Corridas (Ride History)
CREATE TABLE rides (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT REFERENCES profiles(user_id) NOT NULL,
    valor NUMERIC NOT NULL,
    distancia_km NUMERIC NOT NULL,
    data_corrida TIMESTAMP DEFAULT NOW(),
    app_origem TEXT CHECK (app_origem IN ('Uber', '99', 'Indriver', 'Particular'))
);

-- Tabela de Resumo Financeiro (Cache para Dashboard Rápido)
CREATE TABLE financial_summary (
    user_id TEXT PRIMARY KEY REFERENCES profiles(user_id),
    saldo_total NUMERIC DEFAULT 0.00,
    km_total NUMERIC DEFAULT 0.00,
    gastos_total NUMERIC DEFAULT 0.00
);

-- Política de Segurança (RLS - Row Level Security) - Opcional mas Recomendado
-- Permite que o backend (via service key) faça tudo, mas blinda se for acessar via client direto.
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_summary ENABLE ROW LEVEL SECURITY;
