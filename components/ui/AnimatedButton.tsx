'use client'
import { motion, HTMLMotionProps } from 'framer-motion'
import { ReactNode } from 'react'

interface AnimatedButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  glow?: boolean
}

const variants = {
  primary: 'bg-[var(--color-primary)] text-black font-semibold',
  secondary: 'bg-[var(--color-surface)] border border-[var(--color-primary)]/40 text-[var(--color-text)]',
  ghost: 'bg-transparent text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10',
  danger: 'bg-red-600/20 border border-red-500/40 text-red-400',
}

const sizes = {
  sm: 'px-3 py-1.5 text-sm rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-8 py-3.5 text-base rounded-2xl',
}

export default function AnimatedButton({
  children,
  variant = 'primary',
  size = 'md',
  glow = false,
  className = '',
  ...props
}: AnimatedButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      className={`
        relative inline-flex items-center justify-center gap-2
        transition-all duration-200 cursor-pointer select-none
        disabled:opacity-40 disabled:cursor-not-allowed
        ${variants[variant]} ${sizes[size]}
        ${glow ? 'shadow-[0_0_20px_var(--color-primary)] hover:shadow-[0_0_35px_var(--color-primary)]' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </motion.button>
  )
}
