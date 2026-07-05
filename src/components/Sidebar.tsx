import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FolderKanban,
  ListChecks,
  ListTodo,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { useTodos } from "../context/TodosContext";
import { STATUS_OPTIONS, SORT_OPTIONS } from "../data/constants";
import { cx } from "../lib/utils";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const {
    status,
    setStatus,
    sortBy,
    order,
    setSort,
    project,
    setProjectFilter,
    team,
    setTeamFilter,
    resetFilters,
    filters,
    stats,
    error,
  } = useTodos();

  const [statusExpanded, setStatusExpanded] = useState(true);
  const [sortExpanded, setSortExpanded] = useState(false);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [teamsExpanded, setTeamsExpanded] = useState(true);

  const progressPct = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
  const isHome = status === "all" && !project && !team;

  return (
    <>
      {/* Overlay for mobile when the sidebar opens as a drawer */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col border-r border-[var(--color-border)] bg-[var(--color-panel)] transition-transform duration-200",
          "lg:static lg:z-auto lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand header */}
        <div className="flex items-center justify-between gap-2 px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-accent)]">
              <ListChecks className="h-4.5 w-4.5 text-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                Listly
              </span>
              <span
                className={cx(
                  "h-2 w-2 rounded-full",
                  error ? "bg-[var(--color-danger)]" : "bg-[var(--color-success)]"
                )}
                title={error ? "Disconnected from server" : "Connected to server"}
              />
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)] lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Main nav */}
        <div className="px-3">
          <button
            onClick={resetFilters}
            className={cx(
              "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isHome
                ? "bg-[var(--color-accent-soft)] text-[var(--color-text-primary)]"
                : "text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
            )}
          >
            <ListTodo className="h-4 w-4" />
            My Tasks
          </button>
        </div>

        <div className="mt-6 flex-1 overflow-y-auto px-3">
          {/* Group: Status */}
          <SidebarGroup
            label="Status"
            expanded={statusExpanded}
            onToggle={() => setStatusExpanded((v) => !v)}
          >
            {STATUS_OPTIONS.map((opt) => {
              const count =
                opt.value === "all" ? stats.total : opt.value === "active" ? stats.active : stats.completed;
              const active = status === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setStatus(opt.value)}
                  className={cx(
                    "flex w-full items-center justify-between rounded-md px-3 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-[var(--color-hover)] text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
                  )}
                >
                  <span>{opt.label}</span>
                  <span className="text-xs tabular-nums text-[var(--color-text-tertiary)]">{count}</span>
                </button>
              );
            })}
          </SidebarGroup>

          {/* Group: Projects — built dynamically from real data, not hardcoded */}
          <SidebarGroup
            label="Projects"
            expanded={projectsExpanded}
            onToggle={() => setProjectsExpanded((v) => !v)}
            icon={<FolderKanban className="h-3.5 w-3.5" />}
          >
            {filters.projects.length === 0 ? (
              <p className="px-3 py-1 text-xs text-[var(--color-text-tertiary)]">
                No projects yet — add one when creating a task.
              </p>
            ) : (
              filters.projects.map((opt) => {
                const active = project === opt.name;
                return (
                  <button
                    key={opt.name}
                    onClick={() => setProjectFilter(opt.name)}
                    className={cx(
                      "flex w-full items-center justify-between rounded-md px-3 py-1.5 text-sm transition-colors",
                      active
                        ? "bg-[var(--color-hover)] text-[var(--color-text-primary)]"
                        : "text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
                    )}
                  >
                    <span className="truncate">{opt.name}</span>
                    <span className="ml-2 shrink-0 text-xs tabular-nums text-[var(--color-text-tertiary)]">
                      {opt.count}
                    </span>
                  </button>
                );
              })
            )}
          </SidebarGroup>

          {/* Group: Teams — also built dynamically from real data */}
          <SidebarGroup
            label="Teams"
            expanded={teamsExpanded}
            onToggle={() => setTeamsExpanded((v) => !v)}
            icon={<Users className="h-3.5 w-3.5" />}
          >
            {filters.teams.length === 0 ? (
              <p className="px-3 py-1 text-xs text-[var(--color-text-tertiary)]">
                No teams yet — add one when creating a task.
              </p>
            ) : (
              filters.teams.map((opt) => {
                const active = team === opt.name;
                return (
                  <button
                    key={opt.name}
                    onClick={() => setTeamFilter(opt.name)}
                    className={cx(
                      "flex w-full items-center justify-between rounded-md px-3 py-1.5 text-sm transition-colors",
                      active
                        ? "bg-[var(--color-hover)] text-[var(--color-text-primary)]"
                        : "text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
                    )}
                  >
                    <span className="truncate">{opt.name}</span>
                    <span className="ml-2 shrink-0 text-xs tabular-nums text-[var(--color-text-tertiary)]">
                      {opt.count}
                    </span>
                  </button>
                );
              })
            )}
          </SidebarGroup>

          {/* Group: Sort */}
          <SidebarGroup
            label="Sort"
            expanded={sortExpanded}
            onToggle={() => setSortExpanded((v) => !v)}
            icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
          >
            {SORT_OPTIONS.map((opt) => {
              const active = sortBy === opt.value && order === opt.order;
              return (
                <button
                  key={opt.label}
                  onClick={() => setSort(opt.value, opt.order)}
                  className={cx(
                    "flex w-full items-center rounded-md px-3 py-1.5 text-left text-sm transition-colors",
                    active
                      ? "bg-[var(--color-hover)] text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </SidebarGroup>
        </div>

        {/* Footer: progress card */}
        <div className="p-3">
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-elevated)] p-3.5">
            <p className="text-xs font-medium text-[var(--color-text-secondary)]">Today's progress</p>
            <p className="mt-1 text-sm text-[var(--color-text-primary)]">
              Completed {stats.completed}/{stats.total} tasks
            </p>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
              <div
                className="h-full rounded-full bg-[var(--color-success)] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

function SidebarGroup({
  label,
  expanded,
  onToggle,
  icon,
  children,
}: {
  label: string;
  expanded: boolean;
  onToggle: () => void;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4">
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-1.5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
      >
        {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        {icon}
        {label}
      </button>
      {expanded && <div className="mt-1 space-y-0.5">{children}</div>}
    </div>
  );
}