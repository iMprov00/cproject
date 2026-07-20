import { Moon, Sun } from "lucide-react";
import type { ThemeMode } from "../types";

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export const ThemeToggle = ({ theme, onToggle }: ThemeToggleProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={theme === "light"}
    aria-label="Переключить тему"
    onClick={onToggle}
    className="min-h-11 min-w-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--text)] transition hover:bg-[var(--elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
  >
    {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
  </button>
);
