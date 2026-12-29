import { createContext, useContext, useState, useRef, useEffect, useCallback } from "react";
import pageTransitionSound from "../assets/sounds/PageTransitionSound.mp3";
import buttonClickSound from "../assets/sounds/ButtonClick.mp3";
import badgeSound from "../assets/sounds/BadgeSound.mp3";
import missionCompleteSound from "../assets/sounds/MissionComplete.mp3";
import objectiveCompleteSound from "../assets/sounds/ObjectiveComplete.mp3";
import planetaryTravelSound from "../assets/sounds/PlanetaryTravel.mp3";

// Sound Context for managing and playing application sounds
const SoundContext = createContext();

// Sound Provider Component for wrapping the application and providing sound controls and playback functions
export function SoundProvider({ children }) {
  // Save preference in localStorage so it persists across refreshes
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem("soundEnabled");
    return saved !== null ? JSON.parse(saved) : true;
  });
  // References to audio elements for different sounds
  const transitionAudioRef = useRef(null);
  const buttonAudioRef = useRef(null);
  const badgeAudioRef = useRef(null);
  const missionCompleteAudioRef = useRef(null);
  const objectiveCompleteAudioRef = useRef(null);
  const planetaryTravelAudioRef = useRef(null);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem("soundEnabled", JSON.stringify(next));
      return next;
    });
  };

  // Play the page transition sound
  const playTransition = () => {
    if (!soundEnabled) return;
    if (!transitionAudioRef.current) {
      transitionAudioRef.current = new Audio(pageTransitionSound);
      transitionAudioRef.current.volume = 0.25;
    }
    transitionAudioRef.current.currentTime = 0;
    transitionAudioRef.current.play().catch(() => {});
  };

  // Play the button click sound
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

  // Play the badge unlock sound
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

  // Play the mission complete sound
  const playMissionComplete = useCallback(() => {
    if (!soundEnabled || !missionCompleteAudioRef.current) return;
    missionCompleteAudioRef.current.currentTime = 0;
    missionCompleteAudioRef.current.play().catch(() => {
      // Ignore autoplay blocks if triggered before a user gesture
    });
  }, [soundEnabled]);

  useEffect(() => {
    const audio = new Audio(objectiveCompleteSound);
    audio.preload = "auto";
    audio.volume = 0.6;
    objectiveCompleteAudioRef.current = audio;
  }, []);

  // Play the objective complete sound
  const playObjectiveComplete = useCallback(() => {
    if (!soundEnabled || !objectiveCompleteAudioRef.current) return;
    objectiveCompleteAudioRef.current.currentTime = 0;
    objectiveCompleteAudioRef.current.play().catch(() => {
      // Ignore autoplay blocks if triggered before a user gesture
    });
  }, [soundEnabled]);

  useEffect(() => {
    const audio = new Audio(planetaryTravelSound);
    audio.preload = "auto";
    audio.volume = 0.7;
    planetaryTravelAudioRef.current = audio;
  }, []);

  // Play the planetary travel sound
  const playPlanetaryTravel = useCallback(() => {
    if (!soundEnabled || !planetaryTravelAudioRef.current) return;
    planetaryTravelAudioRef.current.currentTime = 0;
    planetaryTravelAudioRef.current.play().catch(() => {
      // Ignore autoplay blocks if triggered before a user gesture
    });
  }, [soundEnabled]);

  // Stop the planetary travel sound if a jump is cut short
  const stopPlanetaryTravel = useCallback(() => {
    planetaryTravelAudioRef.current?.pause();
  }, []);

  return (
    <SoundContext.Provider value={{ soundEnabled, toggleSound, playTransition, playClick, playBadgeUnlock, playMissionComplete, playObjectiveComplete, playPlanetaryTravel, stopPlanetaryTravel }}>
      {children}
    </SoundContext.Provider>
  );
}

export const useSound = () => useContext(SoundContext);