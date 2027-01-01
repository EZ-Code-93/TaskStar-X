from urllib.parse import urlparse
from marshmallow import Schema, ValidationError, fields, validate

# --- Mission Link Checks ---
# Only known link types are saved, so a mission can never hold a harmful one such as "javascript:"
# Keep in sync with IDE_LINK_SCHEMES in client/src/services/missionLinks.js
IDE_LINK_SCHEMES = {
    "https", "http",
    "vscode", "vscode-insiders", "vscodium", "cursor", "windsurf", "zed",
    "jetbrains", "idea", "pycharm", "webstorm", "phpstorm", "goland", "rider", "clion",
}

def parse_link(value):
    try:
        link = urlparse(value)
        return link.scheme, link.hostname or ""
    except ValueError:
        raise ValidationError("Not a valid link.")

def validate_github_url(value):
    scheme, host = parse_link(value)
    if scheme != "https" or not (host == "github.com" or host.endswith(".github.com")):
        raise ValidationError("Must be a https://github.com link.")

def validate_ide_url(value):
    scheme, host = parse_link(value)
    if scheme not in IDE_LINK_SCHEMES or not host:
        raise ValidationError("Must be an editor link, such as vscode://file/...")

class UserBadgeSchema(Schema):
    id = fields.Int(dump_only=True)
    badge_key = fields.Str(required=True)
    earned_at = fields.DateTime(dump_only=True)

class ObjectiveSchema(Schema):
    id = fields.Int(dump_only=True)
    title = fields.Str(required=True)
    is_completed = fields.Bool()
    reward_claimed = fields.Bool(dump_only=True)
    mission_id = fields.Int(required=True)

class MissionSchema(Schema):
    id = fields.Int(dump_only=True)
    title = fields.Str(required=True)
    description = fields.Str(allow_none=True)
    system_category = fields.Str()
    priority = fields.Str()
    due_date = fields.Date(allow_none=True)
    github_url = fields.Str(allow_none=True, validate=[validate.Length(max=500), validate_github_url])
    ide_url = fields.Str(allow_none=True, validate=[validate.Length(max=500), validate_ide_url])
    is_completed = fields.Bool()
    reward_claimed = fields.Bool(dump_only=True)
    completed_at = fields.DateTime(dump_only=True)
    created_at = fields.DateTime(dump_only=True)
    user_id = fields.Int(required=True)
    objectives = fields.Nested(ObjectiveSchema, many=True, dump_only=True)

class NoteSchema(Schema):
    id = fields.Int(dump_only=True)
    title = fields.Str(required=True)
    content = fields.Str(required=True)
    created_at = fields.DateTime(dump_only=True)
    updated_at = fields.DateTime(dump_only=True)
    user_id = fields.Int(required=True)

class JournalEntrySchema(Schema):
    id = fields.Int(dump_only=True)
    title = fields.Str(required=True)
    content = fields.Str(required=True)
    planet_index = fields.Int(allow_none=True)
    created_at = fields.DateTime(dump_only=True)
    user_id = fields.Int(required=True)

class RecipeSchema(Schema):
    id = fields.Int(dump_only=True)
    title = fields.Str(required=True, validate=validate.Length(min=1, max=150))
    servings = fields.Str(allow_none=True, validate=validate.Length(max=50))
    ingredients = fields.Str(required=True, validate=validate.Length(min=1))
    directions = fields.Str(required=True, validate=validate.Length(min=1))
    created_at = fields.DateTime(dump_only=True)
    user_id = fields.Int(dump_only=True)

class UserMiniGameSchema(Schema):
    id = fields.Int(dump_only=True)
    game_key = fields.Str(required=True)
    unlocked_at = fields.DateTime(dump_only=True)

class UserSchema(Schema):
    id = fields.Int(dump_only=True)
    username = fields.Str(required=True)
    avatar_url = fields.Str()
    current_fuel = fields.Float(dump_only=True)
    lifetime_fuel = fields.Float(dump_only=True)
    rank_title = fields.Str(dump_only=True)
    current_planet_index = fields.Int(dump_only=True)
    missions_completed = fields.Int(dump_only=True)
    notes_created = fields.Int(dump_only=True)
    planets_visited = fields.Int(dump_only=True)
    journal_entries_count = fields.Int(dump_only=True)
    recipes_stored = fields.Int(dump_only=True)
    badges = fields.Nested(UserBadgeSchema, many=True, dump_only=True)
    mini_games = fields.Nested(UserMiniGameSchema, many=True, dump_only=True)


# Pre-instantiated schemas ready to import into app.py
user_schema = UserSchema()
users_schema = UserSchema(many=True)

mission_schema = MissionSchema()
missions_schema = MissionSchema(many=True)

objective_schema = ObjectiveSchema()
objectives_schema = ObjectiveSchema(many=True)

note_schema = NoteSchema()
notes_schema = NoteSchema(many=True)

journal_schema = JournalEntrySchema()
journals_schema = JournalEntrySchema(many=True)

recipe_schema = RecipeSchema()
recipes_schema = RecipeSchema(many=True)

mini_game_schema = UserMiniGameSchema()
mini_games_schema = UserMiniGameSchema(many=True)