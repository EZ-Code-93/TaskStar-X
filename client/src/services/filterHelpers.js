import { useState } from "react";

// --- Saved Filter Hook ---
// Works like useState, but remembers the choice in localStorage for each user.
// If the saved value is missing or no longer a valid option, it uses the default.
export function useSavedFilter(userId, name, options, defaultValue) {
  const storageKey = `taskstarx_filter_${name}_${userId}`;

  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return options.includes(saved) ? saved : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  function updateValue(nextValue) {
    setValue(nextValue);
    try {
      localStorage.setItem(storageKey, nextValue);
    } catch {
      // Ignore storage errors; the filter still works until the page changes
    }
  }

  return [value, updateValue];
}