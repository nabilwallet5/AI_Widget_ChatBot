# AI Chatbot Widget Installer - PRD

## Original Problem Statement
AI ChatBot installer utility (like sobot.io/Tidio.com) — plug-in widget for websites/apps without code changes. Product key activation, 8-step setup wizard, control center.

## Architecture
- Backend: FastAPI + MongoDB + OpenAI (Emergent) + Ollama + Object Storage + BeautifulSoup + aiomysql
- Frontend: React + Tailwind + Shadcn UI + Phosphor Icons + Framer Motion
- Flow: /activate → /setup (8 steps) → /control-center

## All Implemented Features
1. Activation page (product key)
2. 8-Step Setup Wizard (Welcome/Admin/Identity/Runtime/Design/Connectors/Embed/Finish)
3. Control Center with admin password + 6 tabs (Status/Runtime/Connectors/Widget/Embed/Analytics)
4. Widget.js embeddable script with analytics tracking
5. Widget Preview page (/widget-preview)
6. Ollama integration (direct HTTP to self-hosted server)
7. Website URL crawling (BeautifulSoup + 1hr cache)
8. MariaDB/MySQL external DB connector with test connection
9. WordPress plugin .zip generation
10. Analytics dashboard (opens, messages, visitors, response times, popular questions)
11. AI Chat with memory (OpenAI/Anthropic/Gemini/Ollama/Placeholder)
12. Document upload + text extraction (PDF/DOCX/PPTX/TXT/CSV/images)
13. Manual FAQ connector + REST API connector
14. Target App DB configuration (host/port/name/user/password/table/column)
15. Auth Gate (localStorage/sessionStorage/cookie/DOM selector)
16. Avatar upload (PNG/GIF)
17. Health checks (7 indicators)
18. Embed code generator (Script/WordPress/GTM)
19. Chat export (JSON/TXT/CSV)
