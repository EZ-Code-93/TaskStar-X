import { useState, useEffect } from "react";
import { api } from "../services/localApi";
import RivetPanel from "../components/RivetPanel";
import styles from "../styles/Notes.module.css";

// Notes Page Component for managing mission logs
// Supports creating, editing, deleting, and searching notes
// Displays notices for user actions and badge unlocks
// Integrates with the user's session to track badge progress
export default function Notes({ user, setUser }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [notice, setNotice] = useState("");

  // Create Note State
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  // Edit Note State
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  useEffect(() => {
    if (!user?.id) return;
    api
      .getNotes(user.id)
      .then((data) => setNotes(data))
      .catch((err) => console.error("Error loading mission logs:", err))
      .finally(() => setLoading(false));
  }, [user?.id]);

  function showNotice(msg) {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4500);
  }

  // function for handling the creation of a new note
  // Validates input and updates the notes state upon successful creation
  async function handleCreateNote(e) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    try {
      const created = await api.createNote({
        title: title.trim(),
        content: content.trim(),
        user_id: user.id,
      });
      setNotes((prev) => [created, ...prev]);
      setTitle("");
      setContent("");

      // Refresh user session to sync notes_created counter & any newly unlocked badges
      const prevBadgeCount = (user.badges || []).length;
      const updatedUser = await api.checkSession();
      setUser(updatedUser);

      if ((updatedUser.badges || []).length > prevBadgeCount) {
        showNotice("COMMENDATION UNLOCKED: NEW MISSION LOG BADGE AWARDED!");
      } else {
        showNotice("LOG ENTRY TRANSMITTED TO SHIP ARCHIVES.");
      }
    } catch (err) {
      console.error("Create note failed:", err);
    }
  }

  function startEdit(note) {
    setEditingId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
  }

  // function for initiating the edit of a note
  // Populates the edit form with the note's current data
  async function handleSaveEdit(e, noteId) {
    e.preventDefault();
    if (!editTitle.trim() || !editContent.trim()) return;
    try {
      const updated = await api.updateNote(noteId, {
        title: editTitle.trim(),
        content: editContent.trim(),
      });
      setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
      setEditingId(null);
      showNotice("LOG ENTRY UPDATED.");
    } catch (err) {
      console.error("Update note failed:", err);
    }
  }

  // function for handling the deletion of a note
  // Updates the notes state upon successful deletion
  async function handleDeleteNote(noteId) {
    try {
      await api.deleteNote(noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    } catch (err) {
      console.error("Delete note failed:", err);
    }
  }

  // Filter notes based on the search term entered by the user
  // Matches against both the title and content of each note
  const filteredNotes = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      {notice && (
        <div className={`crt-screen ${styles.toastBanner}`}>
          <span>📡 {notice}</span>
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
        {/* Left Column: New Log Entry & Search */}
        <div className={styles.sidebar}>
          <RivetPanel title="Record Mission Log">
            <form onSubmit={handleCreateNote} className={styles.form}>
              <div>
                <label className={styles.label}>Log Subject</label>
                <input
                  className="steel-input"
                  placeholder="e.g., Propulsion Diagnostics"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className={styles.label}>Telemetry & Field Notes</label>
                <textarea
                  className={`steel-input ${styles.textarea}`}
                  placeholder="Enter technical observations, coordinates, or reminders..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="steel-btn btn-orange">
                Archive Log Entry
              </button>
            </form>
          </RivetPanel>

          <RivetPanel title="Search Archives">
            <label className={styles.label}>Keyword Filter</label>
            <input
              className="steel-input"
              placeholder="Search mission logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </RivetPanel>
        </div>

        {/* Right Column: Archived Logs */}
        <RivetPanel title={`Mission Log Archives (${filteredNotes.length})`}>
          {loading ? (
            <div className="crt-screen">ACCESSING SHIP DATA CORE...</div>
          ) : filteredNotes.length === 0 ? (
            <div className="crt-screen">NO MISSION LOGS FOUND IN ARCHIVE.</div>
          ) : (
            <div className={styles.feed}>
              {filteredNotes.map((note) => (
                <div key={note.id} className={`recessed-box ${styles.noteCard}`}>
                  {editingId === note.id ? (
                    <form
                      onSubmit={(e) => handleSaveEdit(e, note.id)}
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
                        <button type="submit" className={`steel-btn btn-orange ${styles.smallBtn}`}>
                          Save Revision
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
                      <div className={styles.noteHeader}>
                        <div>
                          <h3 className={styles.noteTitle}>{note.title}</h3>
                          <div className={styles.timestamp}>
                            LOGGED: {new Date(note.created_at).toLocaleString()}
                          </div>
                        </div>

                        <div className={styles.actions}>
                          <button
                            type="button"
                            className={`steel-btn ${styles.smallBtn}`}
                            onClick={() => startEdit(note)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className={`steel-btn btn-red ${styles.smallBtn}`}
                            onClick={() => handleDeleteNote(note.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <p className={styles.noteContent}>{note.content}</p>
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