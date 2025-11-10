from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import wikipedia
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
import re

# Flask app ko initialize karna
# templates aur static folder ko batana
app = Flask(__name__, template_folder='templates', static_folder='static')
CORS(app) # JavaScript ko is server se baat karne ki permission dena

# Tools ko setup karna
analyzer = SentimentIntensityAnalyzer()
wikipedia.set_lang("en") # English Wikipedia use karna

def clean_text(text):
    """Wikipedia text se faltu brackets ([1], [2]) aur headings (==History==) hatata hai."""
    text = re.sub(r'\[\d+\]', '', text) # [1], [2] etc.
    text = re.sub(r'==.*?==', '', text) # ==Heading==
    return text

# --- API Route 1: Website Dikhane ke liye (Home Page) ---
@app.route("/")
def home():
    """templates/index.html file ko render karta hai."""
    return render_template('index.html')

# --- API Route 2: Topic Search Karne ke liye ---
@app.route("/search", methods=['POST'])
def search_wikipedia():
    """JS se search term leta hai aur Wikipedia se results wapas bhejta hai."""
    try:
        data = request.get_json()
        search_term = data.get('topic')
        
        if not search_term:
            return jsonify({'error': 'No topic provided'}), 400
            
        search_results = wikipedia.search(search_term, results=5)
        
        # Search results ko JSON format mein JS ko wapas bhejna
        return jsonify({'results': search_results})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# --- API Route 3: Asli Analysis Karne ke liye ---
@app.route("/analyze", methods=['POST'])
def analyze_topic():
    """JS se chuna hua title leta hai, analyze karta hai, aur scores wapas bhejta hai."""
    try:
        data = request.get_json()
        chosen_title = data.get('title')
        
        if not chosen_title:
            return jsonify({'error': 'No title provided'}), 400

        # Wikipedia se page fetch karna
        page = wikipedia.page(chosen_title, auto_suggest=False)
        # Page ke text (sirf summary) ko saaf karna
        cleaned_text = clean_text(page.summary)
        # Sentiment analyze karna
        sentiment_scores = analyzer.polarity_scores(cleaned_text)
        
        # Final scores ko JSON format mein JS ko wapas bhejna
        return jsonify({'scores': sentiment_scores})
        
    except wikipedia.exceptions.DisambiguationError as e:
        # Agar topic ke kai matlab hon (e.g., "Apple" - fruit ya company)
        return jsonify({'error': 'DisambiguationError', 'options': e.options[:5]}), 400
    except wikipedia.exceptions.PageError:
        return jsonify({'error': 'PageError - Article not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Server ko run karne ke liye
if __name__ == "__main__":
    # debug=True ka matlab hai ki code change karne par server auto-restart hoga
    app.run(debug=True, port=5000)