import { Menu, Plus, Search, X } from "lucide-react";
import { useTodos } from "../context/TodosContext";

interface TopBarProps {
  onOpenSidebar: () => void;
  onAddClick: () => void;
}

export function TopBar({ onOpenSidebar, onAddClick }: TopBarProps) {
  const { searchInput, setSearchInput } = useTodos();

  return (
    <div className="flex items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3.5 sm:px-6">
      <button
        onClick={onOpenSidebar}
        className="rounded-md p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)] lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="relative flex-1 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-tertiary)]" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search tasks by title or description..."
          className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-elevated)] py-2 pl-9 pr-8 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent)]"
        />
        {searchInput && (
          <button
            onClick={() => setSearchInput("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex-1" />

      <button
        onClick={onAddClick}
        className="flex items-center gap-1.5 rounded-md bg-[var(--color-text-primary)] px-3 py-2 text-sm font-medium text-[var(--color-bg)] transition-opacity hover:opacity-90"
      >
        <Plus className="h-4 w-4" />
        <span className="hidden sm:inline">Add Task</span>
        <kbd className="ml-1 hidden rounded bg-black/15 px-1.5 py-0.5 text-[11px] font-normal sm:inline">
          ⌘N
        </kbd>
      </button>
    </div>
  );
}
