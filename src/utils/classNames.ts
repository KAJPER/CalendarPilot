import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Utility function to merge class names with Tailwind CSS conflict resolution
 * Combines clsx for conditional classes and tailwind-merge for conflict resolution
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Generate priority-based class names
 */
export const getPriorityClasses = (priority: string) => {
  const priorityMap = {
    p1: 'border-priority-p1-500 bg-priority-p1-50 text-priority-p1-700',
    p2: 'border-priority-p2-500 bg-priority-p2-50 text-priority-p2-700',
    p3: 'border-priority-p3-500 bg-priority-p3-50 text-priority-p3-700',
    p4: 'border-priority-p4-500 bg-priority-p4-50 text-priority-p4-700',
    p5: 'border-priority-p5-500 bg-priority-p5-50 text-priority-p5-700',
  };

  return priorityMap[priority as keyof typeof priorityMap] || priorityMap.p3;
};

/**
 * Generate priority badge class names
 */
export const getPriorityBadgeClasses = (priority: string) => {
  const priorityMap = {
    p1: 'bg-priority-p1-500 text-white',
    p2: 'bg-priority-p2-500 text-white',
    p3: 'bg-priority-p3-500 text-white',
    p4: 'bg-priority-p4-500 text-white',
    p5: 'bg-priority-p5-500 text-white',
  };

  return priorityMap[priority as keyof typeof priorityMap] || priorityMap.p3;
};

/**
 * Generate button variant class names
 */
export const getButtonClasses = (variant: 'primary' | 'secondary' | 'ghost' | 'danger' = 'primary', size: 'sm' | 'md' | 'lg' = 'md') => {
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
    secondary: 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-blue-500',
    ghost: 'text-gray-600 hover:bg-gray-100 focus:ring-blue-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return cn(
    'inline-flex items-center justify-center rounded-lg font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed',
    variants[variant],
    sizes[size]
  );
};

/**
 * Generate card class names
 */
export const getCardClasses = (variant: 'default' | 'elevated' | 'outlined' = 'default') => {
  const variants = {
    default: 'bg-white rounded-lg border border-border-light shadow-soft',
    elevated: 'bg-white rounded-lg shadow-medium',
    outlined: 'bg-white rounded-lg border-2 border-border-medium',
  };

  return variants[variant];
};

/**
 * Generate input class names
 */
export const getInputClasses = (error?: boolean, disabled?: boolean) => {
  return cn(
    'w-full px-3 py-2 border rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-opacity-50',
    error ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500',
    disabled && 'bg-gray-50 cursor-not-allowed opacity-50'
  );
};

/**
 * Generate status indicator class names
 */
export const getStatusClasses = (status: 'success' | 'warning' | 'error' | 'info') => {
  const statusMap = {
    success: 'bg-green-100 text-green-800 border-green-200',
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    error: 'bg-red-100 text-red-800 border-red-200',
    info: 'bg-blue-100 text-blue-800 border-blue-200',
  };

  return cn('px-2 py-1 rounded-full text-xs font-medium border', statusMap[status]);
};

/**
 * Generate animation class names
 */
export const getAnimationClasses = (animation: 'fade-in' | 'slide-up' | 'slide-down' | 'bounce-gentle') => {
  const animationMap = {
    'fade-in': 'animate-fade-in',
    'slide-up': 'animate-slide-up',
    'slide-down': 'animate-slide-down',
    'bounce-gentle': 'animate-bounce-gentle',
  };

  return animationMap[animation];
};

/**
 * Generate responsive grid classes
 */
export const getGridClasses = (cols: number | { sm?: number; md?: number; lg?: number; xl?: number }) => {
  if (typeof cols === 'number') {
    return `grid-cols-${cols}`;
  }

  return cn(
    cols.sm && `grid-cols-${cols.sm}`,
    cols.md && `md:grid-cols-${cols.md}`,
    cols.lg && `lg:grid-cols-${cols.lg}`,
    cols.xl && `xl:grid-cols-${cols.xl}`
  );
};

/**
 * Generate text truncation classes
 */
export const getTruncateClasses = (lines?: number) => {
  if (!lines || lines === 1) {
    return 'truncate';
  }

  return `line-clamp-${lines}`;
};