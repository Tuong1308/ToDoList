import { useEffect, useState } from "react";
import {
  Box,
  Calendar,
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
import type { FilterOption } from "../types/todo";

export type SidebarView = "tasks" | "calendar";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  view: SidebarView;
  onViewChange: (view: SidebarView) => void;
}

export function Sidebar({ open, onClose, view, onViewChange }: SidebarProps) {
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

  // Which individual project/team rows are expanded (accordion-style, shows a
  // nested "Tasks" item — this is what actually applies the filter).
  const [openProjectItems, setOpenProjectItems] = useState<Set<string>>(new Set());
  const [openTeamItems, setOpenTeamItems] = useState<Set<string>>(new Set());

  // Auto-expand whichever project/team is currently selected, so its "Tasks"
  // sub-item is visible without the user having to find and open it manually.
  useEffect(() => {
    if (project) setOpenProjectItems((prev) => new Set(prev).add(project));
  }, [project]);
  useEffect(() => {
    if (team) setOpenTeamItems((prev) => new Set(prev).add(team));
  }, [team]);

  function toggleProjectItem(name: string) {
    setOpenProjectItems((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  function toggleTeamItem(name: string) {
    setOpenTeamItems((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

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
        <div className="space-y-0.5 px-3">
          <button
            onClick={() => {
              onViewChange("tasks");
              resetFilters();
            }}
            className={cx(
              "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              view === "tasks" && isHome
                ? "bg-[var(--color-accent-soft)] text-[var(--color-text-primary)]"
                : "text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
            )}
          >
            <ListTodo className="h-4 w-4" />
            My Tasks
          </button>
          <button
            onClick={() => onViewChange("calendar")}
            className={cx(
              "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              view === "calendar"
                ? "bg-[var(--color-accent-soft)] text-[var(--color-text-primary)]"
                : "text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
            )}
          >
            <Calendar className="h-4 w-4" />
            Calendar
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
                  onClick={() => {
                    onViewChange("tasks");
                    setStatus(opt.value);
                  }}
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

          {/* Group: Projects — each project is its own expandable node (like a
              folder). Expanding it reveals a "Tasks" sub-item, which is what
              actually applies the filter — this keeps "divide by project"
              visually distinct from the flat "Sort" list below. */}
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
              filters.projects.map((opt) => (
                <TreeFilterItem
                  key={opt.name}
                  option={opt}
                  icon={<Box className="h-3.5 w-3.5" />}
                  isOpen={openProjectItems.has(opt.name)}
                  isActive={project === opt.name}
                  onToggleOpen={() => toggleProjectItem(opt.name)}
                  onSelectTasks={() => {
                    onViewChange("tasks");
                    setProjectFilter(opt.name);
                  }}
                />
              ))
            )}
          </SidebarGroup>

          {/* Group: Teams — same expandable-node pattern as Projects. */}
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
              filters.teams.map((opt) => (
                <TreeFilterItem
                  key={opt.name}
                  option={opt}
                  icon={<Users className="h-3.5 w-3.5" />}
                  isOpen={openTeamItems.has(opt.name)}
                  isActive={team === opt.name}
                  onToggleOpen={() => toggleTeamItem(opt.name)}
                  onSelectTasks={() => {
                    onViewChange("tasks");
                    setTeamFilter(opt.name);
                  }}
                />
              ))
            )}
          </SidebarGroup>

          {/* Group: Sort — deliberately a flat list (no per-item expand),
              since sorting reorders one list, it doesn't divide tasks into
              groups the way Projects/Teams do. */}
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
                  onClick={() => {
                    onViewChange("tasks");
                    setSort(opt.value, opt.order);
                  }}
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

/**
 * A single expandable Project/Team node — the parent row only opens/closes
 * the node (like a folder), the nested "Tasks" row is what actually filters
 * the task list to that project/team. This mirrors the reference design's
 * "Project > Tasks" nesting instead of a flat, sort-style list.
 */
function TreeFilterItem({
  option,
  icon,
  isOpen,
  isActive,
  onToggleOpen,
  onSelectTasks,
}: {
  option: FilterOption;
  icon: React.ReactNode;
  isOpen: boolean;
  isActive: boolean;
  onToggleOpen: () => void;
  onSelectTasks: () => void;
}) {
  return (
    <div>
      <button
        onClick={onToggleOpen}
        className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-sm text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-hover)] hover:text-[var(--color-text-primary)]"
      >
        <span className="flex items-center gap-2 truncate">
          {icon}
          <span className="truncate">{option.name}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span className="text-xs tabular-nums text-[var(--color-text-tertiary)]">{option.count}</span>
          {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </span>
      </button>

      {isOpen && (
        <div className="ml-4 border-l border-[var(--color-border)] pl-2">
          <button
            onClick={onSelectTasks}
            className={cx(
              "flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
              isActive
                ? "bg-[var(--color-accent-soft)] text-[var(--color-text-primary)]"
                : "text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
            )}
          >
            <ListTodo className="h-3.5 w-3.5" />
            Tasks
          </button>
        </div>
      )}
    </div>
  );
}