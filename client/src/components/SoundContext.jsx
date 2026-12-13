import { createContext, useContext, useState, useRef, useEffect } from "react";
import pageTransitionSound from "../assets/sounds/PageTransitionSound.mp3";
import buttonClickSound from "../assets/sounds/ButtonClick.mp3";

const SoundContext = createContext();

export function SoundProvider({ children }) {
  // Save preference in localStorage so it persists across refreshes
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem("soundEnabled");
    return saved !== null ? JSON.parse(saved) : true;
  });

  const transitionAudioRef = useRef(null);
  const buttonAudioRef = useRef(null);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem("soundEnabled", JSON.stringify(next));
      return next;
    });
  };

  const playTransition = () => {
    if (!soundEnabled) return;
    if (!transitionAudioRef.current) {
      transitionAudioRef.current = new Audio(pageTransitionSound);
      transitionAudioRef.current.volume = 0.25;
    }
    transitionAudioRef.current.currentTime = 0;
    transitionAudioRef.current.play().catch(() => {});
  };

  const playClick = () => {
    if (!soundEnabled) return;
    if (!buttonAudioRef.current) {
      buttonAudioRef.current = new Audio(buttonClickSound);
      buttonAudioRef.current.volume = 0.4;
    }
    buttonAudioRef.current.currentTime = 0;
    buttonAudioRef.current.play().catch(() => {});
  };

  useEffect(() => {
    const handleGlobalClick = (e) => {
      if (e.target.closest("button")) {
        playClick();
      }
    };
    window.addEventListener("click", handleGlobalClick);
    return () => window.removeEventListener("click", handleGlobalClick);
  }, [soundEnabled]);

  return (
    <SoundContext.Provider value={{ soundEnabled, toggleSound, playTransition, playClick }}>
      {children}
    </SoundContext.Provider>
  );
}

export const useSound = () => useContext(SoundContext);