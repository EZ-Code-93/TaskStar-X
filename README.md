# TaskStar-X

A retro starship style task tracking application that pairs a Python/Flask API with a React/Vite interface. 
Completing missions and winning (unlocked)mini-games awards fuel cells. Obtaining more fuel-cells increases rank.
Milestone badges awarded for note creation, journal entries, planetary travel, missions completed, and soon for mini-game victories.
Includes an assistant for giving insights into missions and providing steps to complete tasks.

## Features

- **Command Deck (`Home.jsx`)**: Main dashboard showing your daily NASA APOD feed and auxiliary switches, 
including the link into the mini-games bay.
- **Missions & Objectives (`Task.jsx`, `TaskCard.jsx`)**: Create, edit, filter, and finish tasks grouped by ship system 
(such as General, Technical, Rations, Life Support, Treasury, and Maintenance), priority, and optional deadlines. 
Each objective grants `+0.5` fuel cells, and finishing a mission grants `+2.5` fuel cells once all objectives are checked off.
- **Mission Log (`Notes.jsx`)**: Persistent scratchpad for mission notes.
- **Journal (`Journal.jsx`)**: Personal journal that tags entries with your active planet index.
- **Onboard Computer (`Assistant.jsx`)**: Local AI mission helper powered by `ollama` and `server/services/prompt_builder.py`.
- **Explorer Dossier (`Profile.jsx`)**: Avatar uploads, lifetime counters, rank display, badge grid, planetary travel 
(`5.0` fuel cells per jump across 50 worlds), and a link to the mini-games page right beneath the journal link.
- **Ranks & Badges**: Lifetime fuel promotes you from Cadet (`0`), Pilot (`25`), Navigator (`50`), Lieutenant (`100`), 
to Commander (`150`). Twenty-five badges unlock across 4 milestone categories (10 mission tiers from `5` to `300`, 
plus 5 tiers each from `5` to `50` for notes, planets, and journal entries), triggering `BadgeUnlockModal.jsx` and `BadgeSound.mp3`.
- **Recreation Bay (`MiniGames.jsx`, `Asteroids.jsx`)**: Unlock `Asteroids` at Navigator rank for `25` fuel cells 
and earn `+1` fuel cell per cleared wave. Future slots target Lieutenant (`50` cells) and Commander (`100` cells).

## Guide

Tasks = Missions
Subtasks = Objectives
Home = Command Deck
Assistant = Onboard Computer
Notes = Mission Log
Journal
Profile
Recipes
Rations

Rewards:

Titles: (5)
(0) fuel cells = Cadet
(25) fuel cells = Pilot
(50) fuel cells = Navigator
(100) fuel cells = Lieutenant
(150) fuel cells = Commander

Badges: (40)
(10) mission badges (5,10,25,50,75,100,150,200,250,300)
(5) notes badges (5,10,15,25,50)
(5) planetary travel (5,10,15,25,50)
(5) journal entries (5,10,15,25,50)
(1) asteroids (unlocked)
(1) snake (unlocked)
(1) brick breaker (unlocked)
(1) centipede (unlocked)
(1) all mini games (unlocked)
(5) recipes (5,10,15,25,50)
(5) rank

Mini games: (3) (Currently Inluded: 1)
Asteroids - (Rank "Navigator" + 25 fuel cells to unlock game #1) 1 fuel cell per wave cleared
Snake - (Rank "Navigator" + 25 fuel cells to unlock game #2) Reward: 1 fuel cell per 5 pickups
Brick Breaker - (Rank "Lieutenant" + 50 fuel cells to unlock game #3) Reward: 2 fuel cells per level
Centipede - (Rank "Commander" + 100 fuel cells to unlock game #4) Reward: 3 fuel cells per wave cleared
(5) badges for mini game victories (Currently Unavailable)


Fuel Cell Acquisition:
.5 for each objective completed
2.5 for main tasks
variable for mini games


Costs:
Planetary travel: (5 fuel cells)
Mini-Games: (variable)

## File Structure

```text
TaskStar-X/
├── client/
│   ├── src/
│   │   ├── assets/
│   │   │   ├── badges/
│   │   │   ├── planets/
│   │   │   ├── sounds/
│   │   │   └── fuel_cell.png
│   │   ├── components/
│   │   │   ├── Asteroids.jsx
│   │   │   ├── BadgeUnlockModal.jsx
│   │   │   ├── Header.jsx
│   │   │   ├── NavBar.jsx
│   │   │   ├── ProgressBar.jsx
│   │   │   ├── RivetPanel.jsx
│   │   │   ├── SlideOverPage.jsx
│   │   │   ├── Snake.jsx
│   │   │   ├── SoundContext.jsx
│   │   │   └── TaskCard.jsx
│   │   ├── mini-games/
│   │   │   ├── snake.js
│   │   │   └── asteroids.js
│   │   ├── pages/
│   │   │   ├── Assistant.jsx
│   │   │   ├── Home.jsx
│   │   │   ├── Journal.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── MiniGames.jsx
│   │   │   ├── Notes.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── Task.jsx
│   │   ├── services/
│   │   │   ├── assetRegistry.js
│   │   │   ├── badgeHelpers.js
│   │   │   └── localApi.js
│   │   ├── styles/
│   │   │   ├── Assistant.module.css
│   │   │   ├── Asteroids.module.css
│   │   │   ├── BadgeUnlockModal.module.css
│   │   │   ├── Header.module.css
│   │   │   ├── Home.module.css
│   │   │   ├── Journal.module.css
│   │   │   ├── Login.module.css
│   │   │   ├── MiniGames.module.css
│   │   │   ├── NavBar.module.css
│   │   │   ├── Notes.module.css
│   │   │   ├── Profile.module.css
│   │   │   ├── ProgressBar.module.css
│   │   │   ├── RivetPanel.module.css
│   │   │   ├── Snake.module.css
│   │   │   ├── Task.module.css
│   │   │   └── TaskCard.module.css
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .gitignore
│   ├── eslint.config.js
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── README.md
│   └── vite.config.js
├── server/
│   ├── migrations/
│   ├── services/
│   │   ├── ai_service.py
│   │   ├── auth.py
│   │   ├── mini_games.py
│   │   ├── nasa_service.py
│   │   └── prompt_builder.py
│   ├── static/
│   │   └── uploads/
│   ├── .env
│   ├── .env.example
│   ├── app.py
│   ├── config.py
│   ├── models.py
│   ├── Pipfile
│   ├── Pipfile.lock
│   ├── schemas.py
│   └── seed.py
├── .gitignore
└── README.md
```

## Prerequisites

- Python `3.15` and `pipenv`
- Node.js and `npm`
- PostgreSQL running locally
- Ollama running locally if you use the Onboard Computer view

## Fork and Clone

1. Click **Fork** on the [EZ-Code-93 TaskStar-X repository](https://github.com "EZ-Code-93 TaskStar-X GitHub repository").
2. Clone your fork and step into the project directory:

```bash
git clone https://github.com<your-username>/TaskStar-X.git
cd TaskStar-X
```

## Backend Setup (`server/`)

Install the Python packages listed in `server/Pipfile` (`flask`, `flask-restful`, `flask-sqlalchemy`, `flask-migrate`, 
`flask-bcrypt`, `flask-cors`, `marshmallow`, `psycopg2-binary`, `python-dotenv`, `requests`, `ollama`, and `pytest`):

```bash
cd server
pipenv install
cp .env.example .env
```

Update `server/.env` with your PostgreSQL URI, session secret key, and optional NASA API key. 
Then apply migrations, seed starter data, and start Flask on port `5555`:

```bash
pipenv run flask db upgrade
pipenv run python seed.py
pipenv run python app.py
```

The demo explorer created by `seed.py` uses username `Demo` and password `password123`.

## Frontend Setup (`client/`)

Open a second terminal, move into `client/`, install the packages in `client/package.json` (`react`, `react-dom`, 
`react-router`, and `motion`, plus Vite and ESLint dev tools), and start the dev server:

```bash
cd client
npm install
npm run dev
```

Useful frontend scripts from `client/package.json`:

- `npm run dev` — start Vite development server
- `npm run build` — bundle production assets
- `npm run lint` — run ESLint checks
- `npm run preview` — serve the built bundle locally

## Playing Asteroids

Once you reach Navigator (`50` lifetime fuel) with at least `25` available fuel cells, open **Mini-Games** from the 
Command Deck switches or Explorer Dossier and unlock **Asteroids**. Rotate with Left/Right or `A`/`D`, 
thrust with Up or `W`, fire with `Space`, and press `R` (or click **Relaunch**) to reset a run.


## Upcoming Developments

```diff

+ (COMPLETED) Create and add badges for mini games

- Consider adding mini games music that loops during gameplay

+ (COMPLETED) Currently longer task descriptions compress the complete mission button. Fix it so button retains its size.

+ (COMPLETED) Persist current mission filter selection through page changes

+ (COMPLETED) Consider adding a completed timestamp when missions are marked complete so if it is a recurring task you can see when it was last done.

- Consider adding a Rations page where you can store a list of all food you currently have and can ask AI what meals you could make with those ingredients

+ (COMPLETED) Consider adding a Recipes page for persisting recipes. Include a print function for printing out one of your recipes.

+ (COMPLETED) Add sound for checking off objectives

+ (COMPLETED) Award fuel-cells for earning a badge

- Add a button to switch the nasa apod fetched image of the day. Limit switches to 5 (default is once per day automatically)

+ (COMPLETED) Add additional mini-games

+ (COMPLETED) Add style modules for MiniGames.jsx and Asteroids.jsx

+ (COMPLETED) Add high score to unlocked mini games on MiniGames.jsx

+ (COMPLETED) Add sound and warp modal when user initiates planetary travel

+ (COMPLETED) Add a mission feature for code related tasks (Technical) where you can add a link to launch vs code with your project file and a link to the github repository

+ (COMPLETED) Move all inline styling to a dedicated style module

- Refactor all files for increased modularity

- Consider adding Google Calendar API to add missions to your calendar and Twilio API for text alerts when mission deadline is approaching

- Prepare for deployment (persist user photo with cloud api or use online server for static files / switch from local ollama model to gemini)

```

## Developers Notes

Overall I am happy with the design and functionality of the application. 
There are a few things I would like to update in regards to the code base, these include: 
- Moving all functions into helper files so page files remain clean and focused on rendering
- Removing all inline styling from pages and handling all styles inside dedicated style modules (COMPLETED)
- Setting up unit test files for front end and back end so future changes can follow TDD practices and help guide against code breakage