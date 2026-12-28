from flask import session
from models import User, UserMiniGame
from config import db

RANK_ORDER = ["Cadet", "Pilot", "Navigator", "Lieutenant", "Commander"]

# Active catalog: game #1 Asteroids & #2 Snake live now; #3 (Lieutenant, 50.0) and #4 (Commander, 100.0) planned
MINI_GAME_CONFIG = {
    "asteroids": {
        "title": "ASTEROIDS",
        "route": "/mini-games/asteroids",
        "min_rank": "Navigator",
        "unlock_cost": 25.0,
        "wave_reward": 1.0,
        "reward_unit": "Wave"
    },
    "snake": {
        "title": "SNAKE",
        "route": "/mini-games/snake",
        "min_rank": "Navigator",
        "unlock_cost": 25.0,
        "wave_reward": 1.0,
        "reward_unit": "5 Pickups"
    },
    "brick-breaker": {
        "title": "BRICK BREAKER",
        "route": "/mini-games/brick-breaker",
        "min_rank": "Lieutenant",
        "unlock_cost": 50.0,
        "wave_reward": 2.0,
        "reward_unit": "Level"
    },
    "centipede": {
        "title": "CENTIPEDE",
        "route": "/mini-games/centipede",
        "min_rank": "Commander",
        "unlock_cost": 100.0,
        "wave_reward": 3.0,
        "reward_unit": "Wave"
    },
}

# --- Mini Games Service ---
# Provides functions for managing mini-game access and user rank requirements
def rank_meets_requirement(user_rank, required_rank):
    if user_rank not in RANK_ORDER or required_rank not in RANK_ORDER:
        return False
    return RANK_ORDER.index(user_rank) >= RANK_ORDER.index(required_rank)


# Returns the best scores for a game across all users, highest first
def get_leaderboard(game_key, current_user_id, limit=5):
    rows = (
        db.session.query(UserMiniGame, User.username)
        .join(User, User.id == UserMiniGame.user_id)
        .filter(UserMiniGame.game_key == game_key, UserMiniGame.high_score > 0)
        .order_by(UserMiniGame.high_score.desc(), UserMiniGame.high_score_at, UserMiniGame.id)
        .limit(limit)
        .all()
    )
    return [
        {
            "rank": position,
            "username": username,
            "score": row.high_score,
            "is_you": row.user_id == current_user_id,
        }
        for position, (row, username) in enumerate(rows, start=1)
    ]