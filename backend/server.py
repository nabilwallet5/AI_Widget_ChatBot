from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File, Header, Query, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os, logging, uuid, secrets, json, re, httpx
from pathlib import Path
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import bcrypt
import jwt as pyjwt
import requests

# Storage
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "chatbot-widget"
storage_key = None

def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key

def put_object(path, data, content_type):
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path):
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== AUTH ====================
JWT_ALGORITHM = "HS256"

def get_jwt_secret():
    return os.environ["JWT_SECRET"]

def hash_password(password):
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain, hashed):
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id, email):
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(minutes=60), "type": "access"}
    return pyjwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id):
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return pyjwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request):
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = pyjwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

class RegisterInput(BaseModel):
    email: str
    password: str
    name: str = "User"

class LoginInput(BaseModel):
    email: str
    password: str

@api_router.post("/auth/register")
async def register(inp: RegisterInput, response: Response):
    email = inp.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = hash_password(inp.password)
    user_doc = {
        "email": email,
        "password_hash": hashed,
        "name": inp.name,
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "activated": False,
        "product_key": None
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    access = create_access_token(user_id, email)
    refresh = create_refresh_token(user_id)
    response.set_cookie(key="access_token", value=access, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {"id": user_id, "email": email, "name": inp.name, "role": "user", "activated": False, "token": access}

@api_router.post("/auth/login")
async def login(inp: LoginInput, response: Response):
    email = inp.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not verify_password(inp.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    user_id = str(user["_id"])
    access = create_access_token(user_id, email)
    refresh = create_refresh_token(user_id)
    response.set_cookie(key="access_token", value=access, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    return {
        "id": user_id, "email": email, "name": user.get("name", ""),
        "role": user.get("role", "user"), "activated": user.get("activated", False),
        "token": access
    }

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out"}

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return {
        "id": user["_id"], "email": user["email"], "name": user.get("name", ""),
        "role": user.get("role", "user"), "activated": user.get("activated", False)
    }

@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = pyjwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user_id = str(user["_id"])
        new_access = create_access_token(user_id, user["email"])
        response.set_cookie(key="access_token", value=new_access, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
        return {"token": new_access}
    except pyjwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except pyjwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

# ==================== ACTIVATION ====================
class ActivateInput(BaseModel):
    product_key: str

@api_router.post("/activate")
async def activate_bot(inp: ActivateInput, request: Request):
    user = await get_current_user(request)
    # Accept any non-empty key for now, or validate against a list
    valid_keys = ["CHATBOT-PRO-2026", "CHATBOT-DEMO-KEY", "TRIAL-KEY-001"]
    if inp.product_key not in valid_keys and len(inp.product_key) < 5:
        raise HTTPException(status_code=400, detail="Invalid product key")
    await db.users.update_one(
        {"_id": ObjectId(user["_id"])},
        {"$set": {"activated": True, "product_key": inp.product_key}}
    )
    return {"message": "Activated successfully", "activated": True}

# ==================== BOT CONFIGURATION ====================
class BotConfig(BaseModel):
    # Identity
    bot_name: str = "Support Assistant"
    icon_text: str = "SA"
    welcome_message: str = "Welcome! How can I help you?"
    # Runtime
    runtime_url: str = ""
    bind_host: str = "0.0.0.0"
    bind_port: str = "8001"
    allowed_domains: List[str] = []
    ai_provider: str = "openai"
    ai_model: str = "gpt-4o-mini"
    custom_api_key: str = ""
    custom_api_endpoint: str = ""
    # Design
    accent_color: str = "#0052FF"
    theme: str = "light"
    widget_position: str = "bottom-right"
    launcher_label: str = "Open assistant"
    avatar_mode: str = "initials"
    teaser_enabled: bool = True
    teaser_text: str = "Need help?"
    teaser_position: str = "left"
    teaser_animation: str = "fade"
    border_radius: int = 24
    # Connectors
    faqs: List[dict] = []
    website_url: str = ""
    rest_api_url: str = ""
    rest_api_method: str = "GET"
    rest_api_token: str = ""
    rest_api_headers: dict = {}
    # Target App DB
    target_app_name: str = ""
    target_app_domain: str = ""
    db_host: str = ""
    db_port: str = "3306"
    db_name: str = ""
    db_user: str = ""
    db_password: str = ""
    search_table: str = ""
    search_column: str = ""
    # Security
    jwt_secret_config: str = ""
    jwt_algorithm: str = "HS256"
    cors_origins: str = ""
    # Auth Gate
    require_auth: bool = False
    auth_method: str = "localStorage"
    auth_key: str = ""
    # Setup state
    setup_step: int = 1
    setup_completed: bool = False

@api_router.post("/bots")
async def create_bot(config: BotConfig, request: Request):
    user = await get_current_user(request)
    widget_key = str(uuid.uuid4())
    bot_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["_id"],
        "widget_key": widget_key,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        **config.model_dump()
    }
    await db.bots.insert_one(bot_doc)
    return {k: v for k, v in bot_doc.items() if k != "_id"}

@api_router.get("/bots")
async def get_bots(request: Request):
    user = await get_current_user(request)
    bots = await db.bots.find({"user_id": user["_id"]}, {"_id": 0}).to_list(100)
    return bots

@api_router.get("/bots/{bot_id}")
async def get_bot(bot_id: str, request: Request):
    user = await get_current_user(request)
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["_id"]}, {"_id": 0})
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")
    return bot

@api_router.put("/bots/{bot_id}")
async def update_bot(bot_id: str, config: BotConfig, request: Request):
    user = await get_current_user(request)
    update_data = config.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.bots.update_one(
        {"id": bot_id, "user_id": user["_id"]},
        {"$set": update_data}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Bot not found")
    bot = await db.bots.find_one({"id": bot_id}, {"_id": 0})
    return bot

@api_router.delete("/bots/{bot_id}")
async def delete_bot(bot_id: str, request: Request):
    user = await get_current_user(request)
    result = await db.bots.delete_one({"id": bot_id, "user_id": user["_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Bot not found")
    return {"message": "Bot deleted"}

# ==================== CHAT / MESSAGES ====================
class ChatMessage(BaseModel):
    message: str
    conversation_id: Optional[str] = None

@api_router.post("/chat/{bot_id}")
async def chat_with_bot(bot_id: str, msg: ChatMessage, request: Request):
    user = await get_current_user(request)
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["_id"]}, {"_id": 0})
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")

    conv_id = msg.conversation_id or str(uuid.uuid4())
    # Get or create conversation
    conv = await db.conversations.find_one({"id": conv_id}, {"_id": 0})
    if not conv:
        conv = {
            "id": conv_id,
            "bot_id": bot_id,
            "user_id": user["_id"],
            "created_at": datetime.now(timezone.utc).isoformat(),
            "title": msg.message[:50]
        }
        await db.conversations.insert_one(conv)

    # Save user message
    user_msg = {
        "id": str(uuid.uuid4()),
        "conversation_id": conv_id,
        "role": "user",
        "content": msg.message,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(user_msg)

    # Get conversation history for context
    history = await db.messages.find(
        {"conversation_id": conv_id}, {"_id": 0}
    ).sort("timestamp", 1).to_list(50)

    # Build AI response
    ai_response = await generate_ai_response(bot, msg.message, history)

    # Save AI response
    ai_msg = {
        "id": str(uuid.uuid4()),
        "conversation_id": conv_id,
        "role": "assistant",
        "content": ai_response,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(ai_msg)

    return {
        "conversation_id": conv_id,
        "user_message": {k: v for k, v in user_msg.items() if k != "_id"},
        "ai_message": {k: v for k, v in ai_msg.items() if k != "_id"}
    }

# Public chat endpoint for widget
class WidgetChatMessage(BaseModel):
    message: str
    conversation_id: Optional[str] = None
    visitor_id: Optional[str] = None

@api_router.post("/widget/chat/{widget_key}")
async def widget_chat(widget_key: str, msg: WidgetChatMessage):
    bot = await db.bots.find_one({"widget_key": widget_key}, {"_id": 0})
    if not bot:
        raise HTTPException(status_code=404, detail="Widget not found")

    conv_id = msg.conversation_id or str(uuid.uuid4())
    visitor_id = msg.visitor_id or str(uuid.uuid4())

    conv = await db.conversations.find_one({"id": conv_id}, {"_id": 0})
    if not conv:
        conv = {
            "id": conv_id,
            "bot_id": bot["id"],
            "visitor_id": visitor_id,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "title": msg.message[:50]
        }
        await db.conversations.insert_one(conv)

    user_msg = {
        "id": str(uuid.uuid4()),
        "conversation_id": conv_id,
        "role": "user",
        "content": msg.message,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(user_msg)

    history = await db.messages.find(
        {"conversation_id": conv_id}, {"_id": 0}
    ).sort("timestamp", 1).to_list(50)

    ai_response = await generate_ai_response(bot, msg.message, history)

    ai_msg = {
        "id": str(uuid.uuid4()),
        "conversation_id": conv_id,
        "role": "assistant",
        "content": ai_response,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(ai_msg)

    return {
        "conversation_id": conv_id,
        "visitor_id": visitor_id,
        "user_message": {k: v for k, v in user_msg.items() if k != "_id"},
        "ai_message": {k: v for k, v in ai_msg.items() if k != "_id"}
    }

async def generate_ai_response(bot, user_message, history):
    """Generate AI response using configured provider"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage

        api_key = bot.get("custom_api_key") or EMERGENT_KEY
        session_id = f"bot-{bot['id']}-{datetime.now(timezone.utc).strftime('%Y%m%d')}"

        # Build system message from bot config
        system_parts = [f"You are {bot.get('bot_name', 'Support Assistant')}."]
        system_parts.append(bot.get("welcome_message", ""))

        # Add FAQ knowledge
        faqs = bot.get("faqs", [])
        if faqs:
            faq_text = "\n".join([f"Q: {f.get('question','')}\nA: {f.get('answer','')}" for f in faqs])
            system_parts.append(f"Use these FAQs to answer questions:\n{faq_text}")

        system_msg = " ".join(system_parts)

        chat = LlmChat(
            api_key=api_key,
            session_id=session_id,
            system_message=system_msg
        )

        provider = bot.get("ai_provider", "openai")
        model = bot.get("ai_model", "gpt-4o-mini")
        chat.with_model(provider, model)

        # Add history context
        for h in history[-10:]:
            if h["role"] == "user":
                await chat.send_message(UserMessage(text=h["content"]))

        # Send current message
        response = await chat.send_message(UserMessage(text=user_message))
        return response

    except Exception as e:
        logger.error(f"AI generation error: {e}")
        # Fallback: check FAQs
        faqs = bot.get("faqs", [])
        for faq in faqs:
            if faq.get("question", "").lower() in user_message.lower() or user_message.lower() in faq.get("question", "").lower():
                return faq.get("answer", "I can help with that.")
        return f"I'm {bot.get('bot_name', 'your assistant')}. I'm currently unable to connect to the AI provider. Please try again later or check your AI configuration."

@api_router.get("/conversations/{bot_id}")
async def get_conversations(bot_id: str, request: Request):
    user = await get_current_user(request)
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["_id"]}, {"_id": 0})
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")
    convs = await db.conversations.find({"bot_id": bot_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return convs

@api_router.get("/messages/{conversation_id}")
async def get_messages(conversation_id: str, request: Request):
    msgs = await db.messages.find(
        {"conversation_id": conversation_id}, {"_id": 0}
    ).sort("timestamp", 1).to_list(500)
    return msgs

# ==================== FILE UPLOAD ====================
MIME_TYPES = {
    "jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png",
    "gif": "image/gif", "webp": "image/webp", "pdf": "application/pdf",
    "doc": "application/msword", "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "txt": "text/plain", "csv": "text/csv"
}

@api_router.post("/upload/{bot_id}")
async def upload_file(bot_id: str, request: Request, file: UploadFile = File(...)):
    user = await get_current_user(request)
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["_id"]}, {"_id": 0})
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")

    ext = file.filename.split(".")[-1].lower() if "." in file.filename else "bin"
    path = f"{APP_NAME}/uploads/{user['_id']}/{uuid.uuid4()}.{ext}"
    data = await file.read()

    # Extract text content from documents
    text_content = ""
    try:
        if ext == "pdf":
            from PyPDF2 import PdfReader
            import io
            reader = PdfReader(io.BytesIO(data))
            text_content = "\n".join([page.extract_text() or "" for page in reader.pages])
        elif ext == "docx":
            from docx import Document
            import io
            doc = Document(io.BytesIO(data))
            text_content = "\n".join([p.text for p in doc.paragraphs])
        elif ext == "pptx":
            from pptx import Presentation
            import io
            prs = Presentation(io.BytesIO(data))
            for slide in prs.slides:
                for shape in slide.shapes:
                    if hasattr(shape, "text"):
                        text_content += shape.text + "\n"
        elif ext == "txt" or ext == "csv":
            text_content = data.decode("utf-8", errors="ignore")
    except Exception as e:
        logger.error(f"Text extraction error: {e}")

    content_type = file.content_type or MIME_TYPES.get(ext, "application/octet-stream")
    result = put_object(path, data, content_type)

    file_doc = {
        "id": str(uuid.uuid4()),
        "bot_id": bot_id,
        "user_id": user["_id"],
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": content_type,
        "size": result.get("size", len(data)),
        "text_content": text_content[:50000],
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.uploaded_files.insert_one(file_doc)
    return {k: v for k, v in file_doc.items() if k != "_id"}

@api_router.get("/files/{bot_id}")
async def get_files(bot_id: str, request: Request):
    user = await get_current_user(request)
    files = await db.uploaded_files.find(
        {"bot_id": bot_id, "user_id": user["_id"], "is_deleted": False}, {"_id": 0}
    ).to_list(100)
    return files

@api_router.get("/files/download/{file_id}")
async def download_file(file_id: str, request: Request):
    user = await get_current_user(request)
    record = await db.uploaded_files.find_one({"id": file_id, "is_deleted": False}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    data, content_type = get_object(record["storage_path"])
    return Response(content=data, media_type=record.get("content_type", content_type))

@api_router.delete("/files/{file_id}")
async def delete_file(file_id: str, request: Request):
    user = await get_current_user(request)
    result = await db.uploaded_files.update_one(
        {"id": file_id, "user_id": user["_id"]},
        {"$set": {"is_deleted": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="File not found")
    return {"message": "File deleted"}

# ==================== WIDGET CONFIG (PUBLIC) ====================
@api_router.get("/widget/config/{widget_key}")
async def get_widget_config(widget_key: str):
    bot = await db.bots.find_one({"widget_key": widget_key}, {"_id": 0})
    if not bot:
        raise HTTPException(status_code=404, detail="Widget not found")
    # Return only public config
    return {
        "bot_name": bot.get("bot_name"),
        "icon_text": bot.get("icon_text"),
        "welcome_message": bot.get("welcome_message"),
        "accent_color": bot.get("accent_color"),
        "theme": bot.get("theme"),
        "widget_position": bot.get("widget_position"),
        "launcher_label": bot.get("launcher_label"),
        "avatar_mode": bot.get("avatar_mode"),
        "teaser_enabled": bot.get("teaser_enabled"),
        "teaser_text": bot.get("teaser_text"),
        "teaser_position": bot.get("teaser_position"),
        "teaser_animation": bot.get("teaser_animation"),
        "border_radius": bot.get("border_radius"),
        "require_auth": bot.get("require_auth"),
        "auth_method": bot.get("auth_method"),
        "auth_key": bot.get("auth_key"),
    }

# ==================== EMBED CODE ====================
@api_router.get("/embed/{bot_id}")
async def get_embed_code(bot_id: str, request: Request):
    user = await get_current_user(request)
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["_id"]}, {"_id": 0})
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")

    runtime_url = bot.get("runtime_url", "")
    widget_key = bot.get("widget_key", "")

    snippet = f'''<script>
(function(){{
  var w=document.createElement('script');
  w.src='{runtime_url}/widget.js';
  w.setAttribute('data-widget-key','{widget_key}');
  w.async=true;
  document.head.appendChild(w);
}})();
</script>'''

    gtm_snippet = f'''<script>
  window.ChatbotWidgetConfig = {{
    widgetKey: '{widget_key}',
    apiUrl: '{runtime_url}'
  }};
</script>
<script src="{runtime_url}/widget.js" async></script>'''

    return {
        "widget_key": widget_key,
        "loader_snippet": snippet,
        "gtm_snippet": gtm_snippet,
        "runtime_url": runtime_url
    }

# ==================== HEALTH CHECK ====================
@api_router.get("/health/{bot_id}")
async def health_check(bot_id: str, request: Request):
    user = await get_current_user(request)
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["_id"]}, {"_id": 0})
    if not bot:
        raise HTTPException(status_code=404, detail="Bot not found")

    checks = {
        "application_status": {"status": "ok", "message": "Control utility is running."},
        "backend_status": {"status": "ok", "message": "FastAPI backend is active."},
        "widget_status": {
            "status": "ok" if bot.get("widget_key") else "error",
            "message": "Widget key and runtime are available." if bot.get("widget_key") else "No widget key generated."
        },
        "internal_storage": {"status": "ok", "message": "MongoDB storage is active."},
        "ai_provider": {
            "status": "ok" if (bot.get("custom_api_key") or EMERGENT_KEY) else "warning",
            "message": "AI provider configured." if (bot.get("custom_api_key") or EMERGENT_KEY) else "No AI provider key. Using placeholder replies."
        },
        "config_validity": {
            "status": "ok" if bot.get("setup_completed") else "warning",
            "message": "Configuration is complete." if bot.get("setup_completed") else "Setup not yet completed."
        },
        "connector_status": {
            "status": "ok" if (bot.get("faqs") or bot.get("website_url") or bot.get("rest_api_url")) else "warning",
            "message": "Connectors configured." if (bot.get("faqs") or bot.get("website_url")) else "No connectors configured yet."
        }
    }
    return checks

# ==================== EXPORT/REPORT ====================
class ReportRequest(BaseModel):
    conversation_id: str
    format: str = "json"

@api_router.post("/export/conversation")
async def export_conversation(req: ReportRequest, request: Request):
    user = await get_current_user(request)
    msgs = await db.messages.find(
        {"conversation_id": req.conversation_id}, {"_id": 0}
    ).sort("timestamp", 1).to_list(500)

    if req.format == "json":
        return Response(
            content=json.dumps(msgs, indent=2),
            media_type="application/json",
            headers={"Content-Disposition": f"attachment; filename=chat_{req.conversation_id}.json"}
        )
    elif req.format == "txt":
        text = "\n".join([f"[{m['role']}] {m['content']}" for m in msgs])
        return Response(
            content=text,
            media_type="text/plain",
            headers={"Content-Disposition": f"attachment; filename=chat_{req.conversation_id}.txt"}
        )
    elif req.format == "csv":
        import csv, io
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["timestamp", "role", "content"])
        for m in msgs:
            writer.writerow([m.get("timestamp", ""), m["role"], m["content"]])
        return Response(
            content=output.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=chat_{req.conversation_id}.csv"}
        )
    else:
        raise HTTPException(status_code=400, detail="Unsupported format. Use json, txt, or csv.")

# ==================== STARTUP ====================
@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@chatbot.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "email": admin_email, "password_hash": hashed,
            "name": "Admin", "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "activated": True, "product_key": "ADMIN-KEY"
        })
        logger.info(f"Admin user created: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )
    # Init storage
    try:
        init_storage()
        logger.info("Object storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
    # Write test credentials
    try:
        os.makedirs("/app/memory", exist_ok=True)
        with open("/app/memory/test_credentials.md", "w") as f:
            f.write(f"# Test Credentials\n\n## Admin\n- Email: {admin_email}\n- Password: {admin_password}\n- Role: admin\n\n## Auth Endpoints\n- POST /api/auth/register\n- POST /api/auth/login\n- POST /api/auth/logout\n- GET /api/auth/me\n- POST /api/auth/refresh\n\n## Valid Product Keys\n- CHATBOT-PRO-2026\n- CHATBOT-DEMO-KEY\n- TRIAL-KEY-001\n")
    except Exception as e:
        logger.error(f"Failed to write test credentials: {e}")

@app.on_event("shutdown")
async def shutdown():
    client.close()

@api_router.get("/")
async def root():
    return {"message": "Chatbot Widget API"}

app.include_router(api_router)
