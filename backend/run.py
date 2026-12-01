from flask import Flask
from flask_cors import CORS

from app.routes.auth_routes import auth_bp
from app.routes.safety_score_routes import safety_bp
from app.routes.checkin_routes import checkin_bp
from app.routes.chatbot_routes import chatbot_bp
from app.routes.nearby_routes import nearby_bp
from app.routes.destination_routes import destination_bp

app = Flask(__name__)
CORS(app)

app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(safety_bp, url_prefix='/api/safety')
app.register_blueprint(checkin_bp, url_prefix='/api/checkin')
app.register_blueprint(chatbot_bp, url_prefix='/api/chatbot')
app.register_blueprint(nearby_bp, url_prefix='/api')
app.register_blueprint(destination_bp, url_prefix='/api/destination')

if __name__ == '__main__':
    app.run(debug=True, port=5000)
