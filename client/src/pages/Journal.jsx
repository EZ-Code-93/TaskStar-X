import { useState, useEffect } from "react";
import { api } from "../services/localApi";
import { getPlanetByIndex } from "../services/assetRegistry";
import RivetPanel from "../components/RivetPanel";
import styles from "../styles/Journal.module.css";

// Journal Page Component for managing and displaying ship's journal entries
// Includes creation, editing, deletion, and search functionality
// Displays current planet context for each journal entry
export default function Journal({ user, setUser }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [notice, setNotice] = useState("");

  // New Journal Entry State
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  // Edit Entry State
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const currentPlanet = getPlanetByIndex(user.current_planet_index);

  useEffect(() => {
    if (!user?.id) return;
    api
      .getJournal(user.id)
      .then((data) => setEntries(data))
      .catch((err) => console.error("Error loading ship journal:", err))
      .finally(() => setLoading(false));
  }, [user?.id]);

  // Function for displaying temporary notices to the user
  function showNotice(msg) {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4500);
  }

  // Function for handling the creation of a new journal entry
  async function handleCreateEntry(e) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    try {
      const created = await api.createJournal({
        title: title.trim(),
        content: content.trim(),
        planet_index: user.current_planet_index,
        user_id: user.id,
      });
      setEntries((prev) => [created, ...prev]);
      setTitle("");
      setContent("");

      // Sync journal_entries_count & check for newly unlocked Journal badges
      // Updates user state and displays appropriate notice based on badge unlock or entry creation
      const prevBadgeCount = (user.badges || []).length;
      const updatedUser = await api.checkSession();
      setUser(updatedUser);

      if ((updatedUser.badges || []).length > prevBadgeCount) {
        showNotice("COMMENDATION UNLOCKED: NEW SHIP'S JOURNAL BADGE AWARDED!");
      } else {
        showNotice(`CAPTAIN'S LOG RECORDED IN ORBIT ABOVE ${currentPlanet.name.toUpperCase()}.`);
      }
    } catch (err) {
      console.error("Create journal entry failed:", err);
    }
  }

  // Function for initiating the edit mode for a specific journal entry
  function startEdit(entry) {
    setEditingId(entry.id);
    setEditTitle(entry.title);
    setEditContent(entry.content);
  }

  // Function for canceling the edit mode and resetting edit state
  async function handleSaveEdit(e, entryId) {
    e.preventDefault();
    if (!editTitle.trim() || !editContent.trim()) return;
    try {
      const updated = await api.updateJournal(entryId, {
        title: editTitle.trim(),
        content: editContent.trim(),
      });
      setEntries((prev) => prev.map((item) => (item.id === entryId ? updated : item)));
      setEditingId(null);
      showNotice("JOURNAL ENTRY UPDATED.");
    } catch (err) {
      console.error("Update journal entry failed:", err);
    }
  }

  // Function for handling the deletion of a journal entry
  async function handleDeleteEntry(entryId) {
    try {
      await api.deleteJournal(entryId);
      setEntries((prev) => prev.filter((item) => item.id !== entryId));
    } catch (err) {
      console.error("Delete journal entry failed:", err);
    }
  }

  // Filter journal entries based on the search term entered by the user
  const filteredEntries = entries.filter(
    (entry) =>
      entry.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      {notice && (
        <div className={`crt-screen ${styles.toastBanner}`}>
          <span>📓 {notice}</span>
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
        {/* Left Column: New Captain's Log & Filter */}
        <div className={styles.sidebar}>
          <RivetPanel title="New Journal Entry">
            <div className={`crt-screen ${styles.orbitBanner}`}>
              <img
                src={currentPlanet.image}
                alt={currentPlanet.name}
                className={styles.orbitThumb}
              />
              <div className={styles.orbitMeta}>
                <div>CURRENT ORBITAL POSITION:</div>
                <div className={styles.orbitName}>
                  SECTOR {String(currentPlanet.index).padStart(2, "0")} •{" "}
                  {currentPlanet.name.toUpperCase()}
                </div>
              </div>
            </div>

            <form onSubmit={handleCreateEntry} className={styles.form}>
              <div>
                <label className={styles.label}>Entry Heading</label>
                <input
                  className="steel-input"
                  placeholder="e.g., Visited a new planet"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className={styles.label}>Personal Log & Reflections</label>
                <textarea
                  className={`steel-input ${styles.textarea}`}
                  placeholder="Record voyage reflections, discoveries, or daily thoughts..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="steel-btn btn-orange">
                Commit to Journal
              </button>
            </form>
          </RivetPanel>

          <RivetPanel title="Search Journal">
            <label className={styles.label}>Keyword Filter</label>
            <input
              className="steel-input"
              placeholder="Search journal entries..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </RivetPanel>
        </div>

        {/* Right Column: Chronological Journal Entries */}
        <RivetPanel title={`Journal Entries (${filteredEntries.length})`}>
          {loading ? (
            <div className="crt-screen">DECRYPTING PERSONAL LOGS...</div>
          ) : filteredEntries.length === 0 ? (
            <div className="crt-screen">NO JOURNAL ENTRIES RECORDED YET.</div>
          ) : (
            <div className={styles.feed}>
              {filteredEntries.map((entry) => {
                const entryPlanet = entry.planet_index
                  ? getPlanetByIndex(entry.planet_index)
                  : null;

                return (
                  <div key={entry.id} className={`recessed-box ${styles.entryCard}`}>
                    {editingId === entry.id ? (
                      <form
                        onSubmit={(e) => handleSaveEdit(e, entry.id)}
                        className={styles.editForm}
                      >
                        <input
                          className="steel-input"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          required
                        />
                        <textarea
                          className={`steel-input ${styles.textarea}`}
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          required
                        />
                        <div className={styles.actions}>
                          <button
                            type="submit"
                            className={`steel-btn btn-orange ${styles.smallBtn}`}
                          >
                            Save Entry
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
                        <div className={styles.entryHeader}>
                          <div>
                            {entryPlanet && (
                              <span className={styles.sectorTag}>
                                SECTOR {String(entryPlanet.index).padStart(2, "0")} •{" "}
                                {entryPlanet.name}
                              </span>
                            )}
                            <h3 className={styles.entryTitle}>{entry.title}</h3>
                            <div className={styles.timestamp}>
                              RECORDED: {new Date(entry.created_at).toLocaleString()}
                            </div>
                          </div>

                          <div className={styles.actions}>
                            <button
                              type="button"
                              className={`steel-btn ${styles.smallBtn}`}
                              onClick={() => startEdit(entry)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className={`steel-btn btn-red ${styles.smallBtn}`}
                              onClick={() => handleDeleteEntry(entry.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <p className={styles.entryContent}>{entry.content}</p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </RivetPanel>
      </div>
    </div>
  );
}
