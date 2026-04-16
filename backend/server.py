from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File
from fastapi.responses import PlainTextResponse, HTMLResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import json
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
import bcrypt
import requests
import httpx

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
    bot_name: str = ""
    icon_text: str = ""
    welcome_message: str = ""
    # Runtime
    runtime_url: str = ""
    bind_host: str = ""
    bind_port: str = ""
    allowed_domains: List[str] = []
    ai_provider: str = "placeholder"
    ai_model: str = ""
    custom_api_key: str = ""
    custom_api_endpoint: str = ""
    # Design
    accent_color: str = "#14746F"
    theme: str = "light"
    widget_position: str = "bottom-right"
    launcher_label: str = ""
    avatar_mode: str = "initials"
    avatar_url: str = ""
    avatar_filename: str = ""
    teaser_enabled: bool = True
    teaser_text: str = ""
    teaser_position: str = "left"
    teaser_animation: str = "fade"
    teaser_hide_when_open: bool = True
    border_radius: int = 24
    # Connectors - FAQ
    faqs: List[dict] = []
    # Connectors - Website
    website_url: str = ""
    # Connectors - REST API
    rest_api_url: str = ""
    rest_api_method: str = "GET"
    rest_api_token: str = ""
    rest_api_headers: str = "{}"
    # Target App Config
    target_app_name: str = ""
    target_app_domain: str = ""
    db_host: str = ""
    db_port: str = ""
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

    # Ollama uses its own HTTP path
    if provider == "ollama":
        try:
            endpoint = config.get("custom_api_endpoint", "")
            model = config.get("ai_model", "phi3.5")
            system_msg = await _build_system_message(config, user_message)
            return await _call_ollama(endpoint, model, system_msg, history, user_message)
        except Exception as e:
            logger.error(f"Ollama error: {e}")
            # Smart fallback: try OpenAI if Ollama fails
            if EMERGENT_KEY:
                try:
                    logger.info("Ollama failed, falling back to OpenAI...")
                    from emergentintegrations.llm.chat import LlmChat, UserMessage
                    system_msg = await _build_system_message(config, user_message)
                    chat = LlmChat(api_key=EMERGENT_KEY, session_id=f"fallback-{datetime.now(timezone.utc).strftime('%Y%m%d%H')}", system_message=system_msg)
                    chat.with_model("openai", "gpt-4o-mini")
                    response = await chat.send_message(UserMessage(text=user_message))
                    return f"{response}\n\n_[Ollama unavailable — answered via fallback AI]_"
                except Exception as fallback_err:
                    logger.error(f"Fallback AI also failed: {fallback_err}")
            if faq_answer:
                return faq_answer
            return f"Ollama connection failed ({e}). Check that server is running at {config.get('custom_api_endpoint', '?')} and model is available."

    # OpenAI / Anthropic / Gemini via Emergent
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        api_key = config.get("custom_api_key") or EMERGENT_KEY
        session_id = f"installer-{datetime.now(timezone.utc).strftime('%Y%m%d%H')}"

        system_msg = await _build_system_message(config, user_message)
        chat = LlmChat(api_key=api_key, session_id=session_id, system_message=system_msg)

        model = config.get("ai_model", "gpt-4o-mini")
        _select_model(chat, provider, model)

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


async def _build_system_message(config: dict, user_message: str = "") -> str:
    """Build system message from bot config, FAQs, crawled website, DB data, and uploaded docs."""
    parts = [f"You are {config.get('bot_name', 'Support Assistant')}."]
    if config.get("welcome_message"):
        parts.append(config["welcome_message"])

    faqs = config.get("faqs", [])
    if faqs:
        faq_text = "\n".join([f"Q: {f.get('question','')}\nA: {f.get('answer','')}" for f in faqs])
        parts.append(f"Use these FAQs:\n{faq_text}")

    # Crawl website if configured
    website_url = config.get("website_url", "")
    if website_url:
        crawled = await _crawl_website(website_url)
        if crawled:
            parts.append(f"Website content from {website_url}:\n{crawled[:8000]}")

    # Query target database if configured
    if config.get("db_host") and config.get("db_name") and config.get("search_table"):
        db_data = await _query_target_database(config, user_message)
        if db_data:
            parts.append(f"Database records from {config.get('search_table', 'table')}:\n{db_data[:5000]}")

    # Add uploaded file knowledge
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


# ==================== WEBSITE CRAWLING ====================
async def _crawl_website(url: str) -> str:
    """Crawl a website URL and extract text content. Returns extracted text."""
    if not url or not url.startswith("http"):
        return ""
    # Check cache first (valid for 1 hour)
    cached = await db.crawl_cache.find_one({"url": url}, {"_id": 0})
    if cached:
        cached_time = datetime.fromisoformat(cached["crawled_at"])
        age_hours = (datetime.now(timezone.utc) - cached_time).total_seconds() / 3600
        if age_hours < 1:
            return cached.get("text_content", "")

    try:
        from bs4 import BeautifulSoup
        async with httpx.AsyncClient(timeout=15, follow_redirects=True) as client:
            resp = await client.get(url, headers={"User-Agent": "ChatbotWidget/1.0"})
            resp.raise_for_status()

        soup = BeautifulSoup(resp.text, "html.parser")
        # Remove script/style/nav/footer
        for tag in soup(["script", "style", "nav", "footer", "header", "noscript", "iframe"]):
            tag.decompose()

        text = soup.get_text(separator="\n", strip=True)
        # Clean up excessive whitespace
        lines = [line.strip() for line in text.splitlines() if line.strip()]
        clean_text = "\n".join(lines)[:30000]

        # Cache the result
        await db.crawl_cache.update_one(
            {"url": url},
            {"$set": {"url": url, "text_content": clean_text, "crawled_at": datetime.now(timezone.utc).isoformat()}},
            upsert=True
        )
        logger.info(f"Crawled {url}: {len(clean_text)} chars")
        return clean_text
    except Exception as e:
        logger.error(f"Crawl error for {url}: {e}")
        return ""


class CrawlRequest(BaseModel):
    url: str

@api_router.post("/crawl")
async def crawl_url(req: CrawlRequest):
    """Manually trigger a website crawl and return extracted text."""
    text = await _crawl_website(req.url)
    if not text:
        raise HTTPException(status_code=400, detail="Failed to crawl URL or no content found")
    return {"url": req.url, "text_length": len(text), "preview": text[:500]}


# ==================== OLLAMA INTEGRATION ====================
async def _call_ollama(endpoint: str, model: str, system_msg: str, messages: list, user_message: str) -> str:
    """Call Ollama API directly via HTTP."""
    if not endpoint:
        raise ValueError("Ollama endpoint not configured. Set endpoint in Runtime > Ollama endpoint field.")

    ollama_url = endpoint.rstrip("/") + "/api/chat"
    ollama_messages = []

    if system_msg:
        ollama_messages.append({"role": "system", "content": system_msg})
    for m in messages[-6:]:
        ollama_messages.append({"role": m["role"], "content": m["content"]})
    ollama_messages.append({"role": "user", "content": user_message})

    payload = {
        "model": model or "phi3.5",
        "messages": ollama_messages,
        "stream": False
    }

    async with httpx.AsyncClient(timeout=15) as http_client:
        resp = await http_client.post(ollama_url, json=payload)
        resp.raise_for_status()
        data = resp.json()
        return data.get("message", {}).get("content", "No response from Ollama")


class OllamaTestRequest(BaseModel):
    endpoint: str = "http://10.10.10.24:11434"
    model: str = "phi3.5"

@api_router.post("/test-ollama")
async def test_ollama_connection(req: OllamaTestRequest):
    """Test Ollama server connectivity and model availability."""
    endpoint = req.endpoint.rstrip("/")
    results = {"endpoint": endpoint, "model": req.model, "checks": {}}

    # Check 1: Server reachable
    try:
        async with httpx.AsyncClient(timeout=5) as http_client:
            resp = await http_client.get(f"{endpoint}/api/tags")
            resp.raise_for_status()
            tags_data = resp.json()
            models = [m.get("name", "") for m in tags_data.get("models", [])]
            results["checks"]["server"] = {"status": "ok", "message": f"Server reachable. {len(models)} model(s) available."}
            results["available_models"] = models
    except httpx.ConnectError:
        results["checks"]["server"] = {"status": "error", "message": f"Cannot connect to {endpoint}. Ensure Ollama is running and the IP/port is correct."}
        return results
    except httpx.TimeoutException:
        results["checks"]["server"] = {"status": "error", "message": f"Connection timeout. Server at {endpoint} not responding."}
        return results
    except Exception as e:
        results["checks"]["server"] = {"status": "error", "message": f"Connection failed: {str(e)}"}
        return results

    # Check 2: Model exists
    model_found = any(req.model in m for m in models)
    if model_found:
        results["checks"]["model"] = {"status": "ok", "message": f"Model '{req.model}' is available."}
    else:
        results["checks"]["model"] = {"status": "warning", "message": f"Model '{req.model}' not found. Available: {', '.join(models[:5])}. You may need to run: ollama pull {req.model}"}

    # Check 3: Test chat generation
    try:
        test_response = await _call_ollama(endpoint, req.model, "", [], "Say hello in one word.")
        results["checks"]["generation"] = {"status": "ok", "message": f"Generation working. Test reply: {test_response[:100]}"}
    except Exception as e:
        results["checks"]["generation"] = {"status": "error", "message": f"Generation failed: {str(e)}"}

    return results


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

def _build_ai_status(ai_mode, config):
    if ai_mode == "placeholder":
        return {"status": "warning", "message": "Placeholder reply mode active. Configure AI provider in Runtime."}
    if ai_mode == "ollama":
        ep = config.get("custom_api_endpoint", "") if config else ""
        model = config.get("ai_model", "phi3.5") if config else "phi3.5"
        if not ep:
            return {"status": "warning", "message": "Ollama selected but no endpoint set."}
        return {"status": "ok", "message": f"Ollama: {ep} (model: {model}). Fallback to OpenAI if unavailable."}
    return {"status": "ok", "message": f"AI provider: {ai_mode}. Ready."}


# ==================== HEALTH CHECK ====================
@api_router.get("/health")
async def health_check():
    config = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    has_config = config is not None
    has_faq = has_config and len(config.get("faqs", [])) > 0
    has_url = has_config and bool(config.get("website_url"))
    ai_mode = config.get("ai_provider", "placeholder") if has_config else "placeholder"
    has_crawl = False
    if has_url:
        cached = await db.crawl_cache.find_one({"url": config.get("website_url")}, {"_id": 0})
        has_crawl = cached is not None and bool(cached.get("text_content"))

    return {
        "application_status": {"status": "ok", "message": "Control utility is running."},
        "widget_status": {"status": "ok" if (has_config and config.get("widget_key")) else "warning", "message": "Widget key and iframe runtime are available." if has_config else "Widget not configured."},
        "ai_provider": _build_ai_status(ai_mode, config),
        "connector_status": {"status": "ok" if (has_faq or has_url) else "warning", "message": ("Manual FAQ and connector layer are ready." + (" Website crawled." if has_crawl else "")) if (has_faq or has_url) else "No connectors configured."},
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

# ==================== WORDPRESS PLUGIN ZIP ====================
@api_router.get("/wordpress-plugin")
async def generate_wordpress_plugin():
    """Generate a WordPress plugin .zip that loads the chatbot widget."""
    config = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    if not config:
        raise HTTPException(status_code=400, detail="Bot not configured. Complete setup first.")

    widget_key = config.get("widget_key", "")
    runtime_url = config.get("runtime_url", "")
    bot_name = config.get("bot_name", "Chatbot Widget")
    safe_name = "".join(c if c.isalnum() else "_" for c in bot_name.lower()).strip("_") or "chatbot_widget"

    php_content = f'''<?php
/**
 * Plugin Name: {bot_name}
 * Description: AI Chatbot Widget powered by Chatbot Installer Utility
 * Version: 1.0.0
 * Author: Chatbot Widget Installer
 */

if (!defined('ABSPATH')) exit;

function {safe_name}_enqueue_widget() {{
    $widget_key = '{widget_key}';
    $runtime_url = '{runtime_url}';
    if (empty($widget_key)) return;

    wp_enqueue_script(
        '{safe_name}-widget',
        $runtime_url . '/api/widget.js',
        array(),
        '1.0.0',
        true
    );
    wp_script_add_data('{safe_name}-widget', 'data-widget-key', $widget_key);
}}
add_action('wp_enqueue_scripts', '{safe_name}_enqueue_widget');

function {safe_name}_add_widget_attr($tag, $handle) {{
    if ('{safe_name}-widget' !== $handle) return $tag;
    return str_replace(' src', ' data-widget-key="{widget_key}" src', $tag);
}}
add_filter('script_loader_tag', '{safe_name}_add_widget_attr', 10, 2);
?>'''

    readme_content = f'''=== {bot_name} ===
Contributors: chatbot-installer
Tags: chatbot, ai, widget, support
Requires at least: 5.0
Tested up to: 6.5
Stable tag: 1.0.0
License: MIT

== Description ==
This plugin adds the {bot_name} AI chatbot widget to your WordPress site.

== Installation ==
1. Upload the plugin folder to /wp-content/plugins/
2. Activate the plugin through the Plugins menu
3. The chatbot widget will appear on all pages

== Configuration ==
Widget Key: {widget_key}
Runtime URL: {runtime_url}
'''

    import zipfile
    zip_buffer = _io.BytesIO()
    with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zf:
        zf.writestr(f"{safe_name}/{safe_name}.php", php_content)
        zf.writestr(f"{safe_name}/readme.txt", readme_content)
    zip_buffer.seek(0)

    return Response(
        content=zip_buffer.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename={safe_name}.zip"}
    )


# ==================== CHROME EXTENSION ZIP ====================
@api_router.get("/chrome-extension")
async def generate_chrome_extension():
    """Generate a Chrome Extension .zip that injects the chatbot widget on configured domains."""
    config = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    if not config:
        raise HTTPException(status_code=400, detail="Bot not configured.")

    widget_key = config.get("widget_key", "")
    runtime_url = config.get("runtime_url", "") or "https://chatbot-install-hub.preview.emergentagent.com"
    bot_name = config.get("bot_name", "Chatbot Widget")
    domains = config.get("allowed_domains", [])
    # Build match patterns for domains
    match_patterns = []
    for d in domains:
        d = d.strip()
        if not d:
            continue
        if d.startswith("http"):
            match_patterns.append(d.rstrip("/") + "/*")
        else:
            match_patterns.append(f"https://{d}/*")
            match_patterns.append(f"http://{d}/*")
    if not match_patterns:
        match_patterns = ["<all_urls>"]

    manifest = json.dumps({
        "manifest_version": 3,
        "name": bot_name,
        "version": "1.0.0",
        "description": f"AI Chatbot Widget - {bot_name}",
        "permissions": ["activeTab", "storage"],
        "content_scripts": [{
            "matches": match_patterns,
            "js": ["content.js"],
            "run_at": "document_idle"
        }],
        "action": {
            "default_popup": "popup.html",
            "default_icon": "icon.png"
        },
        "icons": {"48": "icon.png", "128": "icon.png"}
    }, indent=2)

    content_js = f'''// {bot_name} - Chatbot Widget Injector
(function() {{
  if (window.__cw_ext_loaded) return;
  window.__cw_ext_loaded = true;

  // Check if extension is enabled
  chrome.storage.sync.get(['cw_enabled', 'cw_widget_key'], function(result) {{
    var enabled = result.cw_enabled !== false; // default enabled
    var widgetKey = result.cw_widget_key || '{widget_key}';
    if (!enabled || !widgetKey) return;

    var script = document.createElement('script');
    script.src = '{runtime_url}/api/widget.js';
    script.setAttribute('data-widget-key', widgetKey);
    script.async = true;
    document.head.appendChild(script);
  }});
}})();
'''

    popup_html = f'''<!DOCTYPE html>
<html>
<head>
  <style>
    body {{ width:280px; padding:16px; font-family:-apple-system,sans-serif; margin:0; }}
    h2 {{ font-size:16px; margin:0 0 12px; color:#111; }}
    .status {{ display:flex; align-items:center; gap:8px; margin-bottom:16px; padding:10px; background:#f5f5f5; border-radius:8px; }}
    .dot {{ width:8px; height:8px; border-radius:50%; }}
    .dot.on {{ background:#22c55e; }}
    .dot.off {{ background:#ef4444; }}
    label {{ font-size:12px; color:#666; display:block; margin-bottom:4px; }}
    input {{ width:100%; padding:8px; border:1px solid #ddd; border-radius:6px; font-size:12px; box-sizing:border-box; margin-bottom:12px; }}
    button {{ width:100%; padding:8px; border:none; border-radius:6px; cursor:pointer; font-size:13px; font-weight:500; }}
    .btn-primary {{ background:#14746F; color:white; }}
    .btn-danger {{ background:#ef4444; color:white; }}
    .info {{ font-size:10px; color:#999; margin-top:8px; }}
  </style>
</head>
<body>
  <h2>{bot_name}</h2>
  <div class="status">
    <div class="dot" id="statusDot"></div>
    <span id="statusText" style="font-size:13px;color:#333;"></span>
  </div>
  <label>Widget Key</label>
  <input type="text" id="widgetKey" value="{widget_key}" />
  <button class="btn-primary" id="toggleBtn"></button>
  <p class="info">The chatbot widget will appear on configured websites when enabled.</p>

  <script>
    var keyInput = document.getElementById('widgetKey');
    var toggleBtn = document.getElementById('toggleBtn');
    var dot = document.getElementById('statusDot');
    var statusText = document.getElementById('statusText');

    function updateUI(enabled) {{
      dot.className = 'dot ' + (enabled ? 'on' : 'off');
      statusText.textContent = enabled ? 'Active' : 'Disabled';
      toggleBtn.textContent = enabled ? 'Disable Widget' : 'Enable Widget';
      toggleBtn.className = enabled ? 'btn-danger' : 'btn-primary';
    }}

    chrome.storage.sync.get(['cw_enabled', 'cw_widget_key'], function(r) {{
      var enabled = r.cw_enabled !== false;
      keyInput.value = r.cw_widget_key || '{widget_key}';
      updateUI(enabled);
    }});

    toggleBtn.addEventListener('click', function() {{
      chrome.storage.sync.get(['cw_enabled'], function(r) {{
        var newState = r.cw_enabled === false;
        chrome.storage.sync.set({{ cw_enabled: newState, cw_widget_key: keyInput.value }});
        updateUI(newState);
      }});
    }});

    keyInput.addEventListener('change', function() {{
      chrome.storage.sync.set({{ cw_widget_key: keyInput.value }});
    }});
  </script>
</body>
</html>'''

    # Simple icon (48x48 green circle PNG)
    import base64
    icon_b64 = "iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAABHNCSVQICAgIfAhkiAAAAMBJREFUaIHt2DEKwCAQRdHx/peeLGBhI4QkZnT+K6y0uCAiIiIiIvLfbH3AxuSM6z6TOzqvA2atPgIgAAIgAAIgAAIgAAIg4N8BW/Pjm5Mzpge0egFV0ANafQ+o9T2g1gug1vcA4AwAgDMAAM4AADgDAOAMAIAzAADOAAA4AwDgDACAMwAAzgAAOAMA4AwAgDMAAO/+DqilB9T+/BhQ6wVQ63tAre8Btb4H1Poe0OoFUOsFUEtERERE5MceRhQwwypljFMAAAAASUVORK5CYII="
    icon_data = base64.b64decode(icon_b64)

    import zipfile
    zip_buffer = _io.BytesIO()
    with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("chatbot-widget-extension/manifest.json", manifest)
        zf.writestr("chatbot-widget-extension/content.js", content_js)
        zf.writestr("chatbot-widget-extension/popup.html", popup_html)
        zf.writestr("chatbot-widget-extension/icon.png", icon_data)
    zip_buffer.seek(0)

    return Response(
        content=zip_buffer.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": "attachment; filename=chatbot-widget-extension.zip"}
    )


# ==================== BOOKMARKLET ====================
@api_router.get("/bookmarklet")
async def get_bookmarklet():
    """Generate a bookmarklet URL that injects the chatbot widget."""
    config = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    if not config:
        raise HTTPException(status_code=400, detail="Bot not configured.")

    widget_key = config.get("widget_key", "")
    runtime_url = config.get("runtime_url", "") or "https://chatbot-install-hub.preview.emergentagent.com"

    bookmarklet_code = f"javascript:void((function(){{if(window.__cw_loaded)return;var s=document.createElement('script');s.src='{runtime_url}/api/widget.js';s.setAttribute('data-widget-key','{widget_key}');document.head.appendChild(s)}})())"

    return {
        "bookmarklet": bookmarklet_code,
        "instructions": "Drag this link to your bookmark bar. Click it on any page to activate the chatbot."
    }


# ==================== USERSCRIPT (TAMPERMONKEY/GREASEMONKEY) ====================
@api_router.get("/userscript")
async def get_userscript():
    """Generate a Tampermonkey/Greasemonkey userscript."""
    config = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    if not config:
        raise HTTPException(status_code=400, detail="Bot not configured.")

    widget_key = config.get("widget_key", "")
    runtime_url = config.get("runtime_url", "") or "https://chatbot-install-hub.preview.emergentagent.com"
    bot_name = config.get("bot_name", "Chatbot Widget")
    domains = config.get("allowed_domains", [])

    match_lines = []
    for d in domains:
        d = d.strip()
        if not d:
            continue
        if d.startswith("http"):
            match_lines.append(f"// @match        {d.rstrip('/')}/*")
        else:
            match_lines.append(f"// @match        https://{d}/*")
            match_lines.append(f"// @match        http://{d}/*")
    if not match_lines:
        match_lines = ["// @match        *://*/*"]

    script = f'''// ==UserScript==
// @name         {bot_name}
// @namespace    chatbot-widget
// @version      1.0.0
// @description  AI Chatbot Widget - {bot_name}
{chr(10).join(match_lines)}
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function() {{
    'use strict';
    if (window.__cw_loaded) return;
    var s = document.createElement('script');
    s.src = '{runtime_url}/api/widget.js';
    s.setAttribute('data-widget-key', '{widget_key}');
    s.async = true;
    document.head.appendChild(s);
}})();
'''

    return Response(
        content=script,
        media_type="text/javascript",
        headers={"Content-Disposition": f"attachment; filename={bot_name.replace(' ', '_')}.user.js"}
    )


# ==================== MARIADB EXTERNAL CONNECTOR ====================
async def _query_target_database(config: dict, search_term: str = "") -> str:
    """Query the target app's MariaDB/MySQL database for live data."""
    host = config.get("db_host", "")
    port_str = config.get("db_port", "3306")
    db_name_ext = config.get("db_name", "")
    user = config.get("db_user", "")
    password = config.get("db_password", "")
    table = config.get("search_table", "")
    column = config.get("search_column", "")

    if not all([host, db_name_ext, user, table]):
        return ""

    try:
        port = int(port_str) if port_str else 3306
    except ValueError:
        port = 3306

    try:
        import aiomysql
        conn = await aiomysql.connect(
            host=host, port=port, user=user, password=password,
            db=db_name_ext, connect_timeout=5
        )
        async with conn.cursor(aiomysql.DictCursor) as cur:
            if search_term and column:
                await cur.execute(
                    f"SELECT * FROM `{table}` WHERE `{column}` LIKE %s LIMIT 20",
                    (f"%{search_term}%",)
                )
            else:
                await cur.execute(f"SELECT * FROM `{table}` LIMIT 50")
            rows = await cur.fetchall()
        conn.close()

        if not rows:
            return ""
        # Convert rows to readable text
        lines = []
        for row in rows:
            parts = [f"{k}: {v}" for k, v in row.items() if v is not None]
            lines.append(" | ".join(parts))
        return "\n".join(lines)[:10000]
    except Exception as e:
        logger.error(f"MariaDB query error: {e}")
        return ""


class DBTestRequest(BaseModel):
    db_host: str
    db_port: str = "3306"
    db_name: str
    db_user: str
    db_password: str
    search_table: str = ""

@api_router.post("/test-db-connection")
async def test_db_connection(req: DBTestRequest):
    """Test connection to target app's MariaDB/MySQL database."""
    try:
        port = int(req.db_port) if req.db_port else 3306
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid port number")

    try:
        import aiomysql
        conn = await aiomysql.connect(
            host=req.db_host, port=port, user=req.db_user,
            password=req.db_password, db=req.db_name, connect_timeout=5
        )
        async with conn.cursor() as cur:
            await cur.execute("SELECT 1")
            tables_list = []
            if req.search_table:
                await cur.execute(f"SELECT COUNT(*) FROM `{req.search_table}`")
                count = (await cur.fetchone())[0]
                tables_list.append({"table": req.search_table, "row_count": count})
            else:
                await cur.execute("SHOW TABLES")
                tables = await cur.fetchall()
                for t in tables[:20]:
                    tables_list.append({"table": t[0]})
        conn.close()
        return {"status": "connected", "database": req.db_name, "tables": tables_list}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Connection failed: {str(e)}")


# ==================== ANALYTICS ====================
class AnalyticsEvent(BaseModel):
    widget_key: str
    event_type: str  # widget_opened, widget_closed, message_sent, response_received
    visitor_id: str = ""
    data: dict = {}

@api_router.post("/analytics/event")
async def record_analytics_event(event: AnalyticsEvent):
    """Record a widget analytics event."""
    doc = {
        "id": str(uuid.uuid4()),
        "widget_key": event.widget_key,
        "event_type": event.event_type,
        "visitor_id": event.visitor_id,
        "data": event.data,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.analytics_events.insert_one(doc)
    return {"recorded": True}

@api_router.get("/analytics/summary")
async def get_analytics_summary():
    """Get analytics summary for the dashboard."""
    config = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    widget_key = config.get("widget_key", "") if config else ""

    now = datetime.now(timezone.utc)
    today_str = now.strftime("%Y-%m-%d")

    # Totals
    total_opens = await db.analytics_events.count_documents({"widget_key": widget_key, "event_type": "widget_opened"})
    total_messages = await db.analytics_events.count_documents({"widget_key": widget_key, "event_type": "message_sent"})

    # Today's events
    today_opens = await db.analytics_events.count_documents({
        "widget_key": widget_key, "event_type": "widget_opened",
        "timestamp": {"$gte": today_str}
    })
    today_messages = await db.analytics_events.count_documents({
        "widget_key": widget_key, "event_type": "message_sent",
        "timestamp": {"$gte": today_str}
    })

    # Unique visitors
    visitors_pipeline = [
        {"$match": {"widget_key": widget_key, "visitor_id": {"$ne": ""}}},
        {"$group": {"_id": "$visitor_id"}},
        {"$count": "total"}
    ]
    visitors_result = await db.analytics_events.aggregate(visitors_pipeline).to_list(1)
    unique_visitors = visitors_result[0]["total"] if visitors_result else 0

    # Popular questions (last 100 messages)
    recent_msgs = await db.analytics_events.find(
        {"widget_key": widget_key, "event_type": "message_sent"},
        {"_id": 0, "data.message": 1}
    ).sort("timestamp", -1).to_list(100)
    questions = [m.get("data", {}).get("message", "") for m in recent_msgs if m.get("data", {}).get("message")]

    # Avg response time
    resp_events = await db.analytics_events.find(
        {"widget_key": widget_key, "event_type": "response_received", "data.response_ms": {"$exists": True}},
        {"_id": 0, "data.response_ms": 1}
    ).sort("timestamp", -1).to_list(100)
    response_times = [e.get("data", {}).get("response_ms", 0) for e in resp_events if e.get("data", {}).get("response_ms")]
    avg_response_ms = int(sum(response_times) / len(response_times)) if response_times else 0

    # Recent events timeline (last 20)
    recent = await db.analytics_events.find(
        {"widget_key": widget_key}, {"_id": 0}
    ).sort("timestamp", -1).to_list(20)

    return {
        "total_opens": total_opens,
        "total_messages": total_messages,
        "today_opens": today_opens,
        "today_messages": today_messages,
        "unique_visitors": unique_visitors,
        "avg_response_ms": avg_response_ms,
        "popular_questions": questions[:10],
        "recent_events": recent
    }


# ==================== REVERSE PROXY (AUTO-INJECTION) ====================
from urllib.parse import urljoin, urlparse, quote, unquote
import re as _re


@api_router.post("/proxy/activate")
async def activate_proxy():
    """Activate the reverse proxy for the configured target app domain."""
    config = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    if not config:
        raise HTTPException(status_code=400, detail="Bot not configured.")

    target_domain = config.get("target_app_domain", "") or config.get("website_url", "")
    if not target_domain:
        raise HTTPException(status_code=400, detail="No target domain configured.")

    widget_key = config.get("widget_key", "")
    runtime_url = config.get("runtime_url", "") or ""
    encoded_domain = quote(target_domain, safe="")

    return {
        "proxy_url": f"{runtime_url}/api/proxy/site/{encoded_domain}",
        "target_domain": target_domain,
        "widget_key": widget_key,
        "instructions": "Access your website through this proxy URL. The chatbot is automatically injected. It will NOT appear on login pages."
    }


@app.get("/api/proxy/site/{target_url:path}")
async def reverse_proxy(target_url: str, request: Request):
    """Reverse proxy: fetches target website and injects chatbot widget.js."""
    target = unquote(target_url)
    # Fix double-slash stripping by FastAPI path params
    if target.startswith("https:/") and not target.startswith("https://"):
        target = target.replace("https:/", "https://", 1)
    if target.startswith("http:/") and not target.startswith("http://"):
        target = target.replace("http:/", "http://", 1)
    if not target.startswith("http"):
        target = "https://" + target

    config = await db.setup_config.find_one({"type": "bot_config"}, {"_id": 0})
    widget_key = config.get("widget_key", "") if config else ""
    runtime_url = config.get("runtime_url", "") if config else ""

    query_string = str(request.query_params)
    if query_string:
        target += ("&" if "?" in target else "?") + query_string

    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=True, verify=False) as http_client:
            headers = {
                "User-Agent": request.headers.get("User-Agent", "ChatbotProxy/1.0"),
                "Accept": request.headers.get("Accept", "*/*"),
                "Accept-Language": request.headers.get("Accept-Language", "en"),
            }
            cookie_header = request.headers.get("Cookie", "")
            if cookie_header:
                headers["Cookie"] = cookie_header

            resp = await http_client.get(target, headers=headers)

        content_type = resp.headers.get("content-type", "text/html")

        if "text/html" not in content_type:
            return Response(content=resp.content, media_type=content_type, status_code=resp.status_code)

        html = resp.text
        parsed_target = urlparse(target)
        base_origin = f"{parsed_target.scheme}://{parsed_target.netloc}"

        base_tag = f'<base href="{base_origin}/" target="_self" />'
        html = _re.sub(r'(<head[^>]*>)', rf'\1{base_tag}', html, count=1, flags=_re.IGNORECASE)

        widget_injection = f'''
<script>
window.ChatbotWidgetConfig = {{ widgetKey: '{widget_key}', apiUrl: '{runtime_url}' }};
</script>
<script src="{runtime_url}/api/widget.js" async></script>
'''
        html = _re.sub(r'(</body>)', rf'{widget_injection}\1', html, count=1, flags=_re.IGNORECASE)
        if widget_injection not in html:
            html += widget_injection

        return HTMLResponse(content=html, status_code=resp.status_code)

    except Exception as e:
        logger.error(f"Proxy error for {target}: {e}")
        return HTMLResponse(
            content=f"<html><body><h2>Cannot load website</h2><p>{target}</p><p>{e}</p></body></html>",
            status_code=502
        )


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

# ==================== WIDGET.JS (EMBEDDABLE) ====================
WIDGET_JS_TEMPLATE = r"""
(function(){
  if (window.__cw_loaded) return;
  window.__cw_loaded = true;
  var WIDGET_KEY = document.currentScript?.getAttribute('data-widget-key') || '';
  var API_BASE = document.currentScript?.src?.replace(/\/api\/widget\.js.*/, '') || '';
  if (window.ChatbotWidgetConfig) {
    WIDGET_KEY = window.ChatbotWidgetConfig.widgetKey || WIDGET_KEY;
    API_BASE = window.ChatbotWidgetConfig.apiUrl || API_BASE;
  }
  if (!WIDGET_KEY) { console.error('ChatbotWidget: No widget key'); return; }

  var cfg = null, convId = null, visitorId = 'v-' + Math.random().toString(36).substr(2,9);
  var isOpen = false, container, launcher, chatWindow;

  function trackEvent(type, data) {
    try {
      fetch(API_BASE + '/api/analytics/event', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ widget_key: WIDGET_KEY, event_type: type, visitor_id: visitorId, data: data || {} })
      }).catch(function(){});
    } catch(e){}
  }

  function loadConfig() {
    return fetch(API_BASE + '/api/widget/config/' + WIDGET_KEY)
      .then(function(r){ return r.json(); })
      .then(function(d){ cfg = d; return d; })
      .catch(function(e){ console.error('ChatbotWidget: Config load failed', e); });
  }

  function checkAuth() {
    if (!cfg || !cfg.require_auth) return true;
    var method = cfg.auth_method || 'localStorage';
    var key = cfg.auth_key || '';
    if (!key) return true;
    if (method === 'localStorage') return !!localStorage.getItem(key);
    if (method === 'sessionStorage') return !!sessionStorage.getItem(key);
    if (method === 'cookie') return document.cookie.split(';').some(function(c){ return c.trim().startsWith(key + '='); });
    if (method === 'selector') return !!document.querySelector(key);
    return true;
  }

  function esc(s) { var d=document.createElement('div'); d.textContent=s; return d.innerHTML; }

  function isLoginPage() {
    // Detect login pages by URL patterns
    var path = window.location.pathname.toLowerCase();
    var loginPaths = ['/login', '/signin', '/sign-in', '/log-in', '/auth', '/authenticate', '/sso', '/cas/login'];
    for (var i = 0; i < loginPaths.length; i++) {
      if (path.indexOf(loginPaths[i]) !== -1) return true;
    }
    // Detect login pages by page title
    var title = (document.title || '').toLowerCase();
    if (title.indexOf('log in') !== -1 || title.indexOf('login') !== -1 || title.indexOf('sign in') !== -1) return true;
    // Detect login form (password input without many other fields)
    var pwInputs = document.querySelectorAll('input[type="password"]');
    var allInputs = document.querySelectorAll('input:not([type="hidden"])');
    if (pwInputs.length > 0 && allInputs.length <= 4) return true;
    return false;
  }

  function buildWidget() {
    if (!cfg) return;
    if (!checkAuth()) return;
    // Auto-detect and skip login pages
    if (isLoginPage()) { console.log('ChatbotWidget: Login page detected, widget hidden.'); return; }

    var accent = cfg.accent_color || '#14746F';
    var radius = (cfg.border_radius || 24) + 'px';
    var pos = cfg.widget_position || 'bottom-right';
    var posStyle = pos === 'bottom-left' ? 'left:20px;right:auto;' : 'right:20px;left:auto;';

    // Inject styles
    var style = document.createElement('style');
    style.textContent = [
      '#cw-container{position:fixed;bottom:20px;'+posStyle+'z-index:2147483647;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;}',
      '#cw-launcher{width:56px;height:56px;border-radius:50%;background:'+accent+';color:#fff;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.15);transition:transform .2s;float:'+(pos==='bottom-left'?'left':'right')+'}',
      '#cw-launcher:hover{transform:scale(1.05);}',
      '#cw-launcher svg{width:24px;height:24px;fill:#fff;}',
      '#cw-teaser{position:absolute;bottom:64px;'+( pos==='bottom-left'?'left:0':'right:0')+';background:#fff;border:1px solid #e4e4e7;padding:8px 14px;border-radius:20px;box-shadow:0 2px 8px rgba(0,0,0,0.08);font-size:13px;color:#333;white-space:nowrap;transition:opacity .3s;}',
      '#cw-window{display:none;width:360px;max-height:520px;background:#fff;border-radius:'+radius+';box-shadow:0 8px 30px rgba(0,0,0,0.12);border:1px solid #e4e4e7;overflow:hidden;margin-bottom:10px;flex-direction:column;}',
      '#cw-window.open{display:flex;}',
      '#cw-header{padding:14px 16px;color:#fff;display:flex;align-items:center;gap:10px;background:'+accent+';}',
      '#cw-avatar{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;}',
      '#cw-messages{flex:1;overflow-y:auto;padding:12px 14px;min-height:200px;max-height:340px;background:#fafafa;}',
      '.cw-msg{margin-bottom:8px;max-width:82%;clear:both;}',
      '.cw-msg-user{float:right;background:'+accent+';color:#fff;padding:8px 12px;border-radius:16px 16px 4px 16px;font-size:13px;line-height:1.4;}',
      '.cw-msg-bot{float:left;background:#fff;border:1px solid #e4e4e7;color:#222;padding:8px 12px;border-radius:16px 16px 16px 4px;font-size:13px;line-height:1.4;}',
      '.cw-msg-typing{float:left;background:#fff;border:1px solid #e4e4e7;color:#999;padding:8px 12px;border-radius:16px;font-size:13px;font-style:italic;}',
      '#cw-input-bar{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #e4e4e7;background:#fff;}',
      '#cw-input{flex:1;border:1px solid #e4e4e7;border-radius:20px;padding:8px 14px;font-size:13px;outline:none;position:relative;z-index:2147483647;}',
      '#cw-input:focus{border-color:'+accent+';}',
      '#cw-send{width:36px;height:36px;border-radius:50%;background:'+accent+';color:#fff;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;}',
      '#cw-send:disabled{opacity:0.5;cursor:default;}',
      '#cw-close{background:none;border:none;color:rgba(255,255,255,0.7);cursor:pointer;margin-left:auto;font-size:18px;padding:0 4px;}'
    ].join('\n');
    document.head.appendChild(style);

    container = document.createElement('div');
    container.id = 'cw-container';

    // Chat window
    chatWindow = document.createElement('div');
    chatWindow.id = 'cw-window';
    chatWindow.innerHTML = '<div id="cw-header">' +
      '<div id="cw-avatar">' + esc(cfg.icon_text || 'AI') + '</div>' +
      '<div><div style="font-size:14px;font-weight:600;">' + esc(cfg.bot_name || 'Assistant') + '</div>' +
      '<div style="font-size:11px;opacity:0.7;">Online</div></div>' +
      '<button id="cw-close">&times;</button></div>' +
      '<div id="cw-messages"></div>' +
      '<div id="cw-input-bar"><input id="cw-input" placeholder="Type a message..." />' +
      '<button id="cw-send" disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg></button></div>';
    container.appendChild(chatWindow);

    // Teaser
    if (cfg.teaser_enabled && cfg.teaser_text) {
      var teaser = document.createElement('div');
      teaser.id = 'cw-teaser';
      teaser.textContent = cfg.teaser_text;
      container.appendChild(teaser);
    }

    // Launcher
    launcher = document.createElement('button');
    launcher.id = 'cw-launcher';
    launcher.innerHTML = '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>';
    container.appendChild(launcher);

    document.body.appendChild(container);

    // Add welcome message
    if (cfg.welcome_message) {
      addMessage('bot', cfg.welcome_message);
    }

    // Events
    launcher.addEventListener('click', toggleChat);
    chatWindow.querySelector('#cw-close').addEventListener('click', toggleChat);
    var input = chatWindow.querySelector('#cw-input');
    var sendBtn = chatWindow.querySelector('#cw-send');
    input.addEventListener('input', function(){ sendBtn.disabled = !input.value.trim(); });
    input.addEventListener('keydown', function(e){ if(e.key==='Enter' && input.value.trim()) sendMessage(); });
    sendBtn.addEventListener('click', sendMessage);
  }

  function toggleChat() {
    isOpen = !isOpen;
    chatWindow.classList.toggle('open', isOpen);
    trackEvent(isOpen ? 'widget_opened' : 'widget_closed', {});
    var teaser = document.getElementById('cw-teaser');
    if (teaser && cfg.teaser_hide_when_open) teaser.style.display = isOpen ? 'none' : 'block';
  }

  function addMessage(role, text) {
    var msgs = document.getElementById('cw-messages');
    var div = document.createElement('div');
    div.className = 'cw-msg';
    var bubble = document.createElement('div');
    bubble.className = role === 'user' ? 'cw-msg-user' : 'cw-msg-bot';
    bubble.textContent = text;
    div.appendChild(bubble);
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
    return div;
  }

  function sendMessage() {
    var input = document.getElementById('cw-input');
    var text = input.value.trim();
    if (!text) return;
    input.value = '';
    document.getElementById('cw-send').disabled = true;

    addMessage('user', text);
    trackEvent('message_sent', { message: text });
    var sendStart = Date.now();
    var typing = document.createElement('div');
    typing.className = 'cw-msg';
    typing.innerHTML = '<div class="cw-msg-typing">Typing...</div>';
    document.getElementById('cw-messages').appendChild(typing);

    fetch(API_BASE + '/api/widget/chat/' + WIDGET_KEY, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ message: text, conversation_id: convId, visitor_id: visitorId })
    })
    .then(function(r){ return r.json(); })
    .then(function(d){
      typing.remove();
      convId = d.conversation_id;
      addMessage('bot', d.ai_message.content);
      trackEvent('response_received', { response_ms: Date.now() - sendStart });
    })
    .catch(function(e){
      typing.remove();
      addMessage('bot', 'Sorry, an error occurred. Please try again.');
      console.error('ChatbotWidget: Send failed', e);
    });
  }

  // Init
  loadConfig().then(buildWidget);
})();
"""

@app.get("/widget.js")
async def serve_widget_js():
    """Serve the embeddable widget JavaScript file."""
    return PlainTextResponse(content=WIDGET_JS_TEMPLATE, media_type="application/javascript")

@api_router.get("/widget.js")
async def serve_widget_js_api():
    """Also serve from /api/widget.js for convenience."""
    return PlainTextResponse(content=WIDGET_JS_TEMPLATE, media_type="application/javascript")

@api_router.get("/")
async def root():
    return {"message": "Chatbot Widget Installer API"}

app.include_router(api_router)
