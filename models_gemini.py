import google.generativeai as genai

GOOGLE_API_KEY = "AIzaSyCwSvLc-2PHXhbIFLEVq2kE86WBsG9F7A0"

genai.configure(api_key=GOOGLE_API_KEY)

print("Fetching available models...")
try:
    for m in genai.list_models():
        if 'generateContent' in m.supported_generation_methods:
            print(f"- {m.name}")
except Exception as e:
    print(f"Error: {e}")