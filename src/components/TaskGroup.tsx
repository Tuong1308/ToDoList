import type { Todo } from "../types/todo";
import { StatusIcon } from "./StatusIcon";
import { TaskRow } from "./TaskRow";

interface TaskGroupProps {
  label: string;
  completed: boolean;
  todos: Todo[];
  onEdit: (todo: Todo) => void;
  onDeleteRequest: (todo: Todo) => void;
}

export function TaskGroup({ label, completed, todos, onEdit, onDeleteRequest }: TaskGroupProps) {
  return (
    <div className="mb-2">
      <div className="flex items-center gap-2 px-3 py-2">
        <StatusIcon completed={completed} className="h-4 w-4" />
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{label}</h2>
        <span className="text-xs text-[var(--color-text-tertiary)]">{todos.length}</span>
      </div>
      {todos.length === 0 ? (
        <p className="px-3 pb-2 text-xs text-[var(--color-text-tertiary)]">
          No tasks here yet.
        </p>
      ) : (
        <div className="space-y-0.5">
          {todos.map((todo) => (
            <TaskRow key={todo.id} todo={todo} onEdit={onEdit} onDeleteRequest={onDeleteRequest} />
          ))}
        </div>
      )}
    </div>
  );
}