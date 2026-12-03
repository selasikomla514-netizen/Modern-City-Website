import type { ReactNode } from 'react';
import { motion } from 'motion/react';

export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  duration?: number;
}

/**
 * Scroll-triggered editorial fade + gentle vertical rise (15-20% viewport visibility).
 */
export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 24,
  duration = 0.72,
}: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration, delay, ease: EASE_EDITORIAL }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerGroupProps {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delayChildren?: number;
}

export function StaggerGroup({
  children,
  className = '',
  stagger = 0.09,
  delayChildren = 0.04,
}: StaggerGroupProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
            delayChildren,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
}

export function StaggerItem({ children, className = '' }: StaggerItemProps) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.65, ease: EASE_EDITORIAL },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface ImageRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Clipped editorial image reveal with gentle scale settle (1.04 -> 1.0).
 */
export function ImageReveal({ children, className = '', delay = 0.06 }: ImageRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.04 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.9, delay, ease: EASE_EDITORIAL }}
      className={`overflow-hidden ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface HeroImageMotionProps {
  children: ReactNode;
  className?: string;
}

/**
 * Immediate controlled hero background settle (never obscures initial paint).
 */
export function HeroImageMotion({ children, className = '' }: HeroImageMotionProps) {
  return (
    <motion.div
      initial={{ opacity: 0.72, scale: 1.04 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1.05, ease: EASE_EDITORIAL }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface HeroItemProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
}

export function HeroReveal({
  children,
  className = '',
  delay = 0,
  duration = 0.68,
}: HeroItemProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration, delay, ease: EASE_EDITORIAL }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
