-- Tabela Unificada de Transações (Receitas e Despesas)
CREATE TABLE transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT NOT NULL, -- ID do Clerk
    type TEXT CHECK (type IN ('income', 'expense')) NOT NULL,
    category TEXT NOT NULL, -- Ex: 'Uber', 'Combustível', 'Manutenção'
    description TEXT,
    amount NUMERIC NOT NULL,
    date TIMESTAMP DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Política simples (opcional, igual as outras)
CREATE POLICY "Enable all access for anon" ON transactions FOR ALL USING (true);
