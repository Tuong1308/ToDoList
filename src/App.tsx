import { useEffect, useMemo, useState } from "react";
import { TodosProvider, useTodos } from "./context/TodosContext";
import { Sidebar, type SidebarView } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { TaskGroup } from "./components/TaskGroup";
import { TaskListSkeleton } from "./components/TaskListSkeleton";
import { EmptyState } from "./components/EmptyState";
import { Pagination } from "./components/Pagination";
import { TaskModal } from "./components/TaskModal";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { ErrorBanner } from "./components/ErrorBanner";
import { CalendarView } from "./components/CalendarView";
import type { Todo } from "./types/todo";

function AppContent() {
  const { todos, meta, loading, status, project, team, searchInput, setPage } = useTodos();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [view, setView] = useState<SidebarView>("tasks");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Todo | null>(null);

  function openCreateModal() {
    setEditingTodo(null);
    setModalOpen(true);
  }

  function openEditModal(todo: Todo) {
    setEditingTodo(todo);
    setModalOpen(true);
  }

  // ⌘N / Ctrl+N shortcut to quickly add a task without leaving the keyboard.
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        openCreateModal();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const activeTodos = useMemo(() => todos.filter((t) => !t.completed), [todos]);
  const completedTodos = useMemo(() => todos.filter((t) => t.completed), [todos]);
  const isFiltered = status !== "all" || Boolean(project) || Boolean(team) || searchInput.trim().length > 0;

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--color-bg)]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} view={view} onViewChange={setView} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenSidebar={() => setSidebarOpen(true)} onAddClick={openCreateModal} />
        <ErrorBanner />

        <main className="flex-1 overflow-y-auto py-2">
          {view === "calendar" ? (
            <CalendarView onEdit={openEditModal} onDeleteRequest={setDeleteTarget} />
          ) : loading ? (
            <TaskListSkeleton />
          ) : todos.length === 0 ? (
            <EmptyState isFiltered={isFiltered} onAddClick={openCreateModal} />
          ) : (
            <div className="px-2 sm:px-4">
              {(status === "all" || status === "active") && (
                <TaskGroup
                  label="Active"
                  completed={false}
                  todos={activeTodos}
                  onEdit={openEditModal}
                  onDeleteRequest={setDeleteTarget}
                />
              )}
              {(status === "all" || status === "completed") && (
                <TaskGroup
                  label="Completed"
                  completed
                  todos={completedTodos}
                  onEdit={openEditModal}
                  onDeleteRequest={setDeleteTarget}
                />
              )}
            </div>
          )}
        </main>

        {view === "tasks" && <Pagination meta={meta} onPageChange={setPage} />}
      </div>

      <TaskModal open={modalOpen} todo={editingTodo} onClose={() => setModalOpen(false)} />
      <ConfirmDialog todo={deleteTarget} onClose={() => setDeleteTarget(null)} />
    </div>
  );
}

export default function App() {
  return (
    <TodosProvider>
      <AppContent />
    </TodosProvider>
  );
}