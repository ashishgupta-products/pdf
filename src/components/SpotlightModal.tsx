import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, ArrowRight, X } from 'lucide-react';
import { TOOLS, getCategoryMeta } from '../data/catalog';
import { ToolIcon } from './ToolIcons';

interface SpotlightModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTool: (toolId: string) => void;
}

export const SpotlightModal: React.FC<SpotlightModalProps> = ({
  open,
  onClose,
  onSelectTool,
}) => {
  const [query, setQuery] = useState('');
  const [onlyLive, setOnlyLive] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      if (onlyLive && !tool.implemented) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.toLowerCase().includes(q))
      );
    }).slice(0, 14);
  }, [query, onlyLive]);

  useEffect(() => {
    setActiveIndex(0);
  }, [results.length, query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      onSelectTool(results[activeIndex].id);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search tools"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
    >
      <div onClick={onClose} className="fixed inset-0 bg-black/45" />

      <div
        onKeyDown={handleKeyDown}
        className="glass-elevated relative z-10 w-full max-w-xl rounded-lg overflow-hidden"
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-plate)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <input
            ref={inputRef}
            id="spotlight-search"
            name="spotlight-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type tool name, format, or keyword..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOnlyLive((v) => !v)}
            className={`shrink-0 rounded px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide transition ${
              onlyLive
                ? 'hw-primary'
                : 'glass-pill text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Live
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[50vh] overflow-y-auto p-1.5 space-y-0.5">
          {results.length === 0 ? (
            <div className="py-10 text-center font-mono text-xs text-[var(--text-muted)]">
              NO MATCHES FOR &ldquo;{query.toUpperCase()}&rdquo;
            </div>
          ) : (
            results.map((tool, idx) => {
              const cat = getCategoryMeta(tool.category);
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelectTool(tool.id);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left transition ${
                    isSelected
                      ? 'bg-[var(--surface-well)] border border-[var(--border-strong)]'
                      : 'border border-transparent hover:bg-black/4 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[var(--surface-well)] border border-[var(--border-plate)] text-[var(--text-secondary)]">
                      <ToolIcon toolId={tool.id} category={tool.category} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                        {tool.name}
                      </div>
                      <p className="truncate text-xs text-[var(--text-muted)]">
                        {tool.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline font-mono text-[10px] uppercase text-[var(--text-muted)]">
                      {cat.shortName}
                    </span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 ${
                        isSelected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-plate)] bg-[var(--surface-chrome)] px-4 py-2 font-mono text-[10px] text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ SELECT</span>
            <span>↵ LAUNCH</span>
            <span>ESC CLOSE</span>
          </div>
          <span>547 MODULES · LOCAL</span>
        </div>
      </div>
    </div>
  );
};
