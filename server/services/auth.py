from flask import request, session
from flask_restful import abort
from models import User
from config import app, db

# --- Auth Service ---
# Provides login checks and ownership checks so users can only reach their own data

# API routes that work without being logged in. Every other /api route requires a login.
PUBLIC_API_PATHS = {
    "/api/signup",
    "/api/login",
    "/api/logout",
    "/api/check_session",
    "/api/nasa/apod",  # Used as the login page backdrop
}


# Returns the logged-in user, or None if nobody is logged in
def get_current_user():
    user_id = session.get("user_id")
    return db.session.get(User, user_id) if user_id else None


# Runs before every request and blocks private API routes when nobody is logged in
@app.before_request
def require_login():
    if not request.path.startswith("/api/") or request.path in PUBLIC_API_PATHS:
        return None
    if not get_current_user():
        return {"error": "Please log in to continue."}, 401
    return None


# Fetches a mission, note, or journal entry only if it belongs to the logged-in user.
# Someone else's record gives the same 404 as a missing one, so ids can't be probed.
def get_owned_or_404(model, record_id):
    record = db.session.get(model, record_id)
    if not record or record.user_id != get_current_user().id:
        abort(404, error="Record not found.")
    return record


# Returns the logged-in user only if the id in the URL is their own
def get_self_or_404(user_id):
    user = get_current_user()
    if user.id != user_id:
        abort(404, error="Record not found.")
    return user