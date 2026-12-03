import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '@/lib/cn'

type ButtonVariant = 'primary' | 'secondary' | 'ghost'
type ButtonSize = 'sm' | 'md' | 'lg'

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-verdant text-moonstone border border-verdant-muted hover:bg-verdant-muted/80 hover:border-verdant-soft font-medium',
  secondary:
    'bg-nocturne-surface/90 text-moonstone border border-hairline-strong hover:border-verdant-soft/50 hover:bg-nocturne-elevated hover:text-verdant-soft',
  ghost:
    'bg-transparent text-moonstone-secondary border border-transparent hover:text-moonstone hover:bg-nocturne-elevated/60 hover:border-hairline',
}

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-4 py-2 text-xs font-medium tracking-[0.04em]',
  md: 'min-h-[44px] px-6 py-2.5 text-sm font-medium tracking-[0.01em]',
  lg: 'min-h-[48px] px-7 py-3 text-sm font-medium tracking-[0.01em]',
}

const baseButtonClasses =
  'inline-flex items-center justify-center gap-2.5 rounded-[4px] transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  children: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(baseButtonClasses, variantStyles[variant], sizeStyles[size], className)}
      {...props}
    >
      {children}
    </button>
  )
}

interface LinkButtonProps extends LinkProps {
  variant?: ButtonVariant
  size?: ButtonSize
  children: ReactNode
}

export function LinkButton({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: LinkButtonProps) {
  return (
    <Link
      className={cn(baseButtonClasses, variantStyles[variant], sizeStyles[size], className)}
      {...props}
    >
      {children}
    </Link>
  )
}
