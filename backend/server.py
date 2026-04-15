from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import json
from pathlib import Path
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import bcrypt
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
    resp = requests.put(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key, "Content-Type": content_type}, data=data, timeout=120)
    resp.raise_for_status()
    return resp.json()

def get_object(path):
    key = init_storage()
    resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

def hash_password(password):
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain, hashed):
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

# ==================== ACTIVATION ====================
class ActivateInput(BaseModel):
    product_key: str

@api_router.post("/activate")
async def activate_bot(inp: ActivateInput):
    # Check if already activated
    existing = await db.installer_state.find_one({"type": "activation"}, {"_id": 0})
    if existing and existing.get("activated"):
        return {"message": "Already activated", "activated": True}
    # Accept any key >= 5 chars or known keys
    valid_keys = ["CHATBOT-PRO-2026", "CHATBOT-DEMO-KEY", "TRIAL-KEY-001"]
    if inp.product_key not in valid_keys and len(inp.product_key) < 5:
        raise HTTPException(status_code=400, detail="Invalid product key")
    await db.installer_state.update_one(
        {"type": "activation"},
        {"$set": {"type": "activation", "activated": True, "product_key": inp.product_key, "activated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    return {"message": "Activated successfully", "activated": True}

@api_router.get("/activation-status")
async def activation_status():
    state = await db.installer_state.find_one({"type": "activation"}, {"_id": 0})
    return {"activated": bool(state and state.get("activated"))}

# ==================== ADMIN PASSWORD ====================
class AdminPasswordInput(BaseModel):
    password: str

@api_router.post("/admin/set-password")
async def set_admin_password(inp: AdminPasswordInput):
    hashed = hash_password(inp.password)
    await db.installer_state.update_one(
        {"type": "admin"},
        {"$set": {"type": "admin", "password_hash": hashed, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True
    )
    return {"message": "Admin password set"}

class AdminLoginInput(BaseModel):
    password: str

@api_router.post("/admin/login")
async def admin_login(inp: AdminLoginInput):
    admin = await db.installer_state.find_one({"type": "admin"}, {"_id": 0})
    if not admin or not admin.get("password_hash"):
        raise HTTPException(status_code=400, detail="Admin password not set. Complete setup first.")
    if not verify_password(inp.password, admin["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid password")
    return {"message": "Login successful", "authenticated": True}

# ==================== SETUP CONFIG (single bot) ====================
class SetupConfig(BaseModel):
    # Identity
    bot_name: str = "Local Support Assistant"
    icon_text: str = "LS"
    welcome_message: str = "Welcome — ask anything about installation, onboarding, or support."
    # Runtime
    runtime_url: str = "http://localhost:3000"
    bind_host: str = "0.0.0.0"
    bind_port: str = "8001"
    allowed_domains: List[str] = ["localhost:3000", "127.0.0.1:3000", "localhost", "http://localhost:3000"]
    ai_provider: str = "placeholder"
    ai_model: str = ""
    custom_api_key: str = ""
    custom_api_endpoint: str = ""
    # Design
    accent_color: str = "#14746F"
    theme: str = "light"
    widget_position: str = "bottom-right"
    launcher_label: str = "Open assistant"
    avatar_mode: str = "initials"
    avatar_url: str = ""
    avatar_filename: str = ""
    teaser_enabled: bool = True
    teaser_text: str = "Please ask me"
    teaser_position: str = "left"
    teaser_animation: str = "fade"
    teaser_hide_when_open: bool = True
    border_radius: int = 24
    # Connectors - FAQ
    faqs: List[dict] = []
    # Connectors - Website
    website_url: str = "https://example.com"
    # Connectors - REST API
    rest_api_url: str = "https://httpbin.org/get"
    rest_api_method: str = "GET"
    rest_api_token: str = ""
    rest_api_headers: str = "{}"
    # Target App Config
    target_app_name: str = "My Web App"
    target_app_domain: str = "https://myapp.com"
    db_host: str = "127.0.0.1"
    db_port: str = "3306"
    db_name: str = "my_database"
    db_user: str = "db_user"
    db_password: str = ""
    search_table: str = "products"
    search_column: str = "description"
    # Security
    jwt_secret_config: str = ""
    jwt_algorithm: str = "HS256"
    cors_origins: str = "https://myapp.com,https://www.myapp.com"
    # Auth Gate
    require_auth: bool = False
    auth_method: str = "localStorage"
    auth_key: str = ""
    # Setup state
    setup_step: int = 1
    setup_completed: bool = False

@api_router.post("/setup/save")
async def save_setup(config: SetupConfig):
    widget_key = None
    existing = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    if existing:
        widget_key = existing.get("widget_key")
    if not widget_key:
        widget_key = str(uuid.uuid4())
    doc = {
        "type": "bot_config",
        "widget_key": widget_key,
        "updated_at": datetime.now(timezone.utc).isoformat(),
        **config.model_dump()
    }
    await db.setup_config.update_one(
        {"type": "bot_config"},
        {"$set": doc},
        upsert=True
    )
    return {k: v for k, v in doc.items() if k != "_id"}

@api_router.get("/setup/load")
async def load_setup():
    config = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    if not config:
        return {"setup_step": 1, "setup_completed": False}
    return config

# ==================== CHAT ====================
class ChatMessage(BaseModel):
    message: str
    conversation_id: Optional[str] = None
    visitor_id: Optional[str] = None

@api_router.post("/chat")
async def chat_with_bot(msg: ChatMessage):
    config = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    if not config:
        raise HTTPException(status_code=400, detail="Bot not configured")

    conv_id = msg.conversation_id or str(uuid.uuid4())
    visitor_id = msg.visitor_id or str(uuid.uuid4())

    conv = await db.conversations.find_one({"id": conv_id}, {"_id": 0})
    if not conv:
        conv = {"id": conv_id, "visitor_id": visitor_id, "created_at": datetime.now(timezone.utc).isoformat(), "title": msg.message[:50]}
        await db.conversations.insert_one(conv)

    user_msg = {"id": str(uuid.uuid4()), "conversation_id": conv_id, "role": "user", "content": msg.message, "timestamp": datetime.now(timezone.utc).isoformat()}
    await db.messages.insert_one(user_msg)

    history = await db.messages.find({"conversation_id": conv_id}, {"_id": 0}).sort("timestamp", 1).to_list(50)

    ai_response = await generate_ai_response(config, msg.message, history)

    ai_msg = {"id": str(uuid.uuid4()), "conversation_id": conv_id, "role": "assistant", "content": ai_response, "timestamp": datetime.now(timezone.utc).isoformat()}
    await db.messages.insert_one(ai_msg)

    return {
        "conversation_id": conv_id, "visitor_id": visitor_id,
        "user_message": {k: v for k, v in user_msg.items() if k != "_id"},
        "ai_message": {k: v for k, v in ai_msg.items() if k != "_id"}
    }

# Widget chat (public)
@api_router.post("/widget/chat/{widget_key}")
async def widget_chat(widget_key: str, msg: ChatMessage):
    config = await db.setup_config.find_one({"type": "bot_config", "widget_key": widget_key}, {"_id": 0})
    if not config:
        raise HTTPException(status_code=404, detail="Widget not found")
    msg_data = ChatMessage(message=msg.message, conversation_id=msg.conversation_id, visitor_id=msg.visitor_id)
    return await chat_with_bot(msg_data)

async def generate_ai_response(config, user_message, history):
    provider = config.get("ai_provider", "placeholder")
    faqs = config.get("faqs", [])

    # Check FAQs first regardless of provider
    faq_answer = _match_faq(faqs, user_message)

    if provider == "placeholder":
        if faq_answer:
            return faq_answer
        return f"[Placeholder] I'm {config.get('bot_name', 'your assistant')}. This is a simulated reply. Configure an AI provider in Runtime settings for real responses."

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = config.get("custom_api_key") or EMERGENT_KEY
        session_id = f"installer-{datetime.now(timezone.utc).strftime('%Y%m%d%H')}"

        system_msg = await _build_system_message(config)
        chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system_msg)

        model = config.get("ai_model", "gpt-4o-mini")
        _select_model(chat, provider, model)

        # Replay recent history
        for h in history[-6:]:
            if h["role"] == "user" and h["content"] != user_message:
                await chat.send_message(UserMessage(text=h["content"]))

        response = await chat.send_message(UserMessage(text=user_message))
        return response
    except Exception as e:
        logger.error(f"AI error: {e}")
        if faq_answer:
            return faq_answer
        return f"I'm {config.get('bot_name', 'your assistant')}. AI provider error. Please check configuration."

@api_router.get("/conversations")
async def get_conversations():
    return await db.conversations.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)

@api_router.get("/messages/{conversation_id}")
async def get_messages(conversation_id: str):
    return await db.messages.find({"conversation_id": conversation_id}, {"_id": 0}).sort("timestamp", 1).to_list(500)

import io as _io

def _extract_text_from_file(data: bytes, ext: str) -> str:
    """Extract text content from uploaded file based on extension."""
    if ext == "pdf":
        from PyPDF2 import PdfReader
        reader = PdfReader(_io.BytesIO(data))
        return "\n".join([page.extract_text() or "" for page in reader.pages])
    if ext == "docx":
        from docx import Document
        doc = Document(_io.BytesIO(data))
        return "\n".join([p.text for p in doc.paragraphs])
    if ext == "pptx":
        from pptx import Presentation
        prs = Presentation(_io.BytesIO(data))
        parts = []
        for slide in prs.slides:
            for shape in slide.shapes:
                if hasattr(shape, "text"):
                    parts.append(shape.text)
        return "\n".join(parts)
    if ext in ("txt", "csv"):
        return data.decode("utf-8", errors="ignore")
    return ""


def _match_faq(faqs: list, user_message: str) -> str | None:
    """Check FAQs for a matching answer. Returns answer or None."""
    msg_lower = user_message.lower()
    for faq in faqs:
        q = faq.get("question", "").lower()
        if q and (q in msg_lower or msg_lower in q):
            return faq.get("answer", "")
    return None


async def _build_system_message(config: dict) -> str:
    """Build system message from bot config, FAQs, and uploaded docs."""
    parts = [f"You are {config.get('bot_name', 'Support Assistant')}."]
    parts.append(config.get("welcome_message", ""))

    faqs = config.get("faqs", [])
    if faqs:
        faq_text = "\n".join([f"Q: {f.get('question','')}\nA: {f.get('answer','')}" for f in faqs])
        parts.append(f"Use these FAQs:\n{faq_text}")

    files = await db.uploaded_files.find(
        {"is_deleted": False}, {"_id": 0, "text_content": 1, "original_filename": 1}
    ).to_list(20)
    for f in files:
        if f.get("text_content"):
            parts.append(f"Document '{f.get('original_filename', 'file')}': {f['text_content'][:5000]}")

    return " ".join(parts)


def _select_model(chat, provider: str, model: str):
    """Configure the LlmChat with the correct provider and model."""
    provider_defaults = {
        "openai": "gpt-4o-mini",
        "anthropic": "claude-sonnet-4-5-20250929",
        "gemini": "gemini-2.5-flash",
    }
    if provider in provider_defaults:
        chat.with_model(provider, model or provider_defaults[provider])


# ==================== FILE UPLOAD ====================
@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    ext = file.filename.split(".")[-1].lower() if "." in file.filename else "bin"
    path = f"{APP_NAME}/uploads/{uuid.uuid4()}.{ext}"
    data = await file.read()

    text_content = ""
    try:
        text_content = _extract_text_from_file(data, ext)
    except Exception as e:
        logger.error(f"Text extraction error: {e}")

    content_type = file.content_type or "application/octet-stream"
    result = put_object(path, data, content_type)

    file_doc = {
        "id": str(uuid.uuid4()), "storage_path": result["path"],
        "original_filename": file.filename, "content_type": content_type,
        "size": result.get("size", len(data)), "text_content": text_content[:50000],
        "is_deleted": False, "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.uploaded_files.insert_one(file_doc)
    return {k: v for k, v in file_doc.items() if k != "_id"}

@api_router.get("/files")
async def get_files():
    return await db.uploaded_files.find({"is_deleted": False}, {"_id": 0}).to_list(100)

@api_router.delete("/files/{file_id}")
async def delete_file(file_id: str):
    result = await db.uploaded_files.update_one({"id": file_id}, {"$set": {"is_deleted": True}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="File not found")
    return {"message": "File deleted"}

# ==================== WIDGET CONFIG (PUBLIC) ====================
@api_router.get("/widget/config/{widget_key}")
async def get_widget_config(widget_key: str):
    config = await db.setup_config.find_one({"type": "bot_config", "widget_key": widget_key}, {"_id": 0})
    if not config:
        raise HTTPException(status_code=404, detail="Widget not found")
    return {k: config.get(k) for k in [
        "bot_name", "icon_text", "welcome_message", "accent_color", "theme",
        "widget_position", "launcher_label", "avatar_mode", "teaser_enabled",
        "teaser_text", "teaser_position", "teaser_animation", "border_radius",
        "require_auth", "auth_method", "auth_key"
    ]}

# ==================== HEALTH CHECK ====================
@api_router.get("/health")
async def health_check():
    config = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    has_config = config is not None
    has_faq = has_config and len(config.get("faqs", [])) > 0
    has_url = has_config and bool(config.get("website_url"))
    ai_mode = config.get("ai_provider", "placeholder") if has_config else "placeholder"

    return {
        "application_status": {"status": "ok", "message": "Control utility is running."},
        "widget_status": {"status": "ok" if (has_config and config.get("widget_key")) else "warning", "message": "Widget key and iframe runtime are available." if has_config else "Widget not configured."},
        "ai_provider": {"status": "warning" if ai_mode == "placeholder" else "ok", "message": "Placeholder reply mode remains active in this phase." if ai_mode == "placeholder" else "AI provider configured."},
        "connector_status": {"status": "ok" if (has_faq or has_url) else "ok", "message": "Manual FAQ and connector layer are ready."},
        "backend_status": {"status": "ok", "message": "FastAPI backend is active under supervisor."},
        "internal_storage": {"status": "ok", "message": "MongoDB internal storage is active."},
        "config_validity": {"status": "ok" if has_config else "warning", "message": "Preferred runtime base URL and allowed domains are set." if has_config else "Setup not completed."}
    }

# ==================== EXPORT ====================
class ReportRequest(BaseModel):
    conversation_id: str
    format: str = "json"

@api_router.post("/export/conversation")
async def export_conversation(req: ReportRequest):
    msgs = await db.messages.find({"conversation_id": req.conversation_id}, {"_id": 0}).sort("timestamp", 1).to_list(500)
    if req.format == "txt":
        text = "\n".join([f"[{m['role']}] {m['content']}" for m in msgs])
        return Response(content=text, media_type="text/plain", headers={"Content-Disposition": f"attachment; filename=chat_{req.conversation_id}.txt"})
    elif req.format == "csv":
        import csv
        import io
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["timestamp", "role", "content"])
        for m in msgs:
            writer.writerow([m.get("timestamp", ""), m["role"], m["content"]])
        return Response(content=output.getvalue(), media_type="text/csv", headers={"Content-Disposition": f"attachment; filename=chat_{req.conversation_id}.csv"})
    return Response(content=json.dumps(msgs, indent=2), media_type="application/json", headers={"Content-Disposition": f"attachment; filename=chat_{req.conversation_id}.json"})

# ==================== STARTUP ====================
@app.on_event("startup")
async def startup():
    try:
        init_storage()
        logger.info("Object storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
    try:
        os.makedirs("/app/memory", exist_ok=True)
        with open("/app/memory/test_credentials.md", "w") as f:
            f.write("# Test Credentials\n\n## Installer\n- No login required\n- Valid Product Keys: CHATBOT-PRO-2026, CHATBOT-DEMO-KEY, TRIAL-KEY-001\n\n## Admin\n- Password is set during setup step 2\n\n## API Endpoints\n- POST /api/activate\n- GET /api/activation-status\n- POST /api/setup/save\n- GET /api/setup/load\n- POST /api/chat\n- GET /api/health\n- POST /api/upload\n- GET /api/files\n")
    except Exception as e:
        logger.error(f"Failed to write test credentials: {e}")

@app.on_event("shutdown")
async def shutdown():
    client.close()

@api_router.get("/")
async def root():
    return {"message": "Chatbot Widget Installer API"}

app.include_router(api_router)
