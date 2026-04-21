from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi import Response

from app.routes.chat import router as chat_router

# ================= APP =================
app = FastAPI(
    title="Agri LLaVA API",
    version="1.0.0",
    description="API pour chatbot multimodal avec LLaVA"
)

# ================= CORS (corrigé) =================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ================= ROUTES =================
app.include_router(chat_router, prefix="/api")

# ================= HEALTH CHECK =================
@app.get("/health")
def health():
    return {"status": "ok", "message": "API Agri LLaVA fonctionne"}

@app.head("/health")
def health_head():
    return Response(content='{"status":"ok"}', media_type="application/json")

# ================= ROOT ENDPOINT =================
@app.get("/")
def root():
    return {
        "message": "Agri LLaVA API fonctionne",
        "frontend": "http://localhost:3000",
        "endpoints": {
            "chat": "/api/chat (POST)",
            "health": "/health (GET/HEAD)",
            "docs": "/docs",
            "test": "/api/test (GET)"
        }
    }

# ================= SI VOUS LANCEZ DIRECTEMENT =================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )