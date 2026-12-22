# KANORA 2.0 — Deployment Guide

## 1. Live Cloud Deployment (Railway — Single Public HTTPS URL)
- **Live URL:** https://kanora-production.up.railway.app
- **Container:** Multi-stage `Dockerfile` (Node 20 builds React -> Python 3.12 + Tesseract OCR + PyMuPDF + FastAPI serves both `/` and `/api/*`).
- **Environment Variables (optional):** Set `GEMINI_API_KEY`, `GROQ_API_KEY`, or `OPENAI_API_KEY` in Railway service variables.

## 2. Local Offline Docker Profile (with Ollama)
```bash
docker compose --profile offline up --build -d
docker compose exec ollama ollama pull llama3.2
```
Open `http://127.0.0.1:8000`.
