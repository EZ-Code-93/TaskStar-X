import os
import random
from werkzeug.utils import secure_filename
from flask import request, session
from flask_restful import Resource
from marshmallow import ValidationError
from datetime import datetime, timezone
from services.nasa_service import get_daily_apod
from services.ai_service import generate_ai_response
from services.prompt_builder import build_mission_analysis_prompt
from services.mini_games import MINI_GAME_CONFIG, rank_meets_requirement, get_leaderboard
from services.badges import check_and_award_badges
from services.auth import get_current_user, get_owned_or_404, get_self_or_404
from config import app, db, api
from models import User, Mission, Objective, Note, JournalEntry, Recipe, UserMiniGame
from schemas import (
    user_schema,
    mission_schema, missions_schema,
    objective_schema,
    note_schema, notes_schema,
    journal_schema, journals_schema,
    recipe_schema, recipes_schema,
    mini_game_schema, mini_games_schema,
)

# --- Upload Configuration ---
# Sets up the folder for storing uploaded avatar images and ensures it exists
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "static", "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# --- Routes ---
# Defines the main application routes and their handlers
@app.route("/")
def index():
    return {"status": "Ship systems online"}, 200

# --- Authentication & Profile Resources ---
class Signup(Resource):
    def post(self):
        data = request.get_json()
        if not data.get("username") or not data.get("password"):
            return {"error": "Username and password are required"}, 400
        if User.query.filter_by(username=data["username"]).first():
            return {"error": "Username already taken"}, 409

        user = User(
            username=data["username"],
            avatar_url=data.get("avatar_url", "icon:astronaut"),
        )
        user.password_hash = data["password"]
        db.session.add(user)
        db.session.flush()  # Gives the user an id and default stats before awarding badges
        check_and_award_badges(user)  # Every new explorer starts with the Cadet badge
        db.session.commit()

        session["user_id"] = user.id
        return user_schema.dump(user), 201

class Login(Resource):
    def post(self):
        data = request.get_json()
        user = User.query.filter_by(username=data.get("username")).first()
        if not user or not user.authenticate(data.get("password", "")):
            return {"error": "Invalid credentials"}, 401

        # Catch up on any badges the user qualifies for but doesn't have yet
        check_and_award_badges(user)
        db.session.commit()

        session["user_id"] = user.id
        return user_schema.dump(user), 200

class Logout(Resource):
    def delete(self):
        session.pop("user_id", None)
        return {}, 204

class CheckSession(Resource):
    def get(self):
        user_id = session.get("user_id")
        if not user_id:
            return {"error": "Not logged in"}, 401
        user = db.session.get(User, user_id)
        if not user:
            return {"error": "User not found"}, 404
        return user_schema.dump(user), 200

class UserProfile(Resource):
    def patch(self, id):
        user = get_self_or_404(id)
        data = request.get_json()
        if "avatar_url" in data:
            user.avatar_url = data["avatar_url"]
        if "username" in data and data["username"]:
            user.username = data["username"]
        db.session.commit()
        return user_schema.dump(user), 200

class AvatarUpload(Resource):
    def post(self, id):
        user = get_self_or_404(id)
        if "avatar_file" not in request.files:
            return {"error": "No image file provided"}, 400

        file = request.files["avatar_file"]
        if not file or file.filename == "":
            return {"error": "Empty filename"}, 400

        filename = secure_filename(f"user_{user.id}_{file.filename}")
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        file.save(filepath)

        user.avatar_url = f"/static/uploads/{filename}"
        db.session.commit()
        return user_schema.dump(user), 200

# --- Planetary Travel Resource ---
class PlanetaryTravel(Resource):
    def post(self):
        user = get_current_user()

        if user.current_fuel < 5.0:
            return {"error": "Insufficient fuel cells. 5.0 fuel cells required for jump."}, 400

        user.current_fuel -= 5.0
        # Pick a different planet index from 1 to 50
        available_planets = [i for i in range(1, 51) if i != user.current_planet_index]
        user.current_planet_index = random.choice(available_planets)
        user.planets_visited += 1

        check_and_award_badges(user)
        db.session.commit()
        return user_schema.dump(user), 200

# --- Missions CRUD ---
class MissionsResource(Resource):
    def get(self):
        user = get_current_user()
        records = Mission.query.filter_by(user_id=user.id).all()
        return missions_schema.dump(records), 200

    def post(self):
        try:
            data = mission_schema.load(request.get_json())
        except ValidationError as err:
            return {"errors": err.messages}, 400

        data["user_id"] = get_current_user().id  # Never trust the id sent by the browser
        mission = Mission(**data)
        db.session.add(mission)
        db.session.commit()
        return mission_schema.dump(mission), 201

class MissionByIdResource(Resource):
    def patch(self, id):
        mission = get_owned_or_404(Mission, id)
        try:
            data = mission_schema.load(request.get_json(), partial=True)
        except ValidationError as err:
            return {"errors": err.messages}, 400

        if data.get("is_completed") and any(not obj.is_completed for obj in mission.objectives):
            return {"error": "All objectives must be completed before completing this mission."}, 400

        if data.get("is_completed") and not mission.is_completed:
            mission.completed_at = datetime.now(timezone.utc)

        data.pop("user_id", None)  # Ownership can't be changed
        for key, value in data.items():
            setattr(mission, key, value)

        # Award +2.5 fuel cells once when mission is completed
        if mission.is_completed and not mission.reward_claimed:
            mission.reward_claimed = True
            user = mission.user
            user.current_fuel += 2.5
            user.lifetime_fuel += 2.5
            user.missions_completed += 1
            check_and_award_badges(user)

        db.session.commit()
        return {
            "mission": mission_schema.dump(mission),
            "user": user_schema.dump(mission.user),
        }, 200

    def delete(self, id):
        mission = get_owned_or_404(Mission, id)
        db.session.delete(mission)
        db.session.commit()
        return {}, 204

# --- Objectives CRUD ---
class ObjectivesResource(Resource):
    def post(self):
        try:
            data = objective_schema.load(request.get_json())
        except ValidationError as err:
            return {"errors": err.messages}, 400

        mission = get_owned_or_404(Mission, data["mission_id"])
        if mission.is_completed:
            return {"error": "Cannot add objectives to a completed mission"}, 400

        objective = Objective(**data)
        db.session.add(objective)
        db.session.commit()
        return objective_schema.dump(objective), 201

class ObjectiveByIdResource(Resource):
    def patch(self, id):
        objective = db.get_or_404(Objective, id)
        get_owned_or_404(Mission, objective.mission_id)
        try:
            data = objective_schema.load(request.get_json(), partial=True)
        except ValidationError as err:
            return {"errors": err.messages}, 400

        data.pop("mission_id", None)  # Objectives can't be moved to another mission
        for key, value in data.items():
            setattr(objective, key, value)

        # Award +0.5 fuel cells once when objective is completed
        if objective.is_completed and not objective.reward_claimed:
            objective.reward_claimed = True
            user = objective.mission.user
            user.current_fuel += 0.5
            user.lifetime_fuel += 0.5
            check_and_award_badges(user)

        db.session.commit()
        return {
            "objective": objective_schema.dump(objective),
            "user": user_schema.dump(objective.mission.user),
        }, 200

    def delete(self, id):
        objective = db.get_or_404(Objective, id)
        get_owned_or_404(Mission, objective.mission_id)
        if objective.mission.is_completed:
            return {"error": "Cannot delete objectives from a completed mission."}, 400
        db.session.delete(objective)
        db.session.commit()
        return {}, 204

# --- Notes (Mission Log) CRUD ---
class NotesResource(Resource):
    def get(self):
        user = get_current_user()
        records = Note.query.filter_by(user_id=user.id).all()
        return notes_schema.dump(records), 200

    def post(self):
        try:
            data = note_schema.load(request.get_json())
        except ValidationError as err:
            return {"errors": err.messages}, 400

        user = get_current_user()
        data["user_id"] = user.id  # Never trust the id sent by the browser
        note = Note(**data)
        db.session.add(note)
        user.notes_created += 1
        check_and_award_badges(user)

        db.session.commit()
        return note_schema.dump(note), 201

class NoteByIdResource(Resource):
    def patch(self, id):
        note = get_owned_or_404(Note, id)
        try:
            data = note_schema.load(request.get_json(), partial=True)
        except ValidationError as err:
            return {"errors": err.messages}, 400

        data.pop("user_id", None)  # Ownership can't be changed
        for key, value in data.items():
            setattr(note, key, value)
        db.session.commit()
        return note_schema.dump(note), 200

    def delete(self, id):
        note = get_owned_or_404(Note, id)
        db.session.delete(note)
        db.session.commit()
        return {}, 204

# --- Journal Entries CRUD ---
class JournalResource(Resource):
    def get(self):
        user = get_current_user()
        records = JournalEntry.query.filter_by(user_id=user.id).all()
        return journals_schema.dump(records), 200

    def post(self):
        try:
            data = journal_schema.load(request.get_json())
        except ValidationError as err:
            return {"errors": err.messages}, 400

        user = get_current_user()
        data["user_id"] = user.id  # Never trust the id sent by the browser
        entry = JournalEntry(**data)
        db.session.add(entry)
        user.journal_entries_count += 1
        check_and_award_badges(user)

        db.session.commit()
        return journal_schema.dump(entry), 201

class JournalByIdResource(Resource):
    def patch(self, id):
        entry = get_owned_or_404(JournalEntry, id)
        try:
            data = journal_schema.load(request.get_json(), partial=True)
        except ValidationError as err:
            return {"errors": err.messages}, 400

        data.pop("user_id", None)  # Ownership can't be changed
        for key, value in data.items():
            setattr(entry, key, value)
        db.session.commit()
        return journal_schema.dump(entry), 200

    def delete(self, id):
        entry = get_owned_or_404(JournalEntry, id)
        db.session.delete(entry)
        db.session.commit()
        return {}, 204

# --- Recipes CRUD ---
class RecipesResource(Resource):
    def get(self):
        user = get_current_user()
        records = Recipe.query.filter_by(user_id=user.id).order_by(Recipe.created_at.desc()).all()
        return recipes_schema.dump(records), 200

    def post(self):
        try:
            data = recipe_schema.load(request.get_json())
        except ValidationError as err:
            return {"errors": err.messages}, 400

        user = get_current_user()
        recipe = Recipe(**data, user_id=user.id)
        db.session.add(recipe)
        user.recipes_stored += 1
        check_and_award_badges(user)

        db.session.commit()
        return recipe_schema.dump(recipe), 201

class RecipeByIdResource(Resource):
    def patch(self, id):
        recipe = get_owned_or_404(Recipe, id)
        try:
            data = recipe_schema.load(request.get_json(), partial=True)
        except ValidationError as err:
            return {"errors": err.messages}, 400

        for key, value in data.items():
            setattr(recipe, key, value)
        db.session.commit()
        return recipe_schema.dump(recipe), 200

    def delete(self, id):
        recipe = get_owned_or_404(Recipe, id)
        db.session.delete(recipe)
        db.session.commit()
        return {}, 204

# --- AI Analysis Endpoint ---
class AssistantAnalysis(Resource):
    def post(self):
        data = request.get_json() or {}
        mission_data = data.get("mission")
        user_question = (data.get("user_prompt") or "").strip()
        chat_history = data.get("chat_history") or []

        if not mission_data or not user_question:
            return {"error": "Both mission details and a prompt question are required."}, 400

        full_prompt = build_mission_analysis_prompt(mission_data, user_question, chat_history)

        try:
            analysis = generate_ai_response(full_prompt)
            return {"analysis": analysis}, 200
        except RuntimeError as err:
            return {"error": str(err)}, 503

# --- NASA APOD Endpoint ---
class NasaApodResource(Resource):
    def get(self):
        try:
            apod_data = get_daily_apod()
            return apod_data, 200
        except RuntimeError as err:
            return {"error": str(err)}, 503

# --- Mini-Games Endpoints ---
MAX_SCORE = 10_000_000  # Rejects impossible scores

class MiniGameListResource(Resource):
    def get(self):
        user = get_current_user()
        if not user:
            return {"error": "Unauthorized"}, 401

        unlocked = {
            row.game_key: row
            for row in UserMiniGame.query.filter_by(user_id=user.id).all()
        }

        games = [
            {
                "key": key,
                "title": cfg["title"],
                "route": cfg["route"],
                "min_rank": cfg["min_rank"],
                "unlock_cost": cfg["unlock_cost"],
                "wave_reward": cfg["wave_reward"],
                "reward_unit": cfg.get("reward_unit", "Wave"),
                "unlocked": key in unlocked,
                "high_score": unlocked[key].high_score if key in unlocked else 0,
                "leaderboard": get_leaderboard(key, user.id),
            }
            for key, cfg in MINI_GAME_CONFIG.items()
        ]
        return {"games": games, "unlocked_keys": sorted(unlocked)}, 200


class MiniGameUnlockResource(Resource):
    def post(self, game_key):
        user = get_current_user()
        if not user:
            return {"error": "Unauthorized"}, 401

        cfg = MINI_GAME_CONFIG.get(game_key)
        if not cfg:
            return {"error": "Mini-game not found"}, 404

        existing = UserMiniGame.query.filter_by(
            user_id=user.id, game_key=game_key
        ).first()
        if existing:
            return {"error": "Mini-game already unlocked"}, 409

        # Uses user.rank if your User model defines that property/column
        if not rank_meets_requirement(user.rank_title, cfg["min_rank"]):
            return {
                "error": f"Requires {cfg['min_rank']} rank or higher."
            }, 403

        if float(user.current_fuel) < cfg["unlock_cost"]:
            return {
                "error": f"Requires {cfg['unlock_cost']:.0f} fuel cells."
            }, 400

        user.current_fuel = float(user.current_fuel) - cfg["unlock_cost"]
        db.session.add(UserMiniGame(user_id=user.id, game_key=game_key))
        check_and_award_badges(user)
        db.session.commit()

        return {
            "game_key": game_key,
            "current_fuel": float(user.current_fuel),
            "lifetime_fuel": float(user.lifetime_fuel),
            "rank_title": user.rank_title,
            "badges": user_schema.dump(user)["badges"],
        }, 200


class MiniGameWaveRewardResource(Resource):
    def post(self, game_key):
        user = get_current_user()
        if not user:
            return {"error": "Unauthorized"}, 401

        cfg = MINI_GAME_CONFIG.get(game_key)
        if not cfg:
            return {"error": "Mini-game not found"}, 404

        unlocked = UserMiniGame.query.filter_by(
            user_id=user.id, game_key=game_key
        ).first()
        if not unlocked:
            return {"error": "Mini-game is locked"}, 403

        body = request.get_json(silent=True) or {}
        wave_cleared = body.get("wave_cleared")
        if not isinstance(wave_cleared, int) or wave_cleared < 1:
            return {"error": "Invalid wave number"}, 400

        reward = float(cfg["wave_reward"])
        user.current_fuel = float(user.current_fuel) + reward
        user.lifetime_fuel = float(user.lifetime_fuel) + reward
        check_and_award_badges(user)
        db.session.commit()

        return {
            "wave_cleared": wave_cleared,
            "reward": reward,
            "current_fuel": float(user.current_fuel),
            "lifetime_fuel": float(user.lifetime_fuel),
            "rank_title": user.rank_title,
            "badges": user_schema.dump(user)["badges"],
        }, 200

class MiniGameHighScoreResource(Resource):
    def post(self, game_key):
        user = get_current_user()
        if game_key not in MINI_GAME_CONFIG:
            return {"error": "Mini-game not found"}, 404

        record = UserMiniGame.query.filter_by(
            user_id=user.id, game_key=game_key
        ).first()
        if not record:
            return {"error": "Mini-game is locked"}, 403

        body = request.get_json(silent=True) or {}
        score = body.get("score")
        # type() is used because Python counts True as an int
        if type(score) is not int or not 0 < score <= MAX_SCORE:
            return {"error": "Invalid score"}, 400

        is_new_best = score > record.high_score
        if is_new_best:
            record.high_score = score
            record.high_score_at = datetime.now(timezone.utc)
            db.session.commit()

        return {"high_score": record.high_score, "is_new_best": is_new_best}, 200

# --- Register Routes (Automatically prefixed with /api) ---
api.add_resource(Signup, "/signup")
api.add_resource(Login, "/login")
api.add_resource(Logout, "/logout")
api.add_resource(CheckSession, "/check_session")
api.add_resource(UserProfile, "/users/<int:id>")
api.add_resource(AvatarUpload, "/users/<int:id>/avatar")
api.add_resource(PlanetaryTravel, "/planetary-travel")
api.add_resource(MissionsResource, "/missions")
api.add_resource(MissionByIdResource, "/missions/<int:id>")
api.add_resource(ObjectivesResource, "/objectives")
api.add_resource(ObjectiveByIdResource, "/objectives/<int:id>")
api.add_resource(NotesResource, "/notes")
api.add_resource(NoteByIdResource, "/notes/<int:id>")
api.add_resource(JournalResource, "/journal")
api.add_resource(JournalByIdResource, "/journal/<int:id>")
api.add_resource(RecipesResource, "/recipes")
api.add_resource(RecipeByIdResource, "/recipes/<int:id>")
api.add_resource(AssistantAnalysis, "/assistant-analysis")
api.add_resource(NasaApodResource, "/nasa/apod")
api.add_resource(MiniGameListResource, "/mini-games")
api.add_resource(MiniGameUnlockResource, "/mini-games/<string:game_key>/unlock")
api.add_resource(MiniGameWaveRewardResource, "/mini-games/<string:game_key>/wave-reward")
api.add_resource(MiniGameHighScoreResource, "/mini-games/<string:game_key>/high-score")


if __name__ == "__main__":
    app.run(port=5555, debug=True)