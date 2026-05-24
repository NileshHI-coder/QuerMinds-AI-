# QueryMind AI – Database Query Optimizer

An AI-powered web application that helps developers optimize SQL queries using **Groq AI (LLaMA 3.3)**.

---

## Features

- AI-powered SQL performance analysis
- Performance score out of 100
- Problem detection with severity levels (High / Medium / Low)
- Smart optimization suggestions
- Rewritten optimized SQL query
- Beginner-friendly explanations
- Copy & download report
- Query history (stored in localStorage)
- Dark / Light mode toggle
- Fully mobile responsive

---

## Tech Stack

| Layer     | Technology          |
|-----------|---------------------|
| Frontend  | HTML, CSS, JavaScript |
| Backend   | Python, Flask       |
| AI Model  | Groq API (LLaMA 3.3-70b) |
| Deployment| Render              |

---

## Folder Structure

```
QueryMind-AI/
├── static/
│   ├── style.css        # Dark glassmorphism UI
│   └── script.js        # Frontend logic
├── templates/
│   └── index.html       # Main dashboard UI
├── app.py               # Flask backend + Groq API
├── requirements.txt     # Python dependencies
├── render.yaml          # Render deployment config
└── README.md
```

---

## Local Setup

### Step 1 — Clone the Repository
```bash
git clone https://github.com/YOURUSERNAME/querymind-ai.git
cd querymind-ai
```

### Step 2 — Install Dependencies
```bash
pip install -r requirements.txt
```

### Step 3 — Get Free Groq API Key
1. Go to https://console.groq.com
2. Sign up for free (no credit card needed)
3. Click **API Keys → Create API Key**
4. Copy the key (starts with `gsk_...`)

### Step 4 — Create `.env` File
Create a `.env` file in the project root folder:
```
GROQ_API_KEY=gsk_your_actual_key_here
```
> ⚠️ Never upload `.env` to GitHub — it contains your secret key.

### Step 5 — Run the App
```bash
python app.py
```
Open your browser and go to:
```
http://localhost:5000
```

---

## Deployment on Render

1. Push your code to GitHub (**without** `.env`)
2. Go to https://render.com → Sign up free
3. Click **New → Web Service**
4. Connect your GitHub repository
5. Fill in settings:

| Field          | Value                          |
|----------------|--------------------------------|
| Runtime        | Python 3                       |
| Build Command  | `pip install -r requirements.txt` |
| Start Command  | `gunicorn app:app`             |
| Instance Type  | Free                           |

6. Add **Environment Variable** on Render:

| Key           | Value                    |
|---------------|--------------------------|
| `GROQ_API_KEY`| `gsk_your_actual_key`    |

7. Click **Create Web Service** — live in 2-5 minutes! 🚀

---

## API Endpoint

**POST** `/analyze`

Request:
```json
{ "query": "SELECT * FROM users WHERE id = 1" }
```

Response:
```json
{
  "performance_score": 72,
  "score_label": "Good",
  "problems": [...],
  "suggestions": [...],
  "optimized_query": "SELECT id, name FROM users WHERE id = 1",
  "explanation": "...",
  "query_type": "SELECT",
  "estimated_improvement": "~30% faster"
}
```

---

## Keyboard Shortcuts

| Shortcut          | Action         |
|-------------------|----------------|
| `Ctrl+Enter`      | Analyze query  |
| `Tab`             | Indent in editor |

---

## Important Notes

- `.env` file is **never uploaded to GitHub**
- API key is stored safely in environment variables
- On Render free tier, app sleeps after 15 min inactivity — first visit may take ~30 seconds to wake up

---

## License

MIT License — free to use and modify.

---

Made with by QueryMind AI