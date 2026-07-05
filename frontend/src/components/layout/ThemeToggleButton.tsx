'use client';

import React from 'react';
import { MoonIcon, SunIcon } from '@heroicons/react/24/outline';
import { useTheme } from '../../context/ThemeContext';

const variantStyles = {
  sidebar:
    'w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-secondary-300 hover:bg-white/10 hover:text-white',
  panel:
    'w-full rounded-xl border border-secondary-200 bg-secondary-50 px-3 py-3 text-secondary-700 hover:bg-secondary-100 hover:text-secondary-900',
  topbar:
    'rounded-xl border border-secondary-200 bg-secondary-50 p-2.5 text-secondary-600 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-600',
};

interface ThemeToggleButtonProps {
  variant?: 'sidebar' | 'panel' | 'topbar';
  className?: string;
  onClick?: () => void;
}

const ThemeToggleButton = ({
  variant = 'panel',
  className = '',
  onClick,
}: ThemeToggleButtonProps) => {
  const { isDark, toggleTheme } = useTheme();
  const Icon = isDark ? SunIcon : MoonIcon;
  const nextModeLabel = isDark ? 'Switch to Light' : 'Switch to Dark';
  const currentModeLabel = isDark ? 'Dark mode active' : 'Light mode active';

  const handleClick = () => {
    toggleTheme();
    onClick?.();
  };

  if (variant === 'topbar') {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center transition-all duration-200 ${variantStyles[variant]} ${className}`}
        aria-label={nextModeLabel}
        title={nextModeLabel}
      >
        <Icon className="h-5 w-5" />
      </button>
    );
  }

  const isSidebarVariant = variant === 'sidebar';

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`flex items-center gap-3 transition-all duration-200 ${variantStyles[variant]} ${className}`}
      aria-label={nextModeLabel}
    >
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
          isSidebarVariant
            ? 'bg-white/10 text-white'
            : 'bg-primary-50 text-primary-600'
        }`}
      >
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0 flex-1 text-left">
        <p
          className={`text-sm font-semibold ${
            isSidebarVariant ? 'text-white' : 'text-secondary-900'
          }`}
        >
          {nextModeLabel}
        </p>
        <p
          className={`text-xs ${
            isSidebarVariant ? 'text-secondary-400' : 'text-secondary-500'
          }`}
        >
          {currentModeLabel}
        </p>
      </div>

      <span
        className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest ${
          isSidebarVariant
            ? 'bg-white/10 text-secondary-300'
            : 'bg-secondary-200 text-secondary-700'
        }`}
      >
        {isDark ? 'Dark' : 'Light'}
      </span>
    </button>
  );
};

export default ThemeToggleButton;

