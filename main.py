from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import mercadopago
from supabase import create_client, Client
import requests
import os
import time

# --- 1. CONFIGURAÇÃO E INICIALIZAÇÃO ---
load_dotenv()

# Variáveis de Ambiente
MP_ACCESS_TOKEN = os.environ.get("MP_ACCESS_TOKEN")
SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")
CLERK_SECRET_KEY = os.environ.get("CLERK_SECRET_KEY")

# Inicializa SDKs
# Verifica se as chaves existem para evitar erro na inicialização
if MP_ACCESS_TOKEN:
    MP_SDK = mercadopago.SDK(MP_ACCESS_TOKEN)
else:
    print("WARNING: MP_ACCESS_TOKEN not found in .env")
    MP_SDK = None

if SUPABASE_URL and SUPABASE_KEY:
    SUPABASE_CLIENT: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
else:
    print("WARNING: SUPABASE credentials not found in .env")
    SUPABASE_CLIENT = None

app = FastAPI(title="GFC PRO - Backend Services")

# Configuração de CORS (Essencial para o App React Native)
origins = ["*"] # Em produção, substitua por sua URL específica
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- 2. MODELOS DE DADOS (Pydantic) ---
# Define a tipagem exata dos dados que o Frontend envia
class PaymentRequest(BaseModel):
    user_id_clerk: str # ID do usuário logado no Clerk
    user_email: str
    price: float = 12.99
    
class WebhookPayload(BaseModel):
    id: str
    topic: str
    # O payload real é muito maior, mas filtramos o essencial

# --- 3. SERVIÇOS DE INTEGRAÇÃO ---

def activate_clerk_pro_status(user_clerk_id: str, days: int = 30):
    """
    Atualiza o metadata do usuário no Clerk (Assinatura PRO).
    """
    if not CLERK_SECRET_KEY:
        print("CLERK_SECRET_KEY missing, skipping PRO activation.")
        return

    expiration_date = int(time.time()) + (days * 24 * 3600)
    
    headers = {"Authorization": f"Bearer {CLERK_SECRET_KEY}", "Content-Type": "application/json"}
    payload = {
        "public_metadata": {
            "plano": "pro",
            "status": "ativo",
            "validade_timestamp": expiration_date
        }
    }
    
    url = f"https://api.clerk.com/v1/users/{user_clerk_id}/metadata"
    response = requests.patch(url, headers=headers, json=payload)
    
    # Se o Clerk não retornar 200, algo está muito errado
    try:
        response.raise_for_status()
        print(f"Clerk ID {user_clerk_id} atualizado para PRO até {expiration_date}")
    except Exception as e:
        print(f"Error updating Clerk: {e}")


# --- 4. ROTAS DE API (Endpoints) ---

@app.post("/api/pagar_pix", summary="Cria um pagamento PIX")
async def create_pix_payment(request: PaymentRequest):
    """
    Recebe os dados do usuário e cria a transação PIX no Mercado Pago.
    """
    if not MP_SDK:
         raise HTTPException(status_code=500, detail="Mercado Pago not configured")

    payment_data = {
        "transaction_amount": request.price,
        "description": "Assinatura GFC PRO",
        "payment_method_id": "pix",
        "external_reference": request.user_id_clerk, # Chave para o Webhook identificar o usuário
        "payer": {
            "email": request.user_email,
            "first_name": request.user_id_clerk, # Nome de teste
        }
    }
    
    # MP SDK é síncrono, FastAPI o executa em um thread pool
    try:
        result = MP_SDK.payment().create(payment_data)
        response = result.get("response")

        if response.get("status") == "400" or not response:
             raise HTTPException(status_code=400, detail=response.get("message", "Erro ao criar PIX"))

        # Retorna o QR Code Base64 e Copia e Cola
        return {
            "payment_id": str(response["id"]),
            "qr_imagem": f"data:image/png;base64,{response['point_of_interaction']['transaction_data']['qr_code_base64']}",
            "copia_cola": response["point_of_interaction"]["transaction_data"]["qr_code"],
            "status": response["status"]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/mercadopago/webhook", summary="Recebe notificação de pagamento do Mercado Pago")
async def mp_webhook(payload: WebhookPayload):
    """
    Rota para o Mercado Pago enviar status de pagamento.
    Se aprovado, atualiza o status PRO no Clerk e no Supabase.
    """
    if not MP_SDK:
        return {"status": "error", "message": "MP not configured"}

    if payload.topic != "payment":
        return {"status": "ignored", "reason": "Not a payment topic"}
        
    try:
        payment_info = MP_SDK.payment().get(payload.id)
        payment_status = payment_info["response"]["status"]
        
        if payment_status == "approved":
            user_clerk_id = payment_info["response"]["external_reference"]
            
            # 1. ATUALIZA STATUS PRO NO CLERK (a fonte de verdade do acesso)
            activate_clerk_pro_status(user_clerk_id)
            
            # 2. ATUALIZA O PERFIL NO SUPABASE (para registro e dados financeiros)
            if SUPABASE_CLIENT:
                SUPABASE_CLIENT.table("profiles").update({"status_plano": "pro", "data_expiracao": "agora + 30 dias"}).eq("user_id", user_clerk_id).execute()
            
            # 3. CHAMA O WHATSAPP (A função de notificação deve ser inserida aqui)
            # notify_payment_success(user_clerk_id, payment_info["response"]["transaction_amount"])
            
            return {"status": "success", "user_id": user_clerk_id, "action": "pro_activated"}
        
        return {"status": "received", "payment_status": payment_status}
    except Exception as e:
        print(f"Webhook error: {e}")
        return {"status": "error", "details": str(e)}

@app.get("/api/status/{payment_id}", summary="Check status")
async def get_payment_status(payment_id: str):
    if not MP_SDK: return {"status": "error"}
    try:
        payment_response = MP_SDK.payment().get(payment_id)
        return {"status": payment_response["response"].get('status')}
    except:
        return {"status": "error"}


# --- 5. ROTA DE INICIALIZAÇÃO ---

if __name__ == "__main__":
    import uvicorn
    # Roda com o servidor assíncrono UVICORN na porta 8080
    uvicorn.run("main:app", host="0.0.0.0", port=8080, reload=True)
