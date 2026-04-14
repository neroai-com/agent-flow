# AgentFlow

Visual AI Pipeline Builder — Build agents, connect them in pipelines, deploy repeatable workflows with granular control.

## Stack

- **Next.js 16** + React 19 + TypeScript
- **ReactFlow** — Visual node/edge canvas
- **Zustand** — Persistent state management
- **Tailwind CSS v4** — OKLCH design system with light/dark modes
- **LiteLLM** — Unified routing to 100+ LLM providers (OpenAI, Anthropic, Google, Mistral, Groq, DeepSeek, Ollama, Perplexity)

## Features

### Visual Pipeline Canvas
- Drag-and-drop node editor with 15+ node types
- 5 custom node renderers (Agent, Context, Gate, Loop, Output)
- Real-time status indicators (idle, running, success, error)
- Auto-connect with smooth animated edges

### 30+ Pre-built Agents
Research, Finance, Data, ML Models, Audio (ElevenLabs), Video (HeyGen), Content, Social Deploy, Planning, Code, Web Scraping — each with configurable fields and LLM model selection.

### Execution Engine
- Topological sort for DAG execution
- Loop support with break conditions and quality gates
- Context piping between nodes
- Streaming LLM responses
- Per-node run history with token/latency tracking

### Pipeline Templates
- Viral Video Creator (7-agent social media pipeline)
- Quant Trading Pipeline (8-agent finance pipeline)
- Landing Page Builder (6-agent dev pipeline)

## Getting Started

```bash
npm install
cp .env.example .env.local  # Add your API keys
npm run dev
```

### LiteLLM Setup (Recommended)

For multi-provider support, run a LiteLLM proxy:

```bash
pip install litellm
litellm --model openai/gpt-4o --port 4000
```

Then set `LITELLM_BASE_URL=http://localhost:4000` in `.env.local`.

### Direct API Keys (Fallback)

Without LiteLLM, set provider keys directly:

```
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
GOOGLE_API_KEY=AIza...
```

## Architecture

```
src/
├── app/
│   ├── api/llm/{complete,stream}/    # LLM proxy routes
│   ├── api/pipeline/run/             # Server-side pipeline execution
│   ├── canvas/[id]/                  # Visual pipeline editor
│   └── page.tsx                      # Dashboard
├── components/
│   ├── nodes/                        # 5 ReactFlow custom nodes
│   ├── panels/                       # Left, Right, Bottom, TopBar
│   └── pipeline-canvas.tsx           # Main canvas component
├── lib/
│   ├── agents.ts                     # 30+ agent definitions
│   ├── execution-engine.ts           # Pipeline executor with loop support
│   └── litellm.ts                    # LiteLLM client factory
├── store/
│   ├── canvas-store.ts               # Canvas state (Zustand)
│   └── workspace-store.ts            # Workspace persistence
└── types/
    └── canvas.ts                     # Full type system
```
