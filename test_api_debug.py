import requests

with open("data/test.jpeg", "rb") as f:
    response = requests.post(
        "http://localhost:8000/api/chat",
        files={"image": f},
        data={"prompt": "Décris cette image"}
    )
    
    print("Status code:", response.status_code)
    print("\nHeaders:", dict(response.headers))
    print("\nResponse JSON:")
    print(response.json())