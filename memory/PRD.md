# AI Chatbot Widget Installer - PRD

## Original Problem Statement
Build an AI ChatBot installer utility (like sobot.io/Tidio.com) that users can install on websites without code changes. No login/register. Direct activation with product key, 8-step setup wizard, control center with admin password.

## Architecture
- **Backend**: FastAPI + MongoDB + OpenAI (Emergent LLM Key) + Object Storage
- **Frontend**: React + Tailwind + Shadcn UI + Phosphor Icons + Framer Motion
- **Flow**: /activate → /setup (8 steps) → /control-center

## What's Been Implemented (2026-04-15)
1. Activation page (cyberpunk background, product key card)
2. 8-Step Setup Wizard with horizontal progress: Welcome, Admin, Identity, Runtime, Design, Connectors, Embed, Finish
3. Control Center with admin password gate + 5 tabs
4. Avatar upload (PNG/GIF) for chatbot profile
5. AI Chat with conversation memory (OpenAI/Anthropic/Gemini/Ollama/Placeholder)
6. Document upload with text extraction (PDF, DOCX, PPTX, TXT, CSV)
7. Manual FAQ connector, Website URL connector, REST API connector
8. Target App Database configuration (host/port/name/user/password/table/column)
9. Auth Gate (localStorage/sessionStorage/cookie/DOM selector)
10. Health check system (7 indicators)
11. Embed code generator (Script, WordPress, GTM)
12. Chat export (JSON/TXT/CSV)

## Code Quality Fixes Applied
- Extracted ControlCenter into sub-components (HealthMonitor, ChatPanel, ConversationList, FileManager)
- Replaced all empty catch blocks with error logging
- Fixed React hook dependencies
- Replaced array index keys with stable identifiers
- Eliminated nested ternary expressions
- Extracted backend helpers (_extract_text_from_file, _match_faq, _build_system_message, _select_model)
- Extracted health check helpers (_check_widget_status, _check_ai_provider, _check_config_validity)

## Prioritized Backlog
### P0 (Critical)
- [ ] Website URL crawling implementation
- [ ] Ollama integration (server 10.10.10.24)

### P1 (Important)
- [ ] widget.js embeddable script
- [ ] WordPress plugin .zip generation
- [ ] MariaDB external database connector

### P2 (Nice to have)
- [ ] Analytics dashboard
- [ ] Multi-bot support
