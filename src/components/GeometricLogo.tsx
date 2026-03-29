import { motion } from "framer-motion";

const GeometricLogo = ({ className = "", size = 48 }: { className?: string; size?: number }) => {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      initial={{ opacity: 0, rotateY: -90 }}
      animate={{ opacity: 1, rotateY: 0 }}
      transition={{ duration: 1, ease: "easeOut" }}
    >
      {/* Geometric wireframe shape inspired by Visual Feeder */}
      <motion.path
        d="M50 10 L85 30 L85 70 L50 90 L15 70 L15 30 Z"
        stroke="hsl(38, 80%, 55%)"
        strokeWidth="1.5"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2, ease: "easeInOut" }}
      />
      <motion.path
        d="M50 10 L50 90 M15 30 L85 70 M85 30 L15 70"
        stroke="hsl(38, 80%, 55%)"
        strokeWidth="0.8"
        opacity={0.5}
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2, delay: 0.5, ease: "easeInOut" }}
      />
      <motion.circle
        cx="50" cy="10" r="2"
        fill="hsl(38, 80%, 55%)"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 1.5 }}
      />
      <motion.circle
        cx="85" cy="30" r="2"
        fill="hsl(38, 80%, 55%)"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 1.6 }}
      />
      <motion.circle
        cx="50" cy="90" r="2"
        fill="hsl(38, 80%, 55%)"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 1.7 }}
      />
      <motion.circle
        cx="15" cy="70" r="2"
        fill="hsl(38, 80%, 55%)"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 1.8 }}
      />
    </motion.svg>
  );
};

export default GeometricLogo;
