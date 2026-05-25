# ⚖️ First Chair — AI-Powered Legal Training Simulator

> *A flight simulator for lawyers.* Practice courtroom trials against AI agents powered by Gemma 4, with real-time voice interaction and annotated session replays.

## What Is First Chair?

First Chair lets law students and newly graduated lawyers practice high-stakes legal interactions before they face real clients, real witnesses, and real judges. It simulates full courtroom trials powered by Gemma 4 via Google AI Studio.

**The problem it solves:** Law school teaches doctrine, not performance. Moot court happens twice a year. Real trial experience as a junior associate is almost never. First Chair closes that gap.

## Architecture

```
┌─────────────────────────────────────────────┐
│              Next.js Frontend               │
│   Case Briefing → Courtroom → Debrief       │
│   Voice I/O via Web Speech API              │
└─────────────────┬───────────────────────────┘
                  │ REST API
┌─────────────────┴───────────────────────────┐
│          Express + LangGraph Backend         │
│                                              │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│   │  Judge    │  │ Witness  │  │ Opposing │  │
│   │  Agent    │  │  Agent   │  │ Counsel  │  │
│   └──────────┘  └──────────┘  └──────────┘  │
│              Gemma 4 26B (AI Studio)         │
└──────────────────────────────────────────────┘
```

- **Frontend:** Next.js 16 + React 19 + Tailwind CSS 4 + Framer Motion + shadcn/ui
- **Backend:** Express 5 + LangGraph.js state machine + Gemma 4 via `@langchain/google-genai`
- **Voice:** Web Speech API (STT) + Web Speech Synthesis (TTS) — zero external dependencies

## Quick Start

### Prerequisites
- Node.js 20+
- A [Google AI Studio](https://aistudio.google.com/) API key

### Setup

```bash
# Clone and install
git clone <repo-url> && cd Astraea
npm run install:all

# Add your API key
echo 'GOOGLE_API_KEY="your-key-here"' > .env

# Start both frontend and backend
npm run dev
```

- **Frontend:** http://localhost:3000
- **Backend:** http://localhost:3001

## Project Structure

```
Astraea/
├── backend/               # Express + LangGraph server
│   └── src/
│       ├── server.ts      # API routes (/api/generate-case, /api/chat, /api/health)
│       ├── llm.ts         # Model config & content helpers
│       └── graph/         # LangGraph courtroom state machine
│           ├── index.ts   # Graph compilation & edge routing
│           ├── state.ts   # TrialStateAnnotation (messages, characters, objections)
│           ├── routing.ts # Intent classifier (question vs objection)
│           └── nodes/     # Agent implementations
│               ├── judge.ts             # Rules on objections (FRE)
│               ├── opposing_counsel.ts  # Evaluates questions for objections
│               └── witness.ts           # Answers cross-examination in character
├── frontend/              # Next.js 16 app
│   ├── app/               # Pages & layout
│   ├── components/
│   │   ├── screens/       # Case Briefing, Courtroom, Debrief
│   │   └── ui/            # shadcn/ui components
│   ├── hooks/             # Speech recognition hook
│   └── lib/               # App context, TTS, utilities
├── description.md         # Full project specification
└── package.json           # Root orchestration scripts
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Server status + model config |
| `GET` | `/api/generate-case` | Generate a new trial scenario via LLM (with fallback) |
| `POST` | `/api/chat` | Send student message, receive AI agent response |

## Hackathon Context

- **Competition:** Gemma 4 Impact Challenge (Kaggle)
- **Track:** Future of Education
- **Deadline:** May 18, 2026

## License

MIT
