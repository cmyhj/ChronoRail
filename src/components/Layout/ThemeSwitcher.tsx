import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, Moon, Palette, Sparkles, Sun } from 'lucide-react';
import { THEMES, type Theme } from '../../hooks/useTheme';

const icons = { dark: Moon, light: Sun, gaming: Sparkles };

interface ThemeSwitcherProps {
  theme: Theme;
  onChange: (theme: Theme) => void;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ theme, onChange }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const ActiveIcon = icons[theme];

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center justify-center gap-1.5 h-8 px-2 text-fg-2 hover:text-fg hover:bg-surface-hover rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        aria-label={`切换主题，当前为${THEMES.find((item) => item.id === theme)?.label}`}
        aria-expanded={open}
        aria-controls={menuId}
        title="切换主题"
      >
        <ActiveIcon size={16} />
        <span className="hidden xl:inline text-xs">{THEMES.find((item) => item.id === theme)?.label}</span>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="选择界面主题"
          className="absolute right-0 top-11 w-64 rounded-xl border border-line bg-panel p-2 shadow-2xl animate-modal-in origin-top-right"
        >
          <div className="flex items-center gap-2 px-2.5 py-2 mb-1">
            <Palette size={15} className="text-accent" />
            <div>
              <p className="text-xs font-semibold text-fg">界面主题</p>
              <p className="text-[10px] text-fg-3">选择后会自动保存</p>
            </div>
          </div>
          {THEMES.map((item) => {
            const Icon = icons[item.id];
            const active = item.id === theme;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onChange(item.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-lg text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                  active ? 'bg-accent/10 text-fg' : 'text-fg-2 hover:bg-surface-hover hover:text-fg'
                }`}
              >
                <span className={`theme-preview theme-preview-${item.id}`} aria-hidden="true">
                  <Icon size={14} />
                </span>
                <span className="flex-1">
                  <span className="block text-xs font-medium">{item.label}</span>
                  <span className="block text-[10px] text-fg-3">{item.description}</span>
                </span>
                {active && <Check size={15} className="text-accent" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
