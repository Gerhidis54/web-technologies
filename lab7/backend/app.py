from flask import Flask, jsonify
from flask_cors import CORS
import json
from pathlib import Path

app = Flask(__name__)
CORS(app)

@app.route("/api/dishes", methods=["GET"])
def get_dishes():
    path = Path(__file__).parent / "dishes.json"
    with open(path, encoding="utf-8") as file:
        dishes = json.load(file)
    return jsonify(dishes)

if __name__ == "__main__":
    app.run(port=5000)