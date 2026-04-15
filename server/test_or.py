import os
import httpx
import asyncio
from dotenv import load_dotenv

load_dotenv()
api_key = os.getenv("OPEN_ROUTER_KEY")

headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json"
}

async def test_model(model):
    data = {
        "model": model,
        "messages": [{"role": "user", "content": "Hi"}],
        "max_tokens": 10
    }
    async with httpx.AsyncClient() as client:
        r = await client.post("https://openrouter.ai/api/v1/chat/completions", headers=headers, json=data)
        print(f"Model: {model}, Status: {r.status_code}")
        if r.status_code != 200:
            print(r.text)

async def main():
    await test_model("google/gemini-2.0-flash-lite-preview-02-05:free")
    await test_model("google/gemini-2.5-flash-free")
    await test_model("meta-llama/llama-3.1-8b-instruct:free")
    await test_model("openai/gpt-4o-mini")

asyncio.run(main())
