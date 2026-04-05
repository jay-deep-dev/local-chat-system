'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { ReactNode, CSSProperties } from 'react'

interface PageTransitionProps {
  children: ReactNode
  className?: string
  style?: React.CSSProperties
}

export default function PageTransition({ children, className = '', style }: PageTransitionProps) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        initial={{ opacity: 0, y: 40, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: -20, filter: 'blur(8px)' }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className={className}
        style={style}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
