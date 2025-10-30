# Voice-Command-Agent

A voice-controlled AI agent that can execute commands on your computer using natural language. Built with React, TypeScript, and powered by OpenAI Whisper for speech recognition and Google Gemini for command parsing.

## Features

- 🎤 Voice-to-text transcription using OpenAI Whisper
- 🤖 Natural language command parsing with Google Gemini
- 🌐 Chrome browser control
- 🔍 Web search capabilities
- 💬 Real-time agent status updates

## Prerequisites

- Node.js (v16 or higher)
- OpenAI API key (for Whisper transcription)
- Google Gemini API key (for command parsing)

## Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/ozzy2438/Voice-Command-Agent.git
   cd Voice-Command-Agent
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   
   Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
   
   Then edit `.env` and add your API keys:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   API_KEY=your_gemini_api_key_here
   ```

4. **Run the app:**
   ```bash
   npm run dev
   ```

## Usage

1. Click the microphone button to start recording
2. Speak your command (e.g., "Open Chrome", "Search for weather")
3. The agent will transcribe your speech and execute the command
4. View the agent's status and responses in real-time

## Tech Stack

- **Frontend:** React, TypeScript
- **Build Tool:** Vite
- **AI Services:**
  - OpenAI Whisper (Speech-to-Text)
  - Google Gemini (Command Parsing)
- **Styling:** CSS

## Project Structure

```
voice-command-ai-agent/
├── components/          # React components
│   ├── AgentStatus.tsx  # Agent status display
│   ├── ChromeWindow.tsx # Chrome window simulation
│   ├── MicButton.tsx    # Microphone button
│   └── icons.tsx        # Icon components
├── hooks/               # Custom React hooks
│   └── useVoiceRecognition.ts
├── services/            # API services
│   ├── geminiService.ts # Gemini AI integration
│   └── openaiService.ts # OpenAI Whisper integration
├── types.ts             # TypeScript type definitions
└── App.tsx              # Main application component
```

## License

MIT
