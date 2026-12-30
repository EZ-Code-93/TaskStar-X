from models import UserBadge, UserMiniGame
from services.mini_games import MINI_GAME_CONFIG, RANK_ORDER

# --- Badge Service ---
# Decides which badges a user has earned and awards them

# Fuel cells awarded once for each badge earned
BADGE_FUEL_REWARD = 5.0

# Lifetime counters: User field -> (badge key prefix, thresholds)
BADGE_MILESTONES = {
    "missions_completed": ("mission", [5, 10, 25, 50, 75, 100, 150, 200, 250, 300]),
    "notes_created": ("note", [5, 10, 15, 25, 50]),
    "planets_visited": ("planet", [5, 10, 15, 25, 50]),
    "journal_entries_count": ("journal", [5, 10, 15, 25, 50]),
    # Starts working once the Recipes feature adds a `recipes_stored` column to User
    "recipes_stored": ("recipe", [5, 10, 15, 25, 50]),
}

# One badge for each game unlocked, plus one for unlocking all of them
GAME_BADGES = {
    "asteroids": "game_1",
    "snake": "game_2",
    "brick-breaker": "game_3",
    "centipede": "game_4",
}
ALL_GAMES_BADGE = "game_5"


# Returns every badge key the user currently qualifies for
def get_earned_badge_keys(user):
    keys = []
    for stat_field, (prefix, thresholds) in BADGE_MILESTONES.items():
        value = getattr(user, stat_field, 0) or 0
        keys += [f"{prefix}_{threshold}" for threshold in thresholds if value >= threshold]

    unlocked = {row.game_key for row in UserMiniGame.query.filter_by(user_id=user.id)}
    keys += [badge_key for game_key, badge_key in GAME_BADGES.items() if game_key in unlocked]
    if unlocked.issuperset(MINI_GAME_CONFIG):
        keys.append(ALL_GAMES_BADGE)

    # rank_1 is Cadet, rank_5 is Commander. Includes every rank up to the current one.
    keys += [f"rank_{number}" for number in range(1, RANK_ORDER.index(user.rank_title) + 2)]
    return keys


# Awards any new badges, with their fuel. Call it after anything that changes the user's
# stats, fuel or unlocked games, and before db.session.commit().
def check_and_award_badges(user):
    existing_keys = {badge.badge_key for badge in user.badges}
    while True:
        new_keys = [key for key in get_earned_badge_keys(user) if key not in existing_keys]
        if not new_keys:
            return
        for key in new_keys:
            user.badges.append(UserBadge(badge_key=key))
            user.current_fuel += BADGE_FUEL_REWARD
            user.lifetime_fuel += BADGE_FUEL_REWARD
            existing_keys.add(key)
        # Badge fuel can push the user up a rank, so check again until nothing new is earned
