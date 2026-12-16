import { createContext, useContext, useState, useRef, useEffect, useCallback } from "react";
import pageTransitionSound from "../assets/sounds/PageTransitionSound.mp3";
import buttonClickSound from "../assets/sounds/ButtonClick.mp3";
import badgeSound from "../assets/sounds/BadgeSound.mp3";
import missionCompleteSound from "../assets/sounds/MissionComplete.mp3";

const SoundContext = createContext();

export function SoundProvider({ children }) {
  // Save preference in localStorage so it persists across refreshes
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem("soundEnabled");
    return saved !== null ? JSON.parse(saved) : true;
  });

  const transitionAudioRef = useRef(null);
  const buttonAudioRef = useRef(null);
  const badgeAudioRef = useRef(null);
  const missionCompleteAudioRef = useRef(null);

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

  useEffect(() => {
    const audio = new Audio(badgeSound);
    audio.preload = "auto";
    audio.volume = 0.7;
    badgeAudioRef.current = audio;
  }, []);

  const playBadgeUnlock = useCallback(() => {
    if (!soundEnabled || !badgeAudioRef.current) return;
    badgeAudioRef.current.currentTime = 0;
    badgeAudioRef.current.play().catch(() => {
      // Ignore autoplay blocks if triggered before a user gesture
    });
  }, [soundEnabled]);

  useEffect(() => {
    const audio = new Audio(missionCompleteSound);
    audio.preload = "auto";
    audio.volume = 0.65;
    missionCompleteAudioRef.current = audio;
  }, []);

  const playMissionComplete = useCallback(() => {
    if (!soundEnabled || !missionCompleteAudioRef.current) return;
    missionCompleteAudioRef.current.currentTime = 0;
    missionCompleteAudioRef.current.play().catch(() => {
      // Ignore autoplay blocks if triggered before a user gesture
    });
  }, [soundEnabled]);

  return (
    <SoundContext.Provider value={{ soundEnabled, toggleSound, playTransition, playClick, playBadgeUnlock, playMissionComplete }}>
      {children}
    </SoundContext.Provider>
  );
}

export const useSound = () => useContext(SoundContext);