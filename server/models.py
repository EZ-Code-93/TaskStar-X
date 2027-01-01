from datetime import datetime, timezone
from sqlalchemy.ext.hybrid import hybrid_property
from config import db, bcrypt


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    _password_hash = db.Column(db.String(128), nullable=False)
    avatar_url = db.Column(db.String(255), default="icon:astronaut")

    # Fuel & Planetary Travel
    current_fuel = db.Column(db.Float, default=0.0, nullable=False)
    lifetime_fuel = db.Column(db.Float, default=0.0, nullable=False)
    current_planet_index = db.Column(db.Integer, default=1, nullable=False)

    # Lifetime Milestone Counters (never decrease even if items are deleted)
    missions_completed = db.Column(db.Integer, default=0, nullable=False)
    notes_created = db.Column(db.Integer, default=0, nullable=False)
    planets_visited = db.Column(db.Integer, default=1, nullable=False)
    journal_entries_count = db.Column(db.Integer, default=0, nullable=False)
    recipes_stored = db.Column(db.Integer, default=0, server_default="0", nullable=False)

    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    # Relationships
    missions = db.relationship("Mission", back_populates="user", cascade="all, delete-orphan")
    notes = db.relationship("Note", back_populates="user", cascade="all, delete-orphan")
    journal_entries = db.relationship("JournalEntry", back_populates="user", cascade="all, delete-orphan")
    recipes = db.relationship("Recipe", back_populates="user", cascade="all, delete-orphan")
    badges = db.relationship("UserBadge", back_populates="user", cascade="all, delete-orphan")
    mini_games = db.relationship("UserMiniGame", back_populates="user", cascade="all, delete-orphan")

    # Password Hashing & Authentication
    @hybrid_property
    def password_hash(self):
        raise Exception("Password can not be viewed")

    @password_hash.setter
    def password_hash(self, password):
        password_hash = bcrypt.generate_password_hash(password.encode('utf-8'))
        self._password_hash = password_hash.decode('utf-8')

    def authenticate(self, password):
        return bcrypt.check_password_hash(self._password_hash, password.encode('utf-8'))

    # Dynamic Rank / Title based on lifetime_fuel
    @property
    def rank_title(self):
        if self.lifetime_fuel >= 150:
            return "Commander"
        elif self.lifetime_fuel >= 100:
            return "Lieutenant"
        elif self.lifetime_fuel >= 50:
            return "Navigator"
        elif self.lifetime_fuel >= 25:
            return "Pilot"
        return "Cadet"

class UserMiniGame(db.Model):
    __tablename__ = "user_mini_games"
    __table_args__ = (
        db.UniqueConstraint("user_id", "game_key", name="uq_user_mini_game"),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    game_key = db.Column(db.String(50), nullable=False)
    unlocked_at = db.Column(db.DateTime(timezone=True), default=db.func.now(), nullable=False)
    high_score = db.Column(db.Integer, default=0, server_default="0", nullable=False)
    high_score_at = db.Column(db.DateTime(timezone=True), nullable=True)  # Breaks ties: earliest score ranks first

    # Relationships
    user = db.relationship("User", back_populates="mini_games")
    
class Mission(db.Model):
    __tablename__ = "missions"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    system_category = db.Column(db.String(50), default="General")  # e.g., Propulsion, Comms, Navigation
    priority = db.Column(db.String(20), default="Normal")
    due_date = db.Column(db.Date, nullable=True)  # Optional due date for the mission
    github_url = db.Column(db.String(500), nullable=True)  # Technical missions only
    ide_url = db.Column(db.String(500), nullable=True)  # Technical missions only
    is_completed = db.Column(db.Boolean, default=False, nullable=False)
    reward_claimed = db.Column(db.Boolean, default=False, nullable=False)
    completed_at = db.Column(db.DateTime(timezone=True), nullable=True)  # When the mission was last completed
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)

    # Relationships
    user = db.relationship("User", back_populates="missions")
    objectives = db.relationship("Objective", back_populates="mission", cascade="all, delete-orphan")

    
class Objective(db.Model):
    __tablename__ = "objectives"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    is_completed = db.Column(db.Boolean, default=False, nullable=False)
    reward_claimed = db.Column(db.Boolean, default=False, nullable=False)

    mission_id = db.Column(db.Integer, db.ForeignKey("missions.id"), nullable=False)

    # Relationships
    mission = db.relationship("Mission", back_populates="objectives")

  
class Note(db.Model):
    __tablename__ = "notes"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    user = db.relationship("User", back_populates="notes")


class JournalEntry(db.Model):
    __tablename__ = "journal_entries"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    content = db.Column(db.Text, nullable=False)
    planet_index = db.Column(db.Integer, nullable=True)  # Optional: records which planet the user was orbiting!
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    user = db.relationship("User", back_populates="journal_entries")


class Recipe(db.Model):
    __tablename__ = "recipes"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    servings = db.Column(db.String(50), nullable=True)  # Text, so "4" and "24 cookies" both work
    ingredients = db.Column(db.Text, nullable=False)  # One ingredient per line
    directions = db.Column(db.Text, nullable=False)  # One step per line
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    user = db.relationship("User", back_populates="recipes")


class UserBadge(db.Model):
    __tablename__ = "user_badges"

    id = db.Column(db.Integer, primary_key=True)
    badge_key = db.Column(db.String(50), nullable=False)  # e.g., "mission_5", "planet_10", "note_5"
    earned_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    user = db.relationship("User", back_populates="badges")

    # Prevent duplicate badges for the same user
    __table_args__ = (db.UniqueConstraint("user_id", "badge_key", name="uq_user_badge"),)