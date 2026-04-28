import os
import mercadopago
from flask import Flask, request, jsonify
from flask_cors import CORS
from supabase import create_client, Client

app = Flask(__name__)
CORS(app)

# --- CONFIGURATION ---
# Mercado Pago
MP_ACCESS_TOKEN = "APP_USR-2323207417198698-121008-f74453b7f42b3a857580d346667bdf47-2394823235"
sdk = mercadopago.SDK(MP_ACCESS_TOKEN)

# Supabase
# TODO: Move to Environment Variables for Production
SUPABASE_URL = "https://fltfsamtudiccinrsrzv.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZsdGZzYW10dWRpY2NpbnJzcnp2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzODIyODUsImV4cCI6MjA4MDk1ODI4NX0.Gggt_l_a8wE5wIXiRvWf-RWeUlNmZqkySxiqmokxaFQ"
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# --- HELPER FUNCTIONS ---

def get_or_create_financial_summary(user_id):
    """
    Ensures a financial_summary record exists for the user.
    """
    try:
        res = supabase.table('financial_summary').select('*').eq('user_id', user_id).execute()
        if not res.data:
            # Create if not exists
            initial_data = {
                "user_id": user_id,
                "saldo_total": 0.0,
                "km_total": 0.0,
                "gastos_total": 0.0
            }
            supabase.table('financial_summary').insert(initial_data).execute()
            return initial_data
        return res.data[0]
    except Exception as e:
        print(f"Error checking financial summary: {e}")
        return None

# --- DATA ENDPOINTS (SUPABASE) ---

@app.route('/api/dashboard', methods=['GET'])
def get_dashboard():
    user_id = request.args.get('user_id')
    if not user_id: return jsonify({"error": "user_id is required"}), 400

    try:
        # Fetch summary from Supabase
        summary = get_or_create_financial_summary(user_id)
        return jsonify(summary), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/salvar_corrida', methods=['POST'])
def salvar_corrida():
    data = request.json
    user_id = data.get('user_id')
    
    if not user_id: return jsonify({"error": "user_id is required"}), 400

    valor = float(data.get('valor', 0))
    distancia = float(data.get('distancia_km', 0))
    app_origem = data.get('app_origem', 'Uber')

    try:
        # 1. Insert into rides table
        ride_data = {
            "user_id": user_id,
            "valor": valor,
            "distancia_km": distancia,
            "app_origem": app_origem,
            "data_corrida": "now()"
        }
        supabase.table('rides').insert(ride_data).execute()

        # 2. ATOMIC UPDATE (RPC)
        # Prevents race conditions by letting the database handle the math
        try:
            supabase.rpc('increment_financials', {
                'p_user_id': user_id, 
                'p_amount': valor, 
                'p_km': distancia
            }).execute()
        except Exception as rpc_error:
            # Fallback if RPC fails (e.g. function not created yet)
            print(f"RPC Error (Make sure 'increment_financials' exists): {rpc_error}")
            # Fallback to old method for safety until migration is confirmed
            current_summary = get_or_create_financial_summary(user_id)
            new_saldo = float(current_summary['saldo_total']) + valor
            new_km = float(current_summary['km_total']) + distancia
            supabase.table('financial_summary').update({
                "saldo_total": new_saldo,
                "km_total": new_km
            }).eq('user_id', user_id).execute()

        return jsonify({"message": "Corrida salva e dashboard atualizado!"}), 201

    except Exception as e:
        print(e)
        return jsonify({"error": str(e)}), 500

@app.route('/api/salvar_transacao', methods=['POST'])
def salvar_transacao():
    data = request.json
    user_id = data.get('user_id')
    
    if not user_id: return jsonify({"error": "user_id is required"}), 400

    try:
        # Generic Transaction Insert
        tx_data = {
            "user_id": user_id,
            "type": data.get('type', 'expense'),
            "category": data.get('category', 'Outros'),
            "description": data.get('description', ''),
            "amount": float(data.get('amount', 0)),
            "date": data.get('date') or "now()"
        }
        
        # Save to 'transactions' table
        result = supabase.table('transactions').insert(tx_data).execute()

        # Atomic Update Logic
        amount = tx_data['amount']
        p_amount = amount if tx_data['type'] == 'income' else -amount
        
        # For expenses, we update 'saldo' (down) and 'gastos' (up)
        # We need a robust RPC for this or handle carefully.
        # For now, let's keep the read/write logic ONLY for expenses/manual
        # OR create a complex RPC. Let's start with protecting the Automatic Rides first.
        
        current_summary = get_or_create_financial_summary(user_id)
        
        new_saldo = float(current_summary['saldo_total']) + p_amount
        new_gastos = float(current_summary['gastos_total']) + (amount if tx_data['type'] == 'expense' else 0)
        
        supabase.table('financial_summary').update({
            "saldo_total": new_saldo,
            "gastos_total": new_gastos
        }).eq('user_id', user_id).execute()

        return jsonify(result.data[0] if result.data else {}), 201

    except Exception as e:
        print(f"Erro ao salvar transacao: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/financeiro', methods=['GET'])
def get_financeiro():
    """
    Fetches both Rides and Manual Transactions and combines them.
    """
    user_id = request.args.get('user_id')
    if not user_id: return jsonify({"error": "user_id is required"}), 400

    try:
        # 1. Fetch Rides (Automatic Income)
        rides_res = supabase.table('rides').select('*').eq('user_id', user_id).order('data_corrida', desc=True).limit(50).execute()
        
        # 2. Fetch Transactions (Manual Income/Expense)
        try:
            tx_res = supabase.table('transactions').select('*').eq('user_id', user_id).order('date', desc=True).limit(50).execute()
            manual_txs = tx_res.data
        except:
            manual_txs = []

        combined = []

        # Map Rides to Transaction Format
        for ride in rides_res.data:
            combined.append({
                "id": str(ride['id']),
                "type": "income", 
                "category": ride['app_origem'],
                "description": f"Corrida {ride['app_origem']}",
                "amount": float(ride['valor']),
                "date": ride['data_corrida']
            })

        # Map Manual Transactions
        for tx in manual_txs:
            combined.append({
                "id": str(tx['id']),
                "type": tx['type'],
                "category": tx['category'],
                "description": tx['description'],
                "amount": float(tx['amount']),
                "date": tx['date']
            })

        # Sort combined by date desc
        combined.sort(key=lambda x: x['date'], reverse=True)
            
        return jsonify({
            "transactions": combined,
            "rides": rides_res.data
        }), 200

    except Exception as e:
        print(f"Erro em get_financeiro: {e}")
        return jsonify({"error": str(e)}), 500

# --- PAYMENT ENDPOINTS (MERCADO PAGO) ---

@app.route('/api/pagar_pix', methods=['POST'])
def create_pix_payment():
    try:
        data = request.json
        email = data.get('email', 'user@test.com')
        amount = 12.99 
        payment_data = {
            "transaction_amount": amount,
            "description": "Assinatura GFC PRO",
            "payment_method_id": "pix",
            "payer": {"email": email, "first_name": "User", "last_name": "Test"}
        }
        payment_response = sdk.payment().create(payment_data)
        payment = payment_response["response"]
        
        if payment_response["status"] == 201:
            return jsonify({
                "copia_cola": payment['point_of_interaction']['transaction_data']['qr_code'],
                "qr_imagem": f"data:image/png;base64,{payment['point_of_interaction']['transaction_data']['qr_code_base64']}",
                "payment_id": str(payment['id']),
                "status": payment['status']
            }), 200
        else:
            return jsonify({"error": "Erro Pix", "details": payment}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/pagar_cartao', methods=['POST'])
def create_card_payment():
    # Simplificado para manter o foco na migracao do banco
    return jsonify({"error": "Not implemented in this migration step"}), 501

@app.route('/api/status/<payment_id>', methods=['GET'])
def get_payment_status(payment_id):
    try:
        payment_response = sdk.payment().get(payment_id)
        return jsonify({"status": payment_response["response"].get('status')}), 200
    except:
        return jsonify({"status": "error"}), 500

if __name__ == '__main__':
    print("Servidor Supabase + MP (Protegido) Rodando na porta 5000...")
    app.run(host='0.0.0.0', port=5000, debug=True)
