from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_socketio import SocketIO
from flask_caching import Cache


cache = Cache()
db = SQLAlchemy()
jwt = JWTManager()

# ✅ Socket.IO instance
socketio = SocketIO(
    cors_allowed_origins="*",
    async_mode="threading"  # or "gevent" or leave default
)