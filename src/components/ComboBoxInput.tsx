import { useEffect, useRef, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { cx } from "../lib/utils";
import type { FilterOption } from "../types/todo";

interface ComboBoxInputProps {
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  placeholder?: string;
  maxLength?: number;
}

/**
 * A text input that behaves like a "select or create" combobox:
 * - Clicking it opens a dropdown listing existing options (with their task count).
 * - Typing filters that list live.
 * - If nothing matches, an explicit "Create '<value>'" row lets the user
 *   confirm they're adding a brand new option (still just a free-form string
 *   under the hood — no separate entity to manage).
 */
export function ComboBoxInput({ value, onChange, options, placeholder, maxLength }: ComboBoxInputProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const query = value.trim().toLowerCase();
  const filtered = query ? options.filter((o) => o.name.toLowerCase().includes(query)) : options;
  const exactMatch = options.some((o) => o.name.toLowerCase() === query);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setOpen(true)}
          maxLength={maxLength}
          placeholder={placeholder}
          className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 pr-8 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent)]"
        />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--color-text-tertiary)]"
          aria-label="Toggle options"
          tabIndex={-1}
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>

      {open && (
        <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-md border border-[var(--color-border)] bg-[var(--color-elevated)] shadow-lg">
          <div className="max-h-40 overflow-y-auto py-1">
            {filtered.length === 0 && !query && (
              <p className="px-3 py-2 text-xs text-[var(--color-text-tertiary)]">No existing options yet.</p>
            )}
            {filtered.map((opt) => (
              <button
                key={opt.name}
                type="button"
                onClick={() => {
                  onChange(opt.name);
                  setOpen(false);
                }}
                className={cx(
                  "flex w-full items-center justify-between px-3 py-1.5 text-left text-sm hover:bg-[var(--color-hover)]",
                  opt.name === value
                    ? "text-[var(--color-text-primary)]"
                    : "text-[var(--color-text-secondary)]"
                )}
              >
                <span className="truncate">{opt.name}</span>
                <span className="ml-2 shrink-0 text-xs tabular-nums text-[var(--color-text-tertiary)]">
                  {opt.count}
                </span>
              </button>
            ))}
          </div>

          {query && !exactMatch && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-1.5 border-t border-[var(--color-border)] px-3 py-2 text-left text-sm text-[var(--color-accent)] hover:bg-[var(--color-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Create "{value.trim()}"
            </button>
          )}
        </div>
      )}
    </div>
  );
}