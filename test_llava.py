import requests

# Tester LLaVA sans image
response = requests.post(
    "http://localhost:11434/api/generate",
    json={
        "model": "llava",
        "prompt": "List 3 common plant diseases",
        "stream": False
    }
)

print("=== RÉPONSE DE LLaVA ===\n")
print(response.json()["response"])