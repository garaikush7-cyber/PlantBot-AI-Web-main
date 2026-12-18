# 🌱 PlantBot AI: Professional Agricultural AI Platform

**PlantBot AI** is a complete, commercial-grade plant disease detection web application that combines computer vision deep learning for leaf image diagnosis with local **Ollama Gemma 3** generative AI for dynamic agronomic care advice.

---

## 🏗️ Architecture Overview

```
React Frontend (Vite + Tailwind + Framer Motion)
       │
       │ HTTP / REST API (http://localhost:8000)
       ▼
FastAPI Backend Middleware
       │
       ├── 📸 TensorFlow Plant Disease Classifier (MobileNetV2 / EfficientNetB0)
       │
       ├── 🗄️ SQLite Database (Users, Predictions, Diseases, Chat Messages)
       │
       └── 🤖 Ollama API Middleware (http://localhost:11434/api/chat)
               │
               ▼
            Gemma 3
```

---

## 🛠️ Technology Stack

- **Frontend**: React.js, Vite, JavaScript (JSX), Tailwind CSS v4, Framer Motion, Lucide React Icons, Axios, React Router v6, Recharts.
- **Backend**: Python 3.11+, FastAPI, Uvicorn, TensorFlow / Keras, Pillow / OpenCV, SQLAlchemy, SQLite, JWT Authentication (`passlib` + `bcrypt`).
- **Local Generative AI**: Ollama, Gemma 3 (`gemma3` model via local HTTP API at `http://localhost:11434`).

---

## ⚙️ Ollama Setup Guide

Before starting the backend, configure Ollama on your Windows machine:

1. **Download and Install Ollama** from [ollama.com](https://ollama.com)
2. **Verify Installation**:
   ```cmd
   ollama --version
   ```
3. **Pull the Gemma 3 Model**:
   ```cmd
   ollama pull gemma3
   ```
4. **Test the Model locally**:
   ```cmd
   ollama run gemma3
   ```
5. **Verify Endpoint**:
   Ensure Ollama is active on default port: `http://localhost:11434`

---

## 🚀 Installation & Running on Windows

### 1. Backend Setup

Open Command Prompt or PowerShell in `C:\Users\sayan\Desktop\Final year\PlantBot-AI\backend`:

```cmd
cd "C:\Users\sayan\Desktop\Final year\PlantBot-AI\backend"
```

Create virtual environment and activate:
```cmd
python -m venv venv
venv\Scripts\activate
```

Install backend dependencies:
```cmd
pip install -r requirements.txt
```

Initialize model architecture (Optional, auto-runs on boot):
```cmd
python init_model.py
```

Start the FastAPI server with Uvicorn:
```cmd
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

FastAPI server runs at: `http://localhost:8000` (Swagger docs available at `http://localhost:8000/docs`).

---

### 2. Frontend Setup

Open another Command Prompt or PowerShell in `C:\Users\sayan\Desktop\Final year\PlantBot-AI\frontend`:

```cmd
cd "C:\Users\sayan\Desktop\Final year\PlantBot-AI\frontend"
```

Install frontend packages:
```cmd
npm install
```

Start Vite dev server:
```cmd
npm run dev
```

React Web Application will open at: `http://localhost:5173`

---

## 📡 API Endpoints Reference

### Authentication
- `POST /auth/register` - Create user account (returns JWT token)
- `POST /auth/login` - Authenticate user credentials (returns JWT token)
- `GET /auth/me` - Fetch currently authenticated user profile

### Disease Detection Engine
- `POST /predict` - Upload leaf image (`multipart/form-data`) -> Runs TensorFlow classification + Ollama Gemma 3 explanation
- `GET /predictions` - Retrieve user prediction history
- `GET /predictions/{id}` - Fetch prediction detail
- `DELETE /predictions/{id}` - Remove prediction record

### AI Chatbot
- `POST /chat` - Send user message to Gemma 3 with conversation context
- `GET /chat/history` - Retrieve stored user chat messages

### Disease Knowledge Base & Analytics
- `GET /diseases` - Retrieve all supported plant disease profiles
- `GET /diseases/{id}` - Retrieve specific disease details
- `GET /dashboard/stats` - Fetch real-time disease distribution and scan metrics

---

## 🛡️ Privacy & Security Features
- **Zero Cloud LLM Requirement**: Runs 100% locally via Ollama. No OpenAI or Gemini API keys needed.
- **FastAPI Secure Middleware**: Ollama is NOT exposed directly to the React frontend.
- **JWT Password Protection**: Passwords stored using `bcrypt` salted hashes.
