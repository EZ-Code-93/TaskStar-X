import { useState, useEffect } from "react";
import { createPortal, flushSync } from "react-dom";
import { api } from "../services/localApi";
import RivetPanel from "../components/RivetPanel";
import styles from "../styles/Recipes.module.css";

const EMPTY_RECIPE = { title: "", servings: "", ingredients: "", directions: "" };

// Splits text into one item per line, skipping blank lines
function getLines(text) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

// Removes bullets the user typed, since the list adds its own
function getIngredients(text) {
  return getLines(text).map((line) => line.replace(/^[-*•]\s+/, ""));
}

// Removes step numbers the user typed (such as "1." or "2)"), since the list adds its own
function getSteps(text) {
  return getLines(text).map((line) => line.replace(/^\d+[.)]\s+/, ""));
}

// Gets a form's values ready to send to the server
function cleanRecipe(recipe) {
  return {
    title: recipe.title.trim(),
    servings: recipe.servings.trim() || null,
    ingredients: recipe.ingredients.trim(),
    directions: recipe.directions.trim(),
  };
}

function isComplete(recipe) {
  return Boolean(recipe.title && recipe.ingredients && recipe.directions);
}

// Opens the browser's print window. The page title is swapped for the recipe's name while
// printing, because browsers use it as the file name for "Save as PDF".
function openPrintDialog(title, onDone) {
  const pageTitle = document.title;
  window.addEventListener(
    "afterprint",
    () => {
      document.title = pageTitle;
      onDone();
    },
    { once: true }
  );
  document.title = title;
  window.print();
}

// Plain black-and-white copy of one recipe, placed outside the app so only it gets printed.
// It is hidden on screen (see the print styles in Recipes.module.css).
function PrintSheet({ recipe }) {
  return createPortal(
    <article className={styles.printSheet}>
      <h1>{recipe.title}</h1>
      {recipe.servings && <p>Servings: {recipe.servings}</p>}
      <h2>Ingredients</h2>
      <ul>
        {getIngredients(recipe.ingredients).map((ingredient, index) => (
          <li key={index}>{ingredient}</li>
        ))}
      </ul>
      <h2>Directions</h2>
      <ol>
        {getSteps(recipe.directions).map((step, index) => (
          <li key={index}>{step}</li>
        ))}
      </ol>
    </article>,
    document.body
  );
}

// Input fields shared by the new recipe form and the edit form
function RecipeFields({ recipe, onChange, idPrefix, labelClass }) {
  function handleChange(e) {
    onChange({ ...recipe, [e.target.name]: e.target.value });
  }

  return (
    <>
      <div>
        <label className={labelClass} htmlFor={`${idPrefix}-title`}>Recipe Title</label>
        <input
          id={`${idPrefix}-title`}
          name="title"
          className="steel-input"
          placeholder="e.g., Nebula Chili"
          maxLength={150}
          value={recipe.title}
          onChange={handleChange}
          required
        />
      </div>

      <div>
        <label className={labelClass} htmlFor={`${idPrefix}-servings`}>Servings (Optional)</label>
        <input
          id={`${idPrefix}-servings`}
          name="servings"
          className="steel-input"
          placeholder="e.g., 4 or 24 cookies"
          maxLength={50}
          value={recipe.servings}
          onChange={handleChange}
        />
      </div>

      <div>
        <label className={labelClass} htmlFor={`${idPrefix}-ingredients`}>Ingredients (One Per Line)</label>
        <textarea
          id={`${idPrefix}-ingredients`}
          name="ingredients"
          className={`steel-input ${styles.textarea}`}
          placeholder={"1 lb ground beef\n2 cans kidney beans\n1 tbsp chili powder"}
          value={recipe.ingredients}
          onChange={handleChange}
          required
        />
      </div>

      <div>
        <label className={labelClass} htmlFor={`${idPrefix}-directions`}>Directions (One Step Per Line)</label>
        <textarea
          id={`${idPrefix}-directions`}
          name="directions"
          className={`steel-input ${styles.textarea}`}
          placeholder={"Brown the beef over medium heat.\nAdd the beans and chili powder.\nSimmer for 30 minutes."}
          value={recipe.directions}
          onChange={handleChange}
          required
        />
      </div>
    </>
  );
}

// Recipes Page Component for storing and displaying the user's recipes
// Includes creation, editing, deletion, and search functionality
export default function Recipes({ user, setUser }) {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [notice, setNotice] = useState("");

  const [newRecipe, setNewRecipe] = useState(EMPTY_RECIPE);

  // Edit Recipe State
  const [editingId, setEditingId] = useState(null);
  const [editRecipe, setEditRecipe] = useState(EMPTY_RECIPE);

  // Recipe currently being printed, if any
  const [printRecipe, setPrintRecipe] = useState(null);

  useEffect(() => {
    if (!user?.id) return;
    api
      .getRecipes()
      .then((data) => setRecipes(data))
      .catch((err) => console.error("Error loading recipes:", err))
      .finally(() => setLoading(false));
  }, [user?.id]);

  // Function for displaying temporary notices to the user
  function showNotice(msg) {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4500);
  }

  // Function for handling the creation of a new recipe
  async function handleCreateRecipe(e) {
    e.preventDefault();
    const recipe = cleanRecipe(newRecipe);
    if (!isComplete(recipe)) return;
    try {
      const created = await api.createRecipe(recipe);
      setRecipes((prev) => [created, ...prev]);
      setNewRecipe(EMPTY_RECIPE);
      showNotice("RECIPE STORED IN GALLEY DATABASE.");

      // Sync recipes_stored, fuel, and any newly unlocked Recipe badges
      setUser(await api.checkSession());
    } catch (err) {
      console.error("Create recipe failed:", err);
      showNotice("RECIPE COULD NOT BE STORED. PLEASE TRY AGAIN.");
    }
  }

  // Function for initiating the edit mode for a specific recipe
  function startEdit(recipe) {
    setEditingId(recipe.id);
    setEditRecipe({ ...EMPTY_RECIPE, ...recipe, servings: recipe.servings || "" });
  }

  // Function for saving changes to a recipe
  async function handleSaveEdit(e, recipeId) {
    e.preventDefault();
    const recipe = cleanRecipe(editRecipe);
    if (!isComplete(recipe)) return;
    try {
      const updated = await api.updateRecipe(recipeId, recipe);
      setRecipes((prev) => prev.map((item) => (item.id === recipeId ? updated : item)));
      setEditingId(null);
      showNotice("RECIPE UPDATED.");
    } catch (err) {
      console.error("Update recipe failed:", err);
      showNotice("RECIPE COULD NOT BE UPDATED. PLEASE TRY AGAIN.");
    }
  }

  // Function for handling the deletion of a recipe
  async function handleDeleteRecipe(recipeId) {
    try {
      await api.deleteRecipe(recipeId);
      setRecipes((prev) => prev.filter((item) => item.id !== recipeId));
    } catch (err) {
      console.error("Delete recipe failed:", err);
      showNotice("RECIPE COULD NOT BE DELETED. PLEASE TRY AGAIN.");
    }
  }

  // Function for printing a single recipe
  function handlePrint(recipe) {
    flushSync(() => setPrintRecipe(recipe)); // The sheet must be on the page before printing starts
    openPrintDialog(recipe.title, () => setPrintRecipe(null));
  }

  // Filter recipes by title or ingredient
  const search = searchTerm.trim().toLowerCase();
  const filteredRecipes = recipes.filter(
    (recipe) =>
      recipe.title.toLowerCase().includes(search) ||
      recipe.ingredients.toLowerCase().includes(search)
  );

  return (
    <div>
      {printRecipe && <PrintSheet recipe={printRecipe} />}

      {notice && (
        <div className={`crt-screen ${styles.toastBanner}`} role="status">
          <span>🍲 {notice}</span>
          <button
            type="button"
            className={`steel-btn ${styles.smallBtn}`}
            onClick={() => setNotice("")}
          >
            BACK
          </button>
        </div>
      )}

      <div className={styles.layout}>
        {/* Left Column: New Recipe & Search */}
        <div className={styles.sidebar}>
          <RivetPanel title="New Recipe">
            <form onSubmit={handleCreateRecipe} className={styles.form}>
              <RecipeFields
                recipe={newRecipe}
                onChange={setNewRecipe}
                idPrefix="new-recipe"
                labelClass={styles.label}
              />
              <button type="submit" className="steel-btn btn-orange">
                Store Recipe
              </button>
            </form>
          </RivetPanel>

          <RivetPanel title="Search Recipes">
            <label className={styles.label} htmlFor="recipe-search">Title or Ingredient</label>
            <input
              id="recipe-search"
              className="steel-input"
              placeholder="Search recipes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </RivetPanel>
        </div>

        {/* Right Column: Stored Recipes, newest first */}
        <RivetPanel title={`Stored Recipes (${filteredRecipes.length})`}>
          {loading ? (
            <div className="crt-screen">ACCESSING GALLEY DATABASE...</div>
          ) : filteredRecipes.length === 0 ? (
            <div className="crt-screen">
              {recipes.length === 0 ? "NO RECIPES STORED YET." : "NO RECIPES MATCH YOUR SEARCH."}
            </div>
          ) : (
            <div className={styles.feed}>
              {filteredRecipes.map((recipe) => (
                <div key={recipe.id} className={`recessed-box ${styles.recipeCard}`}>
                  {editingId === recipe.id ? (
                    <form onSubmit={(e) => handleSaveEdit(e, recipe.id)} className={styles.form}>
                      <RecipeFields
                        recipe={editRecipe}
                        onChange={setEditRecipe}
                        idPrefix={`edit-recipe-${recipe.id}`}
                        labelClass={`${styles.label} ${styles.cardLabel}`}
                      />
                      <div className={styles.actions}>
                        <button
                          type="submit"
                          className={`steel-btn btn-orange ${styles.smallBtn}`}
                        >
                          Save Recipe
                        </button>
                        <button
                          type="button"
                          className={`steel-btn ${styles.smallBtn}`}
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className={styles.recipeHeader}>
                        <div>
                          {recipe.servings && (
                            <span className={styles.servingsTag}>Servings: {recipe.servings}</span>
                          )}
                          <h3 className={styles.recipeTitle}>{recipe.title}</h3>
                          <div className={styles.timestamp}>
                            STORED: {new Date(recipe.created_at).toLocaleString()}
                          </div>
                        </div>

                        <div className={styles.actions}>
                          <button
                            type="button"
                            className={`steel-btn ${styles.smallBtn}`}
                            onClick={() => handlePrint(recipe)}
                          >
                            Print
                          </button>
                          <button
                            type="button"
                            className={`steel-btn ${styles.smallBtn}`}
                            onClick={() => startEdit(recipe)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className={`steel-btn btn-red ${styles.smallBtn}`}
                            onClick={() => handleDeleteRecipe(recipe.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className={styles.recipeBody}>
                        <section>
                          <h4 className={styles.sectionTitle}>Ingredients</h4>
                          <ul className={styles.list}>
                            {getIngredients(recipe.ingredients).map((ingredient, index) => (
                              <li key={index}>{ingredient}</li>
                            ))}
                          </ul>
                        </section>
                        <section>
                          <h4 className={styles.sectionTitle}>Directions</h4>
                          <ol className={styles.list}>
                            {getSteps(recipe.directions).map((step, index) => (
                              <li key={index}>{step}</li>
                            ))}
                          </ol>
                        </section>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </RivetPanel>
      </div>
    </div>
  );
}