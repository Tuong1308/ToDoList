import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import * as api from "../lib/api";
import { ApiClientError } from "../lib/api";
import { useTodos } from "../context/TodosContext";
import { cx, todayDateInputValue } from "../lib/utils";
import type { CalendarSummary, Todo } from "../types/todo";
import { TaskRow } from "./TaskRow";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_CHIPS_PER_DAY = 3;

interface CalendarViewProps {
  onEdit: (todo: Todo) => void;
  onDeleteRequest: (todo: Todo) => void;
}

function toMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function CalendarView({ onEdit, onDeleteRequest }: CalendarViewProps) {
  // dataVersion bumps after any create/edit/toggle/delete anywhere in the
  // app, so this view's own local fetches (summary + day detail) stay in
  // sync even though it doesn't share the Tasks list's paginated state.
  const { dataVersion } = useTodos();

  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [summary, setSummary] = useState<CalendarSummary>({});
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [dayTasks, setDayTasks] = useState<Todo[]>([]);
  const [loadingDay, setLoadingDay] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = todayDateInputValue();

  useEffect(() => {
    let cancelled = false;
    setLoadingSummary(true);
    setError(null);
    api
      .fetchCalendar(toMonthKey(cursor))
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiClientError ? err.message : "Unable to load the calendar.");
      })
      .finally(() => {
        if (!cancelled) setLoadingSummary(false);
      });
    return () => {
      cancelled = true;
    };
  }, [cursor, dataVersion]);

  useEffect(() => {
    if (!selectedDay) {
      setDayTasks([]);
      return;
    }
    let cancelled = false;
    setLoadingDay(true);
    api
      .fetchTodos({ dueDate: selectedDay, limit: 50, sortBy: "title", order: "asc" })
      .then((res) => {
        if (!cancelled) setDayTasks(res.data);
      })
      .catch(() => {
        if (!cancelled) setDayTasks([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingDay(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDay, dataVersion]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<{ day: number; dateKey: string } | null> = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, dateKey: toDateKey(year, month, d) });

  return (
    <div className="px-2 py-2 sm:px-4">
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
          {cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </h2>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="rounded-md p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => setCursor(new Date(year, month, 1))}
            className="rounded-md px-2 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
          >
            Today
          </button>
          <button
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="rounded-md p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)]"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && (
        <p className="mb-2 rounded-md bg-[var(--color-danger-soft)] px-3 py-2 text-xs text-[var(--color-danger)]">
          {error}
        </p>
      )}

      <div className="grid grid-cols-7 gap-1 px-1">
        {WEEKDAY_LABELS.map((label) => (
          <div key={label} className="pb-1 text-center text-[11px] font-medium text-[var(--color-text-tertiary)]">
            {label}
          </div>
        ))}

        {cells.map((cell, i) => {
          if (!cell) return <div key={`empty-${i}`} />;
          const dayTodos = summary[cell.dateKey] ?? [];
          const isToday = cell.dateKey === today;
          const isSelected = cell.dateKey === selectedDay;
          const visible = dayTodos.slice(0, MAX_CHIPS_PER_DAY);
          const overflow = dayTodos.length - visible.length;

          return (
            <button
              key={cell.dateKey}
              onClick={() => setSelectedDay((prev) => (prev === cell.dateKey ? null : cell.dateKey))}
              className={cx(
                "flex min-h-[92px] flex-col items-stretch gap-1 rounded-md border p-1.5 text-left align-top transition-colors",
                isSelected
                  ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]"
                  : "border-transparent hover:bg-[var(--color-hover)]"
              )}
            >
              <span
                className={cx(
                  "flex h-5 w-5 items-center justify-center rounded-full text-xs",
                  isToday
                    ? "bg-[var(--color-accent)] font-semibold text-white"
                    : "text-[var(--color-text-secondary)]"
                )}
              >
                {cell.day}
              </span>

              <div className="flex flex-1 flex-col gap-0.5 overflow-hidden">
                {visible.map((t) => (
                  <span
                    key={t.id}
                    className={cx(
                      "truncate rounded px-1.5 py-0.5 text-left text-[11px] leading-tight",
                      t.completed
                        ? "bg-[var(--color-success-soft)] text-[var(--color-success)] line-through"
                        : "bg-[var(--color-elevated)] text-[var(--color-text-primary)]"
                    )}
                    title={t.title}
                  >
                    {t.title}
                  </span>
                ))}
                {overflow > 0 && (
                  <span className="px-1.5 text-[11px] text-[var(--color-text-tertiary)]">
                    +{overflow} more
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {loadingSummary && (
        <div className="mt-3 flex items-center justify-center gap-2 text-xs text-[var(--color-text-tertiary)]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading calendar...
        </div>
      )}

      {selectedDay && (
        <div className="mt-4 border-t border-[var(--color-border)] pt-3">
          <h3 className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Due{" "}
            {new Date(`${selectedDay}T00:00:00`).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </h3>
          {loadingDay ? (
            <div className="flex items-center gap-2 px-3 py-3 text-xs text-[var(--color-text-tertiary)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading tasks...
            </div>
          ) : dayTasks.length === 0 ? (
            <p className="px-3 py-3 text-xs text-[var(--color-text-tertiary)]">No tasks due this day.</p>
          ) : (
            <div className="space-y-0.5">
              {dayTasks.map((t) => (
                <TaskRow key={t.id} todo={t} onEdit={onEdit} onDeleteRequest={onDeleteRequest} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}