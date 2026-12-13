import { motion } from "framer-motion";

export default function PresentGiftIcon({ className = "w-5 h-5", animated = true }: { className?: string; animated?: boolean }) {
  const icon = <svg viewBox="0 0 64 64" className={className} aria-hidden="true"><path d="M8 25h48v31H8z" fill="currentColor" opacity=".9" /><path d="M5 18h54v12H5z" fill="currentColor" /><path d="M30 18h4v38h-4z" fill="#fff" opacity=".8" /><path d="M32 18c-9-1-16-5-13-11 2-4 9-2 13 8 4-10 11-12 13-8 3 6-4 10-13 11Z" fill="#fff" opacity=".95" /></svg>;
  return animated ? <motion.span animate={{ rotate: [-4, 4, -4] }} transition={{ repeat: Infinity, duration: 2.8 }}>{icon}</motion.span> : icon;
}
