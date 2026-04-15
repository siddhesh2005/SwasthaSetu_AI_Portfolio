from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import os
import json
import re
import httpx
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://localhost:5173",
                   "http://localhost:5174", "http://localhost:5175", "http://127.0.0.1:8080", "http://localhost:8000", "http://localhost:3000"],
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
    patientId: Optional[str] = None


class RecipeRequest(BaseModel):
    meal: str
    dosha: Optional[str] = None


class BarcodeScanRequest(BaseModel):
    barcode: str
    patientId: Optional[str] = None


class ImageScanRequest(BaseModel):
    imageData: str  # Base64 encoded image
    patientId: Optional[str] = None


class DietRequest(BaseModel):
    patientName: Optional[str] = None
    dosha: Optional[str] = None
    cuisine: Optional[str] = None
    veg: bool = True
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
        patient_id = request.patientId

        if not messages_history or not isinstance(messages_history, list):
            raise HTTPException(
                status_code=400, detail="messagesHistory array is required")

        # Truncate history to avoid token bloat (last 10 messages)
        max_history = 10
        if len(messages_history) > max_history:
            messages_history = messages_history[-max_history:]

        system_prompt = {
            "role": "system",
            "content": """You are Setu, an empathetic Ayurvedic AI assistant. 
Use tools to log meals or fetch history. NEVER make up data.
If a barcode was scanned, acknowledge it.
Keep responses concise and professional.
"""
        }

        messages = [system_prompt] + [{"role": msg.role,
                                       "content": msg.content} for msg in messages_history]

        tools = [
            {
                "type": "function",
                "function": {
                    "name": "log_meal",
                    "description": "Logs a meal entry into the user's diet history database.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "foodName": {"type": "string", "description": "Name of the food item (e.g., 'Idli Sambar', 'Oats')"},
                            "mealType": {"type": "string", "enum": ["breakfast", "lunch", "dinner", "snack"], "description": "Type of meal"},
                            "quantity": {"type": "string", "description": "Quantity consumed (e.g., '1 plate', '100g')"},
                            "calories": {"type": "number", "description": "Estimated calorie count if known"},
                            "barcode": {"type": "string", "description": "Barcode string if the food was scanned"}
                        },
                        "required": ["foodName", "mealType"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "fetch_diet_history",
                    "description": "Retrieves the user's diet history logs from the last few days.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "days": {"type": "integer", "description": "Number of days of history to fetch (default: 3)"}
                        }
                    }
                }
            }
        ]

        model_name = "openai/gpt-4o-mini"

        # Agent loop to handle potential tool calls
        for _ in range(3):
            completion = openai.chat.completions.create(
                model=model_name,
                messages=messages,
                tools=tools,
                tool_choice="auto",
                max_tokens=800
            )

            response_message = completion.choices[0].message

            if response_message.tool_calls:
                messages.append(response_message)

                for tool_call in response_message.tool_calls:
                    function_name = tool_call.function.name
                    try:
                        args = json.loads(tool_call.function.arguments)
                    except:
                        args = {}

                    tool_result = ""
                    async with httpx.AsyncClient() as http_client:
                        try:
                            if function_name == "log_meal":
                                if patient_id and patient_id != "unknown":
                                    payload = {
                                        "patientId": patient_id,
                                        "foodName": args.get("foodName"),
                                        "mealType": args.get("mealType", "snack"),
                                        "quantity": args.get("quantity"),
                                        "nutrients": {"calories": args.get("calories")} if args.get("calories") else None,
                                        "barcode": args.get("barcode")
                                    }
                                    node_res = await http_client.post("http://localhost:8000/api/diet-history", json=payload)
                                    if node_res.status_code >= 400:
                                        tool_result = f"Error from backend: {node_res.text}"
                                    else:
                                        tool_result = f"Successfully logged meal. Result: {node_res.json()}"
                                else:
                                    tool_result = "Failed: user is not verified (patientId is missing). You MUST ask the user to re-login."

                            elif function_name == "fetch_diet_history":
                                if patient_id and patient_id != "unknown":
                                    node_res = await http_client.get(f"http://localhost:8000/api/diet-history/{patient_id}")
                                    if node_res.status_code >= 400:
                                        tool_result = f"Error fetching history: {node_res.text}"
                                    else:
                                        tool_result = f"History found: {json.dumps(node_res.json())}"
                                else:
                                    tool_result = "Failed: Patient identity missing."

                            else:
                                tool_result = f"Unknown tool: {function_name}"

                        except Exception as e:
                            tool_result = f"Technical Connection Error: {str(e)}"

                    messages.append({
                        "role": "tool",
                        "tool_call_id": tool_call.id,
                        "name": function_name,
                        "content": tool_result
                    })
                # Continue loop to get next AI response after tools
            else:
                # No more tools, return final message
                return {"reply": response_message.content or "I've processed your request. Is there anything else?"}

    except Exception as e:
        print(f"Chat Error: {e}")
        raise HTTPException(
            status_code=500, detail=f"Failed to process chat request: {str(e)}")


@app.post("/scan/barcode")
async def scan_barcode(request: BarcodeScanRequest):
    try:
        barcode = request.barcode
        patient_id = request.patientId

        if not barcode:
            raise HTTPException(status_code=400, detail="Barcode is required")

        # Use AI to analyze the barcode and get food information
        system_prompt = {
            "role": "system",
            "content": """You are an expert Ayurvedic nutritionist and food analyst.
When given a barcode, analyze it and provide detailed nutritional information.
Return a JSON object with the following structure:
{
  "foodName": "Name of the food item",
  "quantity": "Standard serving size (e.g., '100g', '1 cup')",
  "nutrients": {
    "calories": number,
    "protein": number (optional),
    "carbs": number (optional),
    "fat": number (optional)
  },
  "ingredients": ["list", "of", "ingredients"],
  "ayurvedicAnalysis": "Detailed Ayurvedic analysis including dosha effects, qualities, and recommendations",
  "isSafe": boolean (whether it's generally safe for Ayurvedic diet),
  "tags": ["Ayurvedic", "qualities", "like", "Warm", "Rasa: Madhura", "Light"]
}
Be accurate and provide real nutritional data based on common knowledge."""
        }

        messages = [
            system_prompt,
            {
                "role": "user",
                "content": f"Analyze this barcode: {barcode}. Provide detailed nutritional and Ayurvedic information."
            }
        ]

        completion = openai.chat.completions.create(
            model="openai/gpt-4o-mini",
            messages=messages,
            max_tokens=1000,
            temperature=0.3
        )

        response_content = completion.choices[0].message.content or "{}"

        # Try to parse JSON response
        try:
            # Clean the response to extract JSON
            json_match = re.search(r'\{.*\}', response_content, re.DOTALL)
            if json_match:
                food_data = json.loads(json_match.group())
            else:
                food_data = json.loads(response_content)
        except json.JSONDecodeError:
            # Fallback if AI doesn't return proper JSON
            food_data = {
                "foodName": "Unknown Food Item",
                "quantity": "100g",
                "nutrients": {"calories": 0},
                "ingredients": [],
                "ayurvedicAnalysis": "Unable to analyze this barcode. Please try again or enter manually.",
                "isSafe": False,
                "tags": []
            }

        return {
            "success": True,
            "barcode": barcode,
            "foodData": food_data
        }

    except Exception as e:
        print(f"Barcode Scan Error: {e}")
        error_message = str(e)

        # Handle OpenRouter API credit errors
        if "402" in error_message or "credits" in error_message.lower():
            raise HTTPException(
                status_code=402,
                detail="AI analysis service temporarily unavailable due to insufficient credits. Please try again later or contact support."
            )

        # Handle other API errors
        raise HTTPException(
            status_code=500,
            detail=f"Failed to analyze barcode: {error_message}"
        )


@app.post("/scan/image")
async def scan_image(request: ImageScanRequest):
    try:
        image_data = request.imageData
        patient_id = request.patientId

        if not image_data:
            raise HTTPException(
                status_code=400, detail="Image data is required")

        # Use AI vision to analyze the food image
        system_prompt = {
            "role": "system",
            "content": """You are an expert Ayurvedic nutritionist and food analyst.
When given an image of food, analyze it and provide detailed nutritional information.
Return a JSON object with the following structure:
{
  "foodName": "Name of the food item",
  "quantity": "Estimated serving size (e.g., '100g', '1 cup')",
  "nutrients": {
    "calories": number,
    "protein": number (optional),
    "carbs": number (optional),
    "fat": number (optional)
  },
  "ingredients": ["list", "of", "ingredients"],
  "ayurvedicAnalysis": "Detailed Ayurvedic analysis including dosha effects, qualities, and recommendations",
  "isSafe": boolean (whether it's generally safe for Ayurvedic diet),
  "tags": ["Ayurvedic", "qualities", "like", "Warm", "Rasa: Madhura", "Light"]
}
Be accurate and provide real nutritional data based on visual analysis."""
        }

        messages = [
            system_prompt,
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": "Analyze this food image and provide detailed nutritional and Ayurvedic information."
                    },
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/jpeg;base64,{image_data}"
                        }
                    }
                ]
            }
        ]

        completion = openai.chat.completions.create(
            model="openai/gpt-4o-mini",
            messages=messages,
            max_tokens=1000,
            temperature=0.3
        )

        response_content = completion.choices[0].message.content or "{}"

        # Try to parse JSON response
        try:
            # Clean the response to extract JSON
            json_match = re.search(r'\{.*\}', response_content, re.DOTALL)
            if json_match:
                food_data = json.loads(json_match.group())
            else:
                food_data = json.loads(response_content)
        except json.JSONDecodeError:
            # Fallback if AI doesn't return proper JSON
            food_data = {
                "foodName": "Unknown Food Item",
                "quantity": "100g",
                "nutrients": {"calories": 0},
                "ingredients": [],
                "ayurvedicAnalysis": "Unable to analyze this image. Please try again or enter manually.",
                "isSafe": False,
                "tags": []
            }

        return {
            "success": True,
            "foodData": food_data
        }

    except Exception as e:
        print(f"Image Scan Error: {e}")
        error_message = str(e)

        # Handle OpenRouter API credit errors
        if "402" in error_message or "credits" in error_message.lower():
            raise HTTPException(
                status_code=402,
                detail="AI analysis service temporarily unavailable due to insufficient credits. Please try again later or contact support."
            )

        # Handle other API errors
        raise HTTPException(
            status_code=500,
            detail=f"Failed to analyze image: {error_message}"
        )


def extract_json(text: str) -> Any:
    """Robustly extracts JSON from a string that may contain extra text."""
    text = text.strip()

    # Try finding the first '[' and last ']' for arrays
    array_match = re.search(r'(\[.*\])', text, re.DOTALL)
    if array_match:
        try:
            return json.loads(array_match.group(1))
        except:
            pass

    # Try finding the first '{' and last '}' for objects
    object_match = re.search(r'(\{.*\})', text, re.DOTALL)
    if object_match:
        try:
            return json.loads(object_match.group(1))
        except:
            pass

    # Fallback to direct parse
    return json.loads(text)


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
        
        You MUST respond with pure JSON ONLY.
        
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
            model="openai/gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=1500,
        )

        raw_content = completion.choices[0].message.content
        if not raw_content:
            raise HTTPException(
                status_code=500, detail="No response from AI")

        try:
            recipe = extract_json(raw_content)
            return recipe
        except Exception as parse_err:
            print(f"Recipe JSON Parse Error: {parse_err}")
            print(f"Raw Content: {raw_content}")
            raise HTTPException(
                status_code=500, detail="Invalid JSON response from AI")

    except HTTPException:
        raise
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

        prompt = f"""Generate a 7-day Ayurvedic diet plan as a MINIFIED JSON array (no extra spaces/newlines). 

Patient: {patient_name}, Dosha: {dosha}, Cuisine: {cuisine}, Diet: {diet_type}, Activity: {activity}, Restrictions: {user_restrictions}

Return a JSON array of 7 objects. Each object has "day" (string set to "Day 1", "Day 2", etc.) and "meals" (array of 4 objects).
Each meal: {{"type":"Breakfast|Lunch|Snack|Dinner","name":"short name","calories":int,"protein":int,"carbs":int,"fat":int,"vitamins":["A","C"],"ayur":{{"dosha":"String","rasa":"String","properties":["Prop1"]}}}}

IMPORTANT: Return ONLY the raw JSON array. Start with [ and end with ]. No markdown, no backticks, no text."""

        completion = openai.chat.completions.create(
            model="openai/gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=2500,
            temperature=0.3
        )

        raw_content = completion.choices[0].message.content
        if not raw_content:
            raise HTTPException(
                status_code=500, detail="Failed to generate diet plan")

        try:
            diet_plan = extract_json(raw_content)
            return diet_plan
        except Exception as parse_err:
            print(f"Diet JSON Parse Error: {parse_err}")
            print(f"Raw Content: {raw_content}")
            raise HTTPException(
                status_code=500, detail="Invalid JSON response from AI")

    except HTTPException:
        raise
    except Exception as e:
        print(f"Diet Generation Error: {e}")
        raise HTTPException(
            status_code=500, detail="Failed to generate diet plan")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=3000)
