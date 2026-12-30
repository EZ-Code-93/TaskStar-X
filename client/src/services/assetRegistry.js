// --- 1. Planets (50 Alien Worlds) ---
const planetModules = import.meta.glob("../assets/planets/*.png", { eager: true });

export const PLANETS = Object.entries(planetModules)
  .sort(([pathA], [pathB]) => pathA.localeCompare(pathB))
  .map(([path, mod], idx) => {
    const fileName = path.split("/").pop().replace(".png", "");
    return {
      index: idx + 1,
      name: fileName,
      image: mod.default,
    };
  });

export function getPlanetByIndex(index) {
  return PLANETS.find((p) => p.index === index) || PLANETS[0];
}

// --- 2. Badges (40 Achievements) ---
const badgeModules = import.meta.glob("../assets/badges/*.png", { eager: true });

const FILE_PREFIX_TO_DB_KEY = {
  missions: "mission",
  notes: "note",
  planetary_travel: "planet",
  journal_entries: "journal",
  recipes: "recipe",
};

const CATEGORY_LABELS = {
  mission: "Missions Completed",
  note: "Mission Logs Filed",
  planet: "Sectors Visited",
  journal: "Journal Entries",
  recipe: "Recipes Stored",
  rank: "Ranks",
  game: "Mini-Games",
};

// Rank and game badges are numbered in order instead of counting up to a milestone
const NAMED_BADGES = {
  rank_1: "Cadet Rank Achieved",
  rank_2: "Pilot Rank Achieved",
  rank_3: "Navigator Rank Achieved",
  rank_4: "Lieutenant Rank Achieved",
  rank_5: "Commander Rank Achieved",
  game_1: "Asteroids Unlocked",
  game_2: "Snake Unlocked",
  game_3: "Brick Breaker Unlocked",
  game_4: "Centipede Unlocked",
  game_5: "All Mini-Games Unlocked",
};

// --- Badge Catalog ---
// Maps badge image files to their corresponding database keys and labels
export const BADGE_CATALOG = Object.entries(badgeModules)
  .sort(([pathA], [pathB]) => pathA.localeCompare(pathB))
  .map(([path, mod]) => {
    // e.g., "badge_planetary_travel_005.png" -> prefix: "planetary_travel", num: 5
    const base = path.split("/").pop().replace("badge_", "").replace(".png", "");
    const lastUnderscore = base.lastIndexOf("_");
    const rawCategory = base.slice(0, lastUnderscore);
    const threshold = parseInt(base.slice(lastUnderscore + 1), 10);

    const dbPrefix = FILE_PREFIX_TO_DB_KEY[rawCategory] || rawCategory;
    const key = `${dbPrefix}_${threshold}`;

    return {
      key, // Matches UserBadge.badge_key in PostgreSQL (e.g., "mission_5")
      category: CATEGORY_LABELS[dbPrefix] || rawCategory,
      threshold,
      label: NAMED_BADGES[key] || `${threshold} ${CATEGORY_LABELS[dbPrefix] || rawCategory}`,
      image: mod.default,
    };
  });
  // --- Badge Lookup for modal ---
  export function getBadgeByKey(badgeOrKey) {
  const lookupKey =
    typeof badgeOrKey === "string"
      ? badgeOrKey
      : badgeOrKey?.badge_key || badgeOrKey?.key || badgeOrKey?.id;

  if (!lookupKey) return null;
  return BADGE_CATALOG.find((entry) => entry.key === lookupKey) || null;
}