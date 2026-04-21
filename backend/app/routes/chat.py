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
        
        # Traitement agressif pour les grandes images
        try:
            # Ouvrir l'image
            img = Image.open(io.BytesIO(image_bytes))
            
            # Convertir en RGB (supprimer transparence)
            if img.mode in ('RGBA', 'P'):
                img = img.convert('RGB')
            
            # Récupérer la taille originale
            original_size = img.size
            original_bytes = len(image_bytes)
            
            # Redimensionner fortement (224x224 max - taille standard pour LLaVA)
            img.thumbnail((224, 224), Image.Resampling.LANCZOS)
            new_size = img.size
            
            # Compression forte
            buffer = io.BytesIO()
            img.save(buffer, format='JPEG', quality=50, optimize=True)
            image_bytes = buffer.getvalue()
            
            print(f"📥 Original: {original_size} ({original_bytes//1024} KB)")
            print(f"📥 Traitée: {new_size} ({len(image_bytes)//1024} KB)")
            
            # Encoder en base64
            image_base64 = base64.b64encode(image_bytes).decode('utf-8')
            
        except Exception as e:
            print(f"❌ Erreur traitement image: {str(e)}")
            return {
                "success": False,
                "response": f"Erreur lors du traitement de l'image: {str(e)[:100]}"
            }
        
        # Envoyer à LLaVA
        payload = {
            "model": MODEL_NAME,
            "prompt": prompt,
            "images": [image_base64],
            "stream": False,
            "options": {
                "num_predict": 128,  # Réponse plus courte = plus rapide
                "temperature": 0.7
            }
        }
        
        print(f"⏳ Envoi à Ollama... (patience, peut prendre jusqu'à 2 minutes)")
        
        # Envoyer avec timeout long
        try:
            response = requests.post(
                OLLAMA_URL,
                json=payload,
                timeout=180  # 3 minutes
            )
        except requests.exceptions.Timeout:
            print("❌ Timeout: LLaVA met trop de temps")
            return {
                "success": False,
                "response": "⚠️ L'analyse prend trop de temps. Essayez avec une image plus petite (moins de 500 KB) ou une question plus simple."
            }
        
        if response.status_code == 200:
            result = response.json()
            bot_response = result.get("response", "Pas de réponse")
            print(f"✅ Réponse reçue ({len(bot_response)} caractères)")
            return {
                "success": True,
                "response": bot_response
            }
        else:
            print(f"❌ Ollama erreur: {response.status_code}")
            print(f"📄 Réponse: {response.text[:200]}")
            return {
                "success": False,
                "response": f"Erreur LLaVA: {response.status_code}. Vérifiez qu'Ollama est lancé."
            }
            
    except Exception as e:
        print(f"❌ Erreur générale: {str(e)}")
        return {
            "success": False,
            "response": f"Erreur: {str(e)[:200]}"
        }