import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as api from "../lib/api";
import { ApiClientError } from "../lib/api";
import { DEFAULT_PAGE_SIZE, SEARCH_DEBOUNCE_MS } from "../data/constants";
import type {
  CreateTodoInput,
  PaginationMeta,
  SortField,
  SortOrder,
  StatusFilter,
  Todo,
  TodoStats,
  UpdateTodoInput,
} from "../types/todo";

interface TodosContextValue {
  todos: Todo[];
  meta: PaginationMeta;
  stats: TodoStats;
  loading: boolean;
  mutating: boolean;
  error: string | null;

  searchInput: string;
  status: StatusFilter;
  sortBy: SortField;
  order: SortOrder;
  page: number;

  setSearchInput: (value: string) => void;
  setStatus: (value: StatusFilter) => void;
  setSort: (sortBy: SortField, order: SortOrder) => void;
  setPage: (page: number) => void;

  addTodo: (input: CreateTodoInput) => Promise<boolean>;
  editTodo: (id: string, input: UpdateTodoInput) => Promise<boolean>;
  toggleTodo: (id: string) => Promise<void>;
  removeTodo: (id: string) => Promise<boolean>;
  clearError: () => void;
}

const TodosContext = createContext<TodosContextValue | null>(null);

function describeError(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    if (err.errors && err.errors.length > 0) return err.errors.join(" ");
    return err.message;
  }
  return fallback;
}

const EMPTY_META: PaginationMeta = { total: 0, page: 1, limit: DEFAULT_PAGE_SIZE, totalPages: 1 };
const EMPTY_STATS: TodoStats = { total: 0, active: 0, completed: 0 };

export function TodosProvider({ children }: { children: ReactNode }) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [stats, setStats] = useState<TodoStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInputRaw] = useState("");
  const [search, setSearch] = useState(""); // debounced value, used for API calls
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<SortField>("createdAt");
  const [order, setOrder] = useState<SortOrder>("desc");
  const [page, setPage] = useState(1);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Typing updates the UI immediately, but the API call only fires after 350ms of no typing.
  const setSearchInput = useCallback((value: string) => {
    setSearchInputRaw(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearch(value);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
  }, []);

  const setSort = useCallback((field: SortField, dir: SortOrder) => {
    setSortBy(field);
    setOrder(dir);
    setPage(1);
  }, []);

  const handleSetStatus = useCallback((value: StatusFilter) => {
    setStatus(value);
    setPage(1);
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const s = await api.fetchStats();
      setStats(s);
    } catch {
      // Don't block the main UI if only the stats call fails — ignore silently.
    }
  }, []);

  const loadTodos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.fetchTodos({
        search,
        status,
        sortBy,
        order,
        page,
        limit: DEFAULT_PAGE_SIZE,
      });
      setTodos(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(describeError(err, "Unable to load the task list."));
    } finally {
      setLoading(false);
    }
  }, [search, status, sortBy, order, page]);

  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  const addTodo = useCallback(
    async (input: CreateTodoInput) => {
      setMutating(true);
      setError(null);
      try {
        await api.createTodo(input);
        setPage(1);
        await loadTodos();
        await refreshStats();
        return true;
      } catch (err) {
        setError(describeError(err, "Unable to create a new task."));
        return false;
      } finally {
        setMutating(false);
      }
    },
    [loadTodos, refreshStats]
  );

  const editTodo = useCallback(
    async (id: string, input: UpdateTodoInput) => {
      setMutating(true);
      setError(null);
      try {
        await api.updateTodo(id, input);
        await loadTodos();
        return true;
      } catch (err) {
        setError(describeError(err, "Unable to update the task."));
        return false;
      } finally {
        setMutating(false);
      }
    },
    [loadTodos]
  );

  // Optimistic toggle so the UI responds immediately on click;
  // rolls back to the previous state if the API call fails.
  const toggleTodo = useCallback(
    async (id: string) => {
      setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
      try {
        await api.toggleTodo(id);
        await refreshStats();
      } catch (err) {
        setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
        setError(describeError(err, "Unable to update the status."));
      }
    },
    [refreshStats]
  );

  const removeTodo = useCallback(
    async (id: string) => {
      setMutating(true);
      setError(null);
      try {
        await api.deleteTodo(id);
        await loadTodos();
        await refreshStats();
        return true;
      } catch (err) {
        setError(describeError(err, "Unable to delete the task."));
        return false;
      } finally {
        setMutating(false);
      }
    },
    [loadTodos, refreshStats]
  );

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<TodosContextValue>(
    () => ({
      todos,
      meta,
      stats,
      loading,
      mutating,
      error,
      searchInput,
      status,
      sortBy,
      order,
      page,
      setSearchInput,
      setStatus: handleSetStatus,
      setSort,
      setPage,
      addTodo,
      editTodo,
      toggleTodo,
      removeTodo,
      clearError,
    }),
    [
      todos,
      meta,
      stats,
      loading,
      mutating,
      error,
      searchInput,
      status,
      sortBy,
      order,
      page,
      setSearchInput,
      handleSetStatus,
      setSort,
      addTodo,
      editTodo,
      toggleTodo,
      removeTodo,
      clearError,
    ]
  );

  return <TodosContext.Provider value={value}>{children}</TodosContext.Provider>;
}

export function useTodos(): TodosContextValue {
  const ctx = useContext(TodosContext);
  if (!ctx) throw new Error("useTodos must be used within a TodosProvider");
  return ctx;
}
