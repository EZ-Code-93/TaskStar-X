from flask import jsonify
from config import app, db
import models

@app.route("/")
def index():
    return {"status": "Ship systems online"}, 200

if __name__ == "__main__":
    app.run(port=5555, debug=True)