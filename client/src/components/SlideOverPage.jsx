import { useRef } from "react";
import { motion } from "motion/react";
import pageTransitionSound from "../assets/sounds/PageTransitionSound.mp3";

export default function SlideOverPage({ children }) {
  const audioRef = useRef(null);

  const playTransitionSound = () => {
    if (!audioRef.current) {
      audioRef.current = new Audio(pageTransitionSound);
      audioRef.current.volume = 0.4;
    }
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => {});
  };

  return (
    <motion.div
      initial={{ x: "100%", zIndex: 10 }}
      animate={{ x: 0, zIndex: 10 }}
      exit={{
        x: 0,
        zIndex: 1,
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        transition: { duration: 0.4 },
      }}
      transition={{ type: "tween", ease: "easeInOut", duration: 0.4 }}
      onAnimationStart={playTransitionSound}
      style={{
        position: "relative",
        width: "100%",
        backgroundColor: "var(--app-chassis-bg)",
      }}
    >
      {children}
    </motion.div>
  );
}