-- 1. Profiles (Tabela de Usuários)
CREATE TABLE IF NOT EXISTS profiles (
    user_id TEXT PRIMARY KEY,
    email TEXT,
    status_plano TEXT DEFAULT 'free',
    data_expiracao TIMESTAMP
);

-- 2. Rides (Corridas)
CREATE TABLE IF NOT EXISTS rides (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT NOT NULL,
    valor NUMERIC NOT NULL,
    distancia_km NUMERIC,
    app_origem TEXT,
    data_corrida TIMESTAMP DEFAULT NOW()
);

-- 3. Financial Summary (Resumo Financeiro Otimizado)
CREATE TABLE IF NOT EXISTS financial_summary (
    user_id TEXT PRIMARY KEY,
    saldo_total NUMERIC DEFAULT 0,
    km_total NUMERIC DEFAULT 0,
    gastos_total NUMERIC DEFAULT 0
);

-- 4. Transactions (Receitas e Despesas Genéricas)
CREATE TABLE IF NOT EXISTS transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT NOT NULL,
    type TEXT CHECK (type IN ('income', 'expense')) NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    amount NUMERIC NOT NULL,
    date TIMESTAMP DEFAULT NOW()
);

-- 5. Segurança (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Políticas de Acesso (Simples / Anon)
CREATE POLICY "Enable all for profiles" ON profiles FOR ALL USING (true);
CREATE POLICY "Enable all for rides" ON rides FOR ALL USING (true);
CREATE POLICY "Enable all for financial_summary" ON financial_summary FOR ALL USING (true);
CREATE POLICY "Enable all for transactions" ON transactions FOR ALL USING (true);
