import { useState, useEffect, useRef } from "react";
import { useSound } from "../components/SoundContext.jsx";

// --- Badge Management Helpers ---
// Functions for handling badge keys and local storage of seen badges
function getBadgeKey(badge) {
  if (!badge) return null;
  if (typeof badge === "string") return badge;
  return badge.badge_key || badge.key || badge.id || badge.name || null;
}

function loadSeenBadgeKeys(userId) {
  try {
    const raw = localStorage.getItem(`taskstarx_seen_badges_${userId}`);
    return raw ? new Set(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function saveSeenBadgeKeys(userId, keySet) {
  try {
    localStorage.setItem(
      `taskstarx_seen_badges_${userId}`,
      JSON.stringify([...keySet])
    );
  } catch {
    // Ignore storage quota errors
  }
}

// --- Badge Notification Hook ---
// Watches the user's badges, queues newly earned ones, and handles dismissal
export function useBadgeQueue(user) {
  const { playBadgeUnlock } = useSound();
  const [badgeQueue, setBadgeQueue] = useState([]);
  const trackedUserIdRef = useRef(null);
  const prevBadgeKeysRef = useRef(new Set());

  useEffect(() => {
    if (!user?.id) {
      trackedUserIdRef.current = null;
      prevBadgeKeysRef.current = new Set();
      setBadgeQueue([]);
      return;
    }

    // Do not wipe seen keys if a partial user update omits `badges`
    if (!Array.isArray(user.badges)) return;

    // Collect the current badge keys for easy comparison
    const currentKeys = user.badges.map(getBadgeKey).filter(Boolean);

    // First load for this user: set a baseline without showing popups
    if (trackedUserIdRef.current !== user.id) {
      trackedUserIdRef.current = user.id;
      const saved = loadSeenBadgeKeys(user.id);
      const baseline = saved
        ? new Set([...saved, ...currentKeys])
        : new Set(currentKeys);
      prevBadgeKeysRef.current = baseline;
      saveSeenBadgeKeys(user.id, baseline);
      return;
    }

    // Determine which badges have been newly earned since the last check
    const newlyEarned = user.badges.filter((badge) => {
      const key = getBadgeKey(badge);
      return key && !prevBadgeKeysRef.current.has(key);
    });

    if (newlyEarned.length === 0) return;

    // Update the set of seen badge keys with the newly earned badges
    const updatedSeen = new Set([...prevBadgeKeysRef.current, ...currentKeys]);
    prevBadgeKeysRef.current = updatedSeen;
    saveSeenBadgeKeys(user.id, updatedSeen);

    setBadgeQueue((prev) => [...prev, ...newlyEarned]);
    playBadgeUnlock();
  }, [user?.id, user?.badges, playBadgeUnlock]);

  // --- Badge Dismiss Handler ---
  // Removes the top badge from the queue and plays the unlock sound if more badges remain
  function handleDismissBadge() {
    if (badgeQueue.length > 1) playBadgeUnlock();
    setBadgeQueue((prev) => prev.slice(1));
  }

  return { badgeQueue, handleDismissBadge };
}