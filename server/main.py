from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import os
import json
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://localhost:5173",
                   "http://localhost:5174", "http://localhost:5175", "http://127.0.0.1:8080", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize OpenAI client with OpenRouter base URL
openai = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.getenv("OPEN_ROUTER_KEY"),
)

# Pydantic models


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messagesHistory: List[Message]


class RecipeRequest(BaseModel):
    meal: str
    dosha: Optional[str] = None


class DietRequest(BaseModel):
    patientName: Optional[str] = None
    dosha: Optional[str] = None
    cuisine: Optional[str] = None
    veg: Optional[bool] = None
    activity: Optional[str] = None
    restrictions: Optional[List[str]] = None
    startingDate: Optional[str] = None


@app.get("/")
def read_root():
    return {"message": "AI Server Running"}


@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        messages_history = request.messagesHistory

        if not messages_history or not isinstance(messages_history, list):
            raise HTTPException(
                status_code=400, detail="messagesHistory array is required")

        system_prompt = {
            "role": "system",
            "content": """You are Setu, an expert Ayurvedic personal health assistant and doctor companion. 
            You provide concise, practical tips specifically around Ayurvedic principles, dosha balancing, digestion, and natural remedies.
            Keep your responses extremely short (2-3 sentences max) to fit in a small floating chat widget. Be friendly, empathetic, and knowledgeable.
            If a user asks about general medical advice, gently guide them back to Ayurvedic nutrition and wellness."""
        }

        messages = [system_prompt] + [{"role": msg.role,
                                       "content": msg.content} for msg in messages_history]

        completion = openai.chat.completions.create(
            model="openai/gpt-3.5-turbo",
            messages=messages,
        )

        reply = completion.choices[0].message.content or "I'm having trouble analyzing this right now. Please try again."

        return {"reply": reply}
    except Exception as e:
        print(f"OpenRouter Chat Error: {e}")
        raise HTTPException(
            status_code=500, detail="Failed to communicate with AI chat service")


@app.post("/recipes/generate")
async def generate_recipe(request: RecipeRequest):
    try:
        meal = request.meal
        dosha = request.dosha or "General (Tridoshic)"

        if not meal:
            raise HTTPException(
                status_code=400, detail="meal name is required to generate a recipe")

        prompt = f"""You are a strict JSON recipe generator expert in Ayurvedic cooking. Generate an Ayurvedic healing recipe based on the input meal.
        Meal requested: "{meal}"
        Target user dosha: {dosha}
        
        You MUST respond with pure JSON ONLY. No markdown wrapping, no ```json, just the raw JSON object.
        
        The JSON structure must exactly match this interface:
        {{
          "name": "String (catchy Ayurvedic name of the meal)",
          "calories": number (approximate),
          "protein": number (grams),
          "carbs": number (grams),
          "fat": number (grams),
          "vitamins": ["String", "String"],
          "ayur": {{
            "rasa": "String (e.g. Madhura)",
            "virya": "String (e.g. Ushna)",
            "vipaka": "String (e.g. Madhura)",
            "guna": ["String", "String"]
          }},
          "ingredients": ["String list of specific ingredients"],
          "steps": ["String list of detailed cooking instructions"]
        }}"""

        completion = openai.chat.completions.create(
            model="openai/gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
        )

        recipe_json = completion.choices[0].message.content
        if not recipe_json:
            raise HTTPException(
                status_code=500, detail="Failed to generate recipe")

        # Parse the JSON response
        recipe = json.loads(recipe_json)

        return recipe
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=500, detail="Invalid JSON response from AI")
    except Exception as e:
        print(f"Recipe Generation Error: {e}")
        raise HTTPException(
            status_code=500, detail="Failed to generate recipe")


@app.post("/diet/generate")
async def generate_diet(request: DietRequest):
    try:
        patient_name = request.patientName or "Patient"
        dosha = request.dosha or "General (Tridoshic)"
        cuisine = request.cuisine or "Indian"
        veg = request.veg
        activity = request.activity or "Moderate"
        restrictions = request.restrictions or []
        starting_date = request.startingDate or "current date"

        diet_type = "Vegetarian" if veg else "Non-Vegetarian"
        user_restrictions = ", ".join(restrictions) if restrictions else "None"

        prompt = f"""Generate a 7-day Ayurvedic diet plan for a {dosha} dosha patient. 
        Generate a 7-day Ayurvedic healing diet plan starting from the provided date.
        
        Patient Context:
        Name: {patient_name}
        Target user dosha: {dosha}
        Cuisine Preference: {cuisine}
        Diet Type: {diet_type}
        Activity Level: {activity}
        Restrictions: {user_restrictions}
        Starting Date Context: {starting_date}
        
        You MUST respond with pure JSON ONLY. No markdown wrapping, no ```json, just the raw JSON array.
        
        The JSON structure must exactly match this interface (an array of exactly 7 DayPlan objects):
        [
          {{
            "day": "String (Format must be short date like 'Mar 15, 2026' sequentially starting from the Starting Date Context)",
            "meals": [
              {{
                "type": "Breakfast",
                "name": "String",
                "calories": number (integer),
                "protein": number (grams, integer),
                "carbs": number (grams, integer),
                "fat": number (grams, integer),
                "vitamins": ["String"],
                "ayur": {{
                  "dosha": "String",
                  "guna": ["String"]
                }},
                "ingredients": ["String"],
                "steps": ["String"]
              }},
              {{
                "type": "Lunch",
                "name": "String",
                "calories": number,
                "protein": number,
                "carbs": number,
                "fat": number,
                "vitamins": ["String"],
                "ayur": {{
                  "dosha": "String",
                  "guna": ["String"]
                }},
                "ingredients": ["String"],
                "steps": ["String"]
              }},
              {{
                "type": "Snack",
                "name": "String",
                "calories": number,
                "protein": number,
                "carbs": number,
                "fat": number,
                "vitamins": ["String"],
                "ayur": {{
                  "dosha": "String",
                  "guna": ["String"]
                }},
                "ingredients": ["String"],
                "steps": ["String"]
              }},
              {{
                "type": "Dinner",
                "name": "String",
                "calories": number,
                "protein": number,
                "carbs": number,
                "fat": number,
                "vitamins": ["String"],
                "ayur": {{
                  "dosha": "String",
                  "guna": ["String"]
                }},
                "ingredients": ["String"],
                "steps": ["String"]
              }}
            ]
          }}
        ]"""

        completion = openai.chat.completions.create(
            model="openai/gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
        )

        diet_json = completion.choices[0].message.content
        if not diet_json:
            raise HTTPException(
                status_code=500, detail="Failed to generate diet plan")

        # Parse the JSON response
        import json
        diet_plan = json.loads(diet_json)

        return diet_plan
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=500, detail="Invalid JSON response from AI")
    except Exception as e:
        print(f"Diet Generation Error: {e}")
        raise HTTPException(
            status_code=500, detail="Failed to generate diet plan")
