# Go Tutor - Interactive Go AI Player & Strategic Coach

[![Live Demo](https://img.shields.io/badge/🎮_Play_Live_App-GitHub_Pages-amber?style=for-the-badge)](https://jsherman999.github.io/jgo_gemini_3.6_flash/)

An interactive Go (Weiqi / Baduk) playing and teaching web application built with **React**, **Vite**, **Express**, **GNU Go 3.8**, and **Multi-LLM Integration**.

👉 **Play live in your browser right now**: [https://jsherman999.github.io/jgo_gemini_3.6_flash/](https://jsherman999.github.io/jgo_gemini_3.6_flash/)

Featuring realistic **translucent glass stones**, a warm wood-grain board renderer, real-time tactical analysis, natural English strategy explanations, and interactive **play-ahead variation previews**.

---

## 🌟 Key Features

### 🎨 Translucent Glass Stones & Board UI
- **Realistic Glass Aesthetics**: Stones rendered on HTML5 Canvas featuring specular highlights, curved refraction rim light, caustic underglow, and soft drop shadows onto the wood board.
- **Dynamic Board Sizes**: Supports 19x19 (full), 13x13 (medium), and 9x9 (small) boards with star points (*Hoshi*) and column/row coordinate labels.
- **Optimistic UI**: Instant 0ms response time on stone placement.

### 🧠 Dual Go Backend (GNU Go 3.8 + JS Engine Fallback)
- **GNU Go 3.8 GTP Integration**: Natively connects to local GNU Go via Go Text Protocol (GTP) for move generation, territory estimation, and move candidate scoring.
- **Standalone JS Engine**: Built-in JavaScript Go engine for full rule enforcement (captures, suicide prevention, Ko rule) and offline in-browser gameplay.

### 🎓 Strategic AI Coach & Natural English Explanations
- **Move Suggestions**: Recommends top candidate moves on the board with color-coded badges.
- **Natural English Strategy**: Explains *why* a move is good in clear, conversational English (covering territory, influence, sente/gote, eye shape, and Go proverbs).
- **Custom Question Answering**: Ask the AI Coach specific questions about the board position (e.g. *"How do I defend my bottom group?"*).
- **Multi-LLM Support**: Supports **OpenAI (GPT-4o)**, **Anthropic (Claude 3.5)**, **Google Gemini (1.5 Flash)**, **OpenRouter**, and local **Ollama** (`http://localhost:11434`), alongside a built-in offline heuristic rule tutor.

### 🎬 Interactive Play-Ahead Variations
- **Visual Variation Tree**: Simulates 4–8 move continuation sequences.
- **Interactive Demo Controls**: Auto-play animation, step-by-step navigation buttons, step timeline chips, and step-specific tactical notes.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18+ and `npm` installed.
- **GNU Go (Optional, Recommended)**:
  - macOS: `brew install gnugo`
  - Linux: `sudo apt-get install gnugo`

### Installation & Running Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/jsherman999/jgo_gemini_3.6_flash.git
   cd jgo_gemini_3.6_flash
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the application (Backend + Frontend):
   ```bash
   npm run dev
   ```

4. Open your browser at:
   ```
   http://localhost:3000
   ```

---

## 🛠️ Architecture Overview

```
go_tutor/
├── server/
│   ├── gtpBridge.js      # Child process bridge to GNU Go via GTP protocol
│   ├── jsGoEngine.js     # Pure JS Go rules, captures, Ko & variation generator
│   ├── llmService.js     # Multi-LLM provider integration (OpenAI, Anthropic, Gemini, Ollama)
│   └── index.js          # Express API server (port 3001)
├── src/
│   ├── components/
│   │   ├── GoBoard.jsx        # HTML5 Canvas translucent glass stone renderer
│   │   ├── TutorPanel.jsx     # AI Coaching, natural English advice & question input
│   │   ├── PlayAheadDemo.jsx  # Animated step-by-step variation preview
│   │   ├── GameSidebar.jsx    # Move timeline, captured stones HUD & score estimator
│   │   ├── Header.jsx         # Game controls & board size / game mode selectors
│   │   └── SettingsModal.jsx # LLM provider & GNU Go path configuration modal
│   ├── App.jsx                # Main application state orchestration
│   └── main.jsx               # React entry point
├── package.json
└── vite.config.js
```

---

## 📄 License

MIT License. Free to use, modify, and distribute.
