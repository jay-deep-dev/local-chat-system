'use client'
import { motion, HTMLMotionProps } from 'framer-motion'
import { ReactNode } from 'react'

interface GlassCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children: ReactNode
  tilt?: boolean
  glow?: boolean
}

export default function GlassCard({
  children,
  tilt = false,
  glow = false,
  className = '',
  ...props
}: GlassCardProps) {
  return (
    <motion.div
      whileHover={tilt ? { rotateX: 2, rotateY: -2, scale: 1.01 } : {}}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className={`
        backdrop-blur-xl bg-white/5 border border-white/10
        rounded-2xl overflow-hidden
        ${glow ? 'shadow-[0_0_40px_var(--color-primary)/15]' : 'shadow-xl'}
        ${className}
      `}
      style={{ transformStyle: 'preserve-3d' }}
      {...props}
    >
      {children}
    </motion.div>
  )
}
