"use client"

import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface DuoButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'gold'
  size?: 'sm' | 'md' | 'lg'
}

const variantStyles = {
  primary: 'bg-duo-green text-white border-b-4 border-b-duo-green-dark hover:brightness-105 active:border-b-0 active:mt-1',
  secondary: 'bg-white text-duo-navy border-2 border-duo-border border-b-4 hover:bg-duo-gray active:border-b-2 active:mt-0.5',
  danger: 'bg-duo-red text-white border-b-4 border-b-red-700 hover:brightness-105 active:border-b-0 active:mt-1',
  gold: 'bg-duo-gold text-duo-navy border-b-4 border-b-yellow-600 hover:brightness-105 active:border-b-0 active:mt-1',
}

const sizeStyles = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-6 py-3 text-base',
  lg: 'px-8 py-4 text-lg',
}

export const DuoButton = forwardRef<HTMLButtonElement, DuoButtonProps>(
  ({ className, variant = 'primary', size = 'md', children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'font-bold rounded-2xl transition-all duration-100 uppercase tracking-wide',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:border-b-4 disabled:active:mt-0',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        disabled={disabled}
        {...props}
      >
        {children}
      </button>
    )
  }
)

DuoButton.displayName = 'DuoButton'
