# AI Chatbot Widget Installer - PRD

## Original Problem Statement
Build an AI ChatBot installer utility (like sobot.io/Tidio.com) that users can install on websites without code changes. Product key activation, 8-step setup wizard, control center with admin password.

## Architecture
- **Backend**: FastAPI + MongoDB + OpenAI (Emergent LLM Key) + Ollama + Object Storage + BeautifulSoup
- **Frontend**: React + Tailwind + Shadcn UI + Phosphor Icons + Framer Motion
- **Flow**: /activate → /setup (8 steps) → /control-center

## Implemented Features (2026-04-15)
1. Activation page with product key
2. 8-Step Setup Wizard (Welcome/Admin/Identity/Runtime/Design/Connectors/Embed/Finish)
3. Control Center with admin password + 5 tabs
4. **Widget.js** — Embeddable JS at /widget.js and /api/widget.js
5. **Ollama integration** — Direct HTTP to Ollama /api/chat endpoint (phi3.5 default)
6. **Website URL crawling** — BeautifulSoup + 1hr cache in MongoDB
7. AI Chat (OpenAI/Anthropic/Gemini/Ollama/Placeholder) with memory
8. Document upload + text extraction (PDF/DOCX/PPTX/TXT/CSV)
9. Manual FAQ connector, REST API connector
10. Target App Database configuration
11. Auth Gate (localStorage/sessionStorage/cookie/DOM selector)
12. Avatar upload (PNG/GIF)
13. Health checks (7 indicators + crawl status)
14. Embed code generator (Script/WordPress/GTM)
15. Chat export (JSON/TXT/CSV)

## Backlog
### P1
- [ ] WordPress plugin .zip generation
- [ ] MariaDB external database connector (read live data from target app DB)
- [ ] Widget preview page at /widget-preview
### P2
- [ ] Analytics dashboard
- [ ] Multi-bot support
