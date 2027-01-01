from config import app, db
from models import User, Mission, Objective, Note, JournalEntry, Recipe, UserBadge, UserMiniGame

def seed_database():
    with app.app_context():
        print("Clearing existing data...")
        # Comment out the section below and un-comment the code further down for deleting all data.
        # With segment only clears data related to the Demo user, preserving other users and data.
        demo_user = User.query.filter_by(username="Demo").first()
        
        if demo_user:
            # 1. Delete records linked directly to demo_user's missions
            demo_mission_ids = [m.id for m in Mission.query.filter_by(user_id=demo_user.id).all()]
            if demo_mission_ids:
                Objective.query.filter(Objective.mission_id.in_(demo_mission_ids)).delete(synchronize_session=False)
            
            # 2. Delete records linked directly to demo_user
            UserMiniGame.query.filter_by(user_id=demo_user.id).delete()
            UserBadge.query.filter_by(user_id=demo_user.id).delete()
            Mission.query.filter_by(user_id=demo_user.id).delete()
            Note.query.filter_by(user_id=demo_user.id).delete()
            JournalEntry.query.filter_by(user_id=demo_user.id).delete()
            Recipe.query.filter_by(user_id=demo_user.id).delete()
            
            # 3. Delete the Demo user itself
            db.session.delete(demo_user)
            db.session.commit()
   
        # # Delete in dependency order so foreign key constraints are respected. delete's all data
        # UserMiniGame.query.delete()
        # UserBadge.query.delete()
        # Objective.query.delete()
        # Mission.query.delete()
        # Note.query.delete()
        # JournalEntry.query.delete()
        # Recipe.query.delete()
        # User.query.delete()
        # db.session.commit()

        print("Creating test explorer...")
        explorer = User(
            username="Demo",
            avatar_url="icon:astronaut",
            current_fuel=45.5,          # Enough to test planetary travel (5 cells/jump) right away!
            lifetime_fuel=45.5,         # Qualifies for "Pilot" rank (>= 25 fuel cells)
            current_planet_index=3,
            missions_completed=6,       # Unlocks "mission_5" badge
            notes_created=5,            # Unlocks "note_5" badge
            planets_visited=3,
            journal_entries_count=2,
        )
        explorer.password_hash = "password123"
        db.session.add(explorer)
        db.session.commit()

        print("Creating missions and objectives...")
        mission_1 = Mission(
            title="Calibrate Hyperdrive Thrusters",
            description="Align plasma injectors and verify fuel cell output before deep-sector jump.",
            system_category="Maintenance",
            priority="High",
            due_date="2024-06-30",
            is_completed=False,
            reward_claimed=False,
            user_id=explorer.id,
        )

        mission_2 = Mission(
            title="Scan Outer Rim Asteroid Belt",
            description="Run long-range telemetry sweep for incoming mineral clusters and hazards.",
            system_category="Technical",
            priority="Normal",
            due_date=None,
            is_completed=False,
            reward_claimed=False,
            user_id=explorer.id,
        )

        mission_3 = Mission(
            title="Restore Subspace Relay Array",
            description="Re-establish encrypted comms link with Command Deck.",
            system_category="Maintenance",
            priority="Low",
            due_date="2030-01-05",
            is_completed=True,
            reward_claimed=True,
            user_id=explorer.id,
        )

        db.session.add_all([mission_1, mission_2, mission_3])
        db.session.commit()

        objectives = [
            # Mission 1 Objectives (1 completed, 2 pending)
            Objective(
                title="Purge primary coolant lines",
                is_completed=True,
                reward_claimed=True,
                mission_id=mission_1.id,
            ),
            Objective(
                title="Test auxiliary thruster ignition",
                is_completed=False,
                reward_claimed=False,
                mission_id=mission_1.id,
            ),
            Objective(
                title="Lock warp stabilizer coordinates",
                is_completed=False,
                reward_claimed=False,
                mission_id=mission_1.id,
            ),
            # Mission 2 Objectives
            Objective(
                title="Deploy short-range sensor probe",
                is_completed=False,
                reward_claimed=False,
                mission_id=mission_2.id,
            ),
            Objective(
                title="Log spectral density readings",
                is_completed=False,
                reward_claimed=False,
                mission_id=mission_2.id,
            ),
            # Mission 3 Objectives (all completed)
            Objective(
                title="Replace burnt relay fuse #4",
                is_completed=True,
                reward_claimed=True,
                mission_id=mission_3.id,
            ),
        ]
        db.session.add_all(objectives)

        print("Creating mission log notes...")
        notes = [
            Note(
                title="Warp Core Fuel Ratios",
                content="Standard jump consumes 5.0 fuel cells. Keep reserve above 10.0 cells when entering uncharted sectors.",
                user_id=explorer.id,
            ),
            Note(
                title="Sector 03 Mineral Report",
                content="High concentrations of titanium and helium-3 detected near the third moon.",
                user_id=explorer.id,
            ),
        ]
        db.session.add_all(notes)

        print("Creating journal entries...")
        entries = [
            JournalEntry(
                title="Departure from Orbital Dock",
                content="Thrusters responded cleanly on initial burn. All bridge indicators nominal as we enter deep space.",
                planet_index=1,
                user_id=explorer.id,
            ),
            JournalEntry(
                title="Orbiting Sector 03",
                content="Strange amber auroras visible across the northern hemisphere. Logging planetary telemetry before next jump.",
                planet_index=3,
                user_id=explorer.id,
            ),
        ]
        db.session.add_all(entries)

        print("Awarding starter milestone badges...")
        badges = [
            UserBadge(user_id=explorer.id, badge_key="mission_5"),
            UserBadge(user_id=explorer.id, badge_key="note_5"),
            UserBadge(user_id=explorer.id, badge_key="rank_1"),
            UserBadge(user_id=explorer.id, badge_key="rank_2"),
        ]
        db.session.add_all(badges)

        db.session.commit()
        print("Database seeded successfully!")

if __name__ == "__main__":
    seed_database()