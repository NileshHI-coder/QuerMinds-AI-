import os
import json
import re
import requests
from flask import Flask, request, jsonify, render_template

app = Flask(__name__)

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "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")
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
HEADERS = {
    "Authorization": f"Bearer {GROQ_API_KEY}",
    "Content-Type": "application/json"
}


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/analyze", methods=["POST"])
def analyze():
    data = request.get_json()
    if not data or "query" not in data:
        return jsonify({"error": "No SQL query provided"}), 400

    sql_query = data["query"].strip()
    if not sql_query:
        return jsonify({"error": "SQL query is empty"}), 400

    prompt = f"""You are an expert SQL performance engineer. Analyze this SQL query and return ONLY a valid JSON object. No markdown, no explanation, no extra text.

SQL Query: {sql_query}

Return exactly this JSON:
{{
  "performance_score": <integer 0-100>,
  "score_label": "<Poor|Fair|Good|Excellent>",
  "problems": [
    {{"severity": "<high|medium|low>", "title": "<short title>", "description": "<explanation>"}}
  ],
  "suggestions": [
    {{"icon": "<emoji>", "title": "<short title>", "detail": "<actionable detail>"}}
  ],
  "optimized_query": "<optimized SQL string>",
  "explanation": "<beginner-friendly explanation in 2-3 sentences>",
  "query_type": "<SELECT|INSERT|UPDATE|DELETE|OTHER>",
  "estimated_improvement": "<e.g. 40% faster>"
}}"""

    payload = {
        "model": "llama-3.3-70b-versatile",
        "messages": [
            {
                "role": "system",
                "content": "You are an expert SQL database performance engineer. Always respond with valid JSON only, no markdown or extra text."
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        "temperature": 0.1,
        "max_tokens": 1024
    }

    try:
        response = requests.post(GROQ_API_URL, headers=HEADERS, json=payload, timeout=30)

        if response.status_code == 401:
            return jsonify({"error": "Invalid Groq API key. Please check your key."}), 401

        if response.status_code != 200:
            return jsonify({"error": f"Groq API error {response.status_code}: {response.text[:200]}"}), 500

        result = response.json()
        raw = result["choices"][0]["message"]["content"].strip()

        # Clean markdown if present
        raw = re.sub(r"^```[a-z]*\n?", "", raw)
        raw = re.sub(r"\n?```$", "", raw)

        # Extract JSON object
        json_match = re.search(r'\{.*\}', raw, re.DOTALL)
        if json_match:
            raw = json_match.group()

        parsed = json.loads(raw)
        return jsonify(parsed)

    except json.JSONDecodeError as e:
        return jsonify({"error": f"Failed to parse AI response: {str(e)}", "raw": raw[:300]}), 500
    except requests.exceptions.Timeout:
        return jsonify({"error": "Request timed out. Please try again."}), 504
    except Exception as e:
        return jsonify({"error": f"AI analysis failed: {str(e)}"}), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)