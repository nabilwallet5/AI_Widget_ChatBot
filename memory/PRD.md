# AI Chatbot Widget Installer - PRD

## Original Problem Statement
Build an AI ChatBot installer utility (like sobot.io/Tidio.com) that users can install on their websites without touching code. No login/register - direct activation with product key, 8-step setup wizard, and control center protected by admin password.

## Architecture
- **Backend**: FastAPI + MongoDB + OpenAI (Emergent LLM Key) + Object Storage
- **Frontend**: React + Tailwind + Shadcn UI + Phosphor Icons + Framer Motion
- **Flow**: /activate → /setup (8 steps) → /control-center

## What's Been Implemented (2026-04-15)
1. Activation page with product key validation (dark cyberpunk background)
2. 8-Step Setup Wizard: Welcome, Admin, Identity, Runtime, Design, Connectors, Embed, Finish
3. Control Center with admin password login and 5 tabs: Status, Runtime, Connectors, Widget, Embed
4. AI Chat with conversation memory (OpenAI/Anthropic/Gemini/Ollama/Placeholder)
5. Document upload with text extraction (PDF, DOCX, PPTX, TXT, CSV)
6. Manual FAQ connector (checked first in reply pipeline)
7. Website URL connector configuration
8. REST API connector configuration
9. Target App Database configuration
10. Widget Placement & Auth Gate configuration
11. Health check system (7 indicators)
12. Embed code generation (Script, WordPress, GTM)
13. Chat export in JSON/TXT/CSV formats

## Prioritized Backlog
### P0 (Critical)
- [ ] Actual website crawling/scraping from URL connector
- [ ] Ollama integration for self-hosted AI (10.10.10.24)

### P1 (Important)
- [ ] Widget JavaScript file (widget.js) for embedding
- [ ] WordPress plugin .zip generation
- [ ] MariaDB external database connector (read from target app DB)
- [ ] Avatar image upload (PNG/GIF)

### P2 (Nice to have)
- [ ] Chat analytics dashboard
- [ ] Multi-bot support
- [ ] Custom CSS for widget
- [ ] Export as PDF report
