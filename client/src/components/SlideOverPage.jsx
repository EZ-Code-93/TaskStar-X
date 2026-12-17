import { motion } from "motion/react";

// Slide-Over Page Component for displaying content in a sliding panel from the side
export default function SlideOverPage({ children }) {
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