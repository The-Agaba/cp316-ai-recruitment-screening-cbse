import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../theme/ThemeContext';

interface ThemeToggleButtonProps {
  variant?: 'hero' | 'navbar';
}

export default function ThemeToggleButton({ variant = 'navbar' }: ThemeToggleButtonProps) {
  const { theme, isTransitioning, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      disabled={isTransitioning}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`theme-toggle-btn theme-toggle-${variant} ${isDark ? 'is-dark' : 'is-light'}`}
    >
      <span className="theme-icon-stage" aria-hidden="true">
        <Sun size={16} className="theme-icon theme-icon-sun" />
        <Moon size={16} className="theme-icon theme-icon-moon" />
      </span>
    </button>
  );
}
