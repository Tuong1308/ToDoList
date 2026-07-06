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
  TodoFilters,
  TodoStats,
  UpdateTodoInput,
} from "../types/todo";

interface TodosContextValue {
  todos: Todo[];
  meta: PaginationMeta;
  stats: TodoStats;
  filters: TodoFilters;
  loading: boolean;
  mutating: boolean;
  error: string | null;

  searchInput: string;
  status: StatusFilter;
  project: string;
  team: string;
  sortBy: SortField;
  order: SortOrder;
  page: number;

  setSearchInput: (value: string) => void;
  setStatus: (value: StatusFilter) => void;
  setProjectFilter: (value: string) => void;
  setTeamFilter: (value: string) => void;
  setSort: (sortBy: SortField, order: SortOrder) => void;
  setPage: (page: number) => void;
  resetFilters: () => void;

  addTodo: (input: CreateTodoInput) => Promise<boolean>;
  editTodo: (id: string, input: UpdateTodoInput) => Promise<boolean>;
  toggleTodo: (id: string) => Promise<void>;
  removeTodo: (id: string) => Promise<boolean>;
  clearError: () => void;

  // Bumped after every successful create/edit/toggle/delete — views that
  // keep their own local fetch (like the Calendar) can watch this to know
  // when to refresh, without coupling directly to the Tasks list state.
  dataVersion: number;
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
const EMPTY_FILTERS: TodoFilters = { projects: [], teams: [] };

export function TodosProvider({ children }: { children: ReactNode }) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [stats, setStats] = useState<TodoStats>(EMPTY_STATS);
  const [filters, setFilters] = useState<TodoFilters>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInputRaw] = useState("");
  const [search, setSearch] = useState(""); // debounced value, used for the API call
  const [status, setStatus] = useState<StatusFilter>("all");
  const [project, setProject] = useState("");
  const [team, setTeam] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("createdAt");
  const [order, setOrder] = useState<SortOrder>("desc");
  const [page, setPage] = useState(1);
  const [dataVersion, setDataVersion] = useState(0);
  const bumpDataVersion = useCallback(() => setDataVersion((v) => v + 1), []);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Typing updates the UI immediately, but the API call only fires 350ms after typing stops.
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

  // Selecting an already-active project deselects it (toggle), like a one-tap filter.
  const setProjectFilter = useCallback((value: string) => {
    setProject((prev) => (prev === value ? "" : value));
    setPage(1);
  }, []);

  const setTeamFilter = useCallback((value: string) => {
    setTeam((prev) => (prev === value ? "" : value));
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setStatus("all");
    setProject("");
    setTeam("");
    setSearchInputRaw("");
    setSearch("");
    setPage(1);
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const s = await api.fetchStats();
      setStats(s);
    } catch {
      // Don't block the main UI if only the stats call fails — fail silently.
    }
  }, []);

  const refreshFilters = useCallback(async () => {
    try {
      const f = await api.fetchFilters();
      setFilters(f);
    } catch {
      // The sidebar just loses its filter suggestions — don't block the main flow.
    }
  }, []);

  const loadTodos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.fetchTodos({
        search,
        status,
        project,
        team,
        sortBy,
        order,
        page,
        limit: DEFAULT_PAGE_SIZE,
      });
      setTodos(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(describeError(err, "Unable to load tasks."));
    } finally {
      setLoading(false);
    }
  }, [search, status, project, team, sortBy, order, page]);

  useEffect(() => {
    loadTodos();
  }, [loadTodos]);

  useEffect(() => {
    refreshStats();
    refreshFilters();
  }, [refreshStats, refreshFilters]);

  const addTodo = useCallback(
    async (input: CreateTodoInput) => {
      setMutating(true);
      setError(null);
      try {
        await api.createTodo(input);
        setPage(1);
        await loadTodos();
        await refreshStats();
        await refreshFilters();
        bumpDataVersion();
        return true;
      } catch (err) {
        setError(describeError(err, "Unable to create task."));
        return false;
      } finally {
        setMutating(false);
      }
    },
    [loadTodos, refreshStats, refreshFilters, bumpDataVersion]
  );

  const editTodo = useCallback(
    async (id: string, input: UpdateTodoInput) => {
      setMutating(true);
      setError(null);
      try {
        await api.updateTodo(id, input);
        await loadTodos();
        await refreshFilters();
        bumpDataVersion();
        return true;
      } catch (err) {
        setError(describeError(err, "Unable to update task."));
        return false;
      } finally {
        setMutating(false);
      }
    },
    [loadTodos, refreshFilters, bumpDataVersion]
  );

  // Optimistic update so the UI responds immediately on click;
  // rolls back to the previous state if the API call fails.
  const toggleTodo = useCallback(
    async (id: string) => {
      setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
      try {
        await api.toggleTodo(id);
        await refreshStats();
        bumpDataVersion();
      } catch (err) {
        setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
        setError(describeError(err, "Unable to update status."));
      }
    },
    [refreshStats, bumpDataVersion]
  );

  const removeTodo = useCallback(
    async (id: string) => {
      setMutating(true);
      setError(null);
      try {
        await api.deleteTodo(id);
        await loadTodos();
        await refreshStats();
        await refreshFilters();
        bumpDataVersion();
        return true;
      } catch (err) {
        setError(describeError(err, "Unable to delete task."));
        return false;
      } finally {
        setMutating(false);
      }
    },
    [loadTodos, refreshStats, refreshFilters, bumpDataVersion]
  );

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<TodosContextValue>(
    () => ({
      todos,
      meta,
      stats,
      filters,
      loading,
      mutating,
      error,
      searchInput,
      status,
      project,
      team,
      sortBy,
      order,
      page,
      setSearchInput,
      setStatus: handleSetStatus,
      setProjectFilter,
      setTeamFilter,
      setSort,
      setPage,
      resetFilters,
      addTodo,
      editTodo,
      toggleTodo,
      removeTodo,
      clearError,
      dataVersion,
    }),
    [
      todos,
      meta,
      stats,
      filters,
      loading,
      mutating,
      error,
      searchInput,
      status,
      project,
      team,
      sortBy,
      order,
      page,
      setSearchInput,
      handleSetStatus,
      setProjectFilter,
      setTeamFilter,
      setSort,
      resetFilters,
      addTodo,
      editTodo,
      toggleTodo,
      removeTodo,
      clearError,
      dataVersion,
    ]
  );

  return <TodosContext.Provider value={value}>{children}</TodosContext.Provider>;
}

export function useTodos(): TodosContextValue {
  const ctx = useContext(TodosContext);
  if (!ctx) throw new Error("useTodos must be used within a TodosProvider");
  return ctx;
}