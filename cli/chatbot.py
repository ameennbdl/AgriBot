from fastapi import APIRouter, UploadFile, Form
from fastapi.responses import JSONResponse
import requests
import base64
from PIL import Image
import io

router = APIRouter(tags=["chat"])

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "llava"

@router.post("/chat")
async def chat(
    prompt: str = Form(...),
    image: UploadFile = Form(...)
):
    try:
        # Lire l'image
        image_bytes = await image.read()
        
        # === PRETRAITEMENT POUR ÉVITER LE CRASH ===
        # Ouvrir et réduire l'image
        img = Image.open(io.BytesIO(image_bytes))
        
        # Convertir en RGB (supprimer transparence)
        if img.mode in ('RGBA', 'P'):
            img = img.convert('RGB')
        
        # Réduire fortement la taille (max 300x300)
        img.thumbnail((300, 300), Image.Resampling.LANCZOS)
        
        # Compresser avec qualité basse
        buffer = io.BytesIO()
        img.save(buffer, format='JPEG', quality=50, optimize=True)
        image_bytes = buffer.getvalue()
        
        print(f"📥 Image traitée: {len(image_bytes)} bytes")
        print(f"📝 Prompt: {prompt}")
        
        # Encoder en base64
        image_base64 = base64.b64encode(image_bytes).decode('utf-8')
        
        # Envoyer à LLaVA
        payload = {
            "model": MODEL_NAME,
            "prompt": prompt,
            "images": [image_base64],
            "stream": False,
            "options": {
                "num_predict": 256  # Limiter la réponse
            }
        }
        
        response = requests.post(
            OLLAMA_URL,
            json=payload,
            timeout=60
        )
        
        if response.status_code == 200:
            result = response.json()
            return {
                "success": True,
                "response": result.get("response", "Pas de réponse")
            }
        else:
            return {
                "success": False,
                "response": f"Erreur LLaVA: {response.status_code}"
            }
            
    except Exception as e:
        print(f"❌ Erreur: {str(e)}")
        return {
            "success": False,
            "response": f"Erreur: {str(e)[:200]}"
        }