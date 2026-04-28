# ⚡ Guia Rápido - GFC Pro Driver

Comece a usar o **GFC Pro Driver** em 5 minutos!

---

## ⚠️ AVISO CRÍTICO - LEIA ANTES DE USAR

**ATENÇÃO:** O uso do **AutoPilot** (automação de corridas) **VIOLA os Termos de Serviço da Uber e 99** e resulta em **BANIMENTO PERMANENTE** da conta.

### 🧪 Testes Comprovaram Banimento

Testes realizados confirmaram que as plataformas detectam e banem contas que usam automação.

### ✅ Use Apenas Funcionalidades Seguras

- ✅ **Calculadora de Ofertas** - SEGURO
- ✅ **Dashboard Financeiro** - SEGURO  
- ✅ **Gestão de Metas** - SEGURO
- ❌ **AutoPilot** - RISCO DE BANIMENTO (NÃO USE)

Este é um **SIMULADOR EDUCACIONAL** para fins de estudo e portfólio.

---

## 🎯 O Que Você Vai Fazer

1. ✅ Instalar dependências
2. ✅ Configurar variáveis de ambiente
3. ✅ Iniciar a aplicação
4. ✅ Fazer seu primeiro login
5. ✅ Explorar as funcionalidades

**Tempo estimado:** 5-10 minutos

---

## 🚀 Início Rápido

### 1. Clone e Instale (2 minutos)

```bash
# Clone o repositório
git clone https://github.com/yprimexz02-lgtm/gfc-pro-driver-saas-simulator.git
cd gfc-pro-driver-saas-simulator

# Instale dependências do frontend
npm install

# Crie ambiente virtual Python
python -m venv venv
source venv/bin/activate  # Linux/Mac
# ou
venv\Scripts\activate  # Windows

# Instale dependências do backend
pip install -r requirements.txt
```

### 2. Configure Variáveis (2 minutos)

```bash
# Frontend
cp .env.example .env.local
```

Edite `.env.local` com suas chaves:
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_sua_chave_aqui
VITE_API_URL=http://localhost:8000
```

```bash
# Backend
cp .env.example .env
```

Edite `.env` com suas chaves:
```env
MP_ACCESS_TOKEN=seu_token_mercadopago
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_KEY=sua_chave_supabase
CLERK_SECRET_KEY=sk_test_sua_chave_clerk
```

**Onde conseguir as chaves?**
- **Clerk**: [clerk.com](https://clerk.com/) → API Keys
- **Supabase**: [supabase.com](https://supabase.com/) → Settings → API
- **Mercado Pago**: [Suas integrações](https://www.mercadopago.com.br/developers/panel)

### 3. Configure o Banco de Dados (1 minuto)

1. Acesse seu projeto no Supabase
2. Vá em **SQL Editor**
3. Execute o script `supabase_schema.sql`

### 4. Inicie os Servidores (30 segundos)

**Terminal 1 - Backend:**
```bash
python main.py
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

### 5. Acesse a Aplicação

Abra: **http://localhost:5173**

---

## 🎮 Primeiros Passos

### 1. Faça Login

- Clique em **"Entrar"**
- Use email ou Google
- Crie uma conta se necessário

### 2. Complete o Onboarding

Siga o tutorial interativo que explica:
- ✅ Como funciona o AutoPilot
- ✅ Como usar a Calculadora
- ✅ Como gerenciar suas finanças

### 3. Explore o Dashboard

**Métricas Principais:**
- 💰 Ganhos do dia/semana/mês
- 🚗 Número de corridas
- 📊 Média por corrida
- ⏱️ Tempo online

### 4. Teste a Calculadora de Ofertas

1. Vá em **"Calculadora"**
2. Insira dados de uma corrida:
   - Valor: R$ 25,00
   - Distância: 8 km
   - Tempo: 15 min
3. Veja a análise instantânea:
   - ✅ Lucro líquido
   - ✅ Custo estimado
   - ✅ Recomendação (aceitar/recusar)

### 5. Configure o AutoPilot (Plano Pro)

1. Vá em **"AutoPilot"**
2. Configure critérios:
   - Distância mínima: 3 km
   - Valor mínimo/km: R$ 2,50
   - Tempo máximo chegada: 10 min
3. Ative o modo automático
4. Veja as corridas sendo aceitas/recusadas automaticamente

---

## 💳 Upgrade para Pro

### Funcionalidades Pro

| Recurso | Free | Pro |
|---------|------|-----|
| Dashboard | ✅ | ✅ |
| Calculadora | ✅ | ✅ |
| AutoPilot | ❌ | ✅ |
| Análise Avançada | ❌ | ✅ |
| Relatórios | ❌ | ✅ |

**Preço:** R$ 12,99/mês

### Como Fazer Upgrade

1. Clique em **"Upgrade Pro"**
2. Escaneie o QR Code PIX
3. Pague R$ 12,99
4. Aguarde confirmação (automática)
5. Funcionalidades Pro liberadas! 🎉

---

## 📱 Funcionalidades Principais

### 🤖 AutoPilot Inteligente

**O que faz:**
- Aceita/recusa corridas automaticamente
- Analisa rentabilidade em tempo real
- Aplica seus critérios personalizados

**Como usar:**
1. Configure critérios (distância, valor, tempo)
2. Ative o modo automático
3. Deixe o sistema trabalhar por você

**Exemplo:**
```
Corrida recebida:
- Valor: R$ 18,00
- Distância: 6 km
- Tempo chegada: 7 min

AutoPilot analisa:
✅ Distância OK (> 3 km)
✅ Valor/km OK (R$ 3,00 > R$ 2,50)
✅ Tempo OK (< 10 min)

Decisão: ACEITAR ✅
```

### 🧮 Calculadora de Ofertas

**O que faz:**
- Calcula rentabilidade instantaneamente
- Considera custos (combustível, desgaste)
- Recomenda aceitar ou recusar

**Como usar:**
1. Insira valor da corrida
2. Insira distância
3. Veja análise completa

**Exemplo de Análise:**
```
Corrida: R$ 25,00 | 8 km

Custos:
- Combustível: R$ 4,80 (R$ 0,60/km)
- Desgaste: R$ 2,40 (R$ 0,30/km)
Total custos: R$ 7,20

Lucro líquido: R$ 17,80
Valor/km: R$ 3,13

Recomendação: ✅ ACEITAR
(Lucro > R$ 10)
```

### 📊 Dashboard Financeiro

**O que faz:**
- Acompanha ganhos em tempo real
- Gerencia despesas
- Define e monitora metas

**Métricas:**
- Ganhos diários/semanais/mensais
- Número de corridas
- Distância percorrida
- Média por corrida
- Progresso de metas

### 💰 Gestão de Despesas

**Categorias:**
- 🚗 Combustível (calculado automaticamente)
- 🔧 Manutenção
- 📄 Impostos
- 💼 Outras despesas

**Como adicionar:**
1. Vá em **"Financeiro"**
2. Clique em **"Adicionar Despesa"**
3. Selecione categoria e valor
4. Veja impacto no lucro líquido

---

## 🎯 Casos de Uso

### Caso 1: Maximizar Ganhos

**Objetivo:** Ganhar mais por hora trabalhada

**Estratégia:**
1. Configure AutoPilot com critérios rigorosos:
   - Valor mínimo/km: R$ 3,00
   - Distância máxima: 10 km
2. Recuse corridas longas e mal pagas
3. Aceite apenas corridas rentáveis

**Resultado esperado:**
- ⬆️ Lucro por hora: +40%
- ⬇️ Km rodados: -20%
- ⬆️ Satisfação: +100%

### Caso 2: Bater Meta Mensal

**Objetivo:** Faturar R$ 5.000 no mês

**Estratégia:**
1. Defina meta no Dashboard: R$ 5.000
2. Acompanhe progresso diário
3. Ajuste estratégia conforme necessário
4. Use Calculadora para otimizar corridas

**Acompanhamento:**
```
Meta: R$ 5.000
Atual: R$ 3.200 (dia 18)
Faltam: R$ 1.800
Dias restantes: 12
Meta diária: R$ 150
```

### Caso 3: Reduzir Custos

**Objetivo:** Diminuir gastos com combustível

**Estratégia:**
1. Registre todas as despesas
2. Analise relatórios
3. Configure AutoPilot para evitar corridas longas
4. Priorize corridas em áreas próximas

**Resultado esperado:**
- ⬇️ Custo combustível: -30%
- ⬆️ Lucro líquido: +25%

---

## 🔥 Dicas Pro

### 1. Configure Critérios Inteligentes

**Bom:**
- Distância mínima: 3 km
- Valor mínimo/km: R$ 2,50

**Melhor:**
- Distância mínima: 4 km
- Valor mínimo/km: R$ 3,00
- Evitar horários de pico (trânsito)

### 2. Use a Calculadora Sempre

Antes de aceitar uma corrida manualmente:
1. Abra a Calculadora
2. Insira os dados
3. Veja a recomendação
4. Decida com base em dados

### 3. Acompanhe Suas Métricas

Diariamente:
- ✅ Ganhos do dia
- ✅ Número de corridas
- ✅ Média por corrida

Semanalmente:
- ✅ Progresso de metas
- ✅ Análise de despesas
- ✅ Ajuste de estratégia

### 4. Defina Metas Realistas

**Iniciante:**
- R$ 100/dia
- 10 corridas/dia

**Intermediário:**
- R$ 200/dia
- 15 corridas/dia

**Avançado:**
- R$ 300/dia
- 20 corridas/dia

---

## ❓ FAQ Rápido

### Como funciona o AutoPilot?

O AutoPilot analisa cada corrida recebida e decide automaticamente se aceita ou recusa baseado nos critérios que você configurou.

### Preciso pagar para usar?

Não! O plano Free inclui Dashboard e Calculadora. O AutoPilot e recursos avançados são exclusivos do plano Pro (R$ 12,99/mês).

### Como cancelo minha assinatura?

Acesse **Perfil** → **Assinatura** → **Cancelar**. Você continua com acesso Pro até o fim do período pago.

### Meus dados estão seguros?

Sim! Usamos Clerk (autenticação), Supabase (banco de dados) e Mercado Pago (pagamentos) - todas plataformas certificadas e seguras.

### Funciona offline?

Não. O sistema precisa de conexão para sincronizar dados e processar pagamentos.

---

## 🆘 Precisa de Ajuda?

### Documentação Completa

- 📖 [README.md](README.md) - Visão geral
- 🏗️ [ARCHITECTURE.md](ARCHITECTURE.md) - Arquitetura técnica
- 📦 [INSTALL.md](INSTALL.md) - Instalação detalhada
- 🤝 [CONTRIBUTING.md](CONTRIBUTING.md) - Como contribuir

### Suporte

- 🐛 [Reportar Bug](https://github.com/yprimexz02-lgtm/gfc-pro-driver-saas-simulator/issues)
- 💡 [Sugerir Feature](https://github.com/yprimexz02-lgtm/gfc-pro-driver-saas-simulator/issues)
- 📧 Email: (adicione seu email)

---

## 🎉 Pronto!

Você está pronto para começar a usar o **GFC Pro Driver** e maximizar seus ganhos como motorista de aplicativo!

**Próximos passos:**
1. ✅ Explore todas as funcionalidades
2. ✅ Configure o AutoPilot (se Pro)
3. ✅ Defina suas metas
4. ✅ Comece a ganhar mais!

---

**Desenvolvido por Gabriel**  
Guia rápido e prático para começar em minutos.
