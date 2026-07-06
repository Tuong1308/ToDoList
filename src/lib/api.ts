import type {
  ApiErrorResponse,
  CalendarSummary,
  CreateTodoInput,
  PaginationMeta,
  Todo,
  TodoFilters,
  TodoQuery,
  TodoStats,
  UpdateTodoInput,
} from "../types/todo";

// Can be overridden via .env (VITE_API_BASE_URL) when frontend and backend
// are deployed on different domains. When empty, requests use a relative
// path ("/api/..."), which works with Vite's dev proxy or when Express
// serves the frontend build directly.
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export class ApiClientError extends Error {
  errors?: string[];
  status: number;

  constructor(message: string, status: number, errors?: string[]) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    // Network error (offline, server not running...) — no response to read.
    throw new ApiClientError(
      "Unable to connect to the server. Please check your connection or try again later.",
      0
    );
  }

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await res.json() : null;

  if (!res.ok) {
    const errBody = body as ApiErrorResponse | null;
    throw new ApiClientError(
      errBody?.message || "Something went wrong. Please try again.",
      res.status,
      errBody?.errors
    );
  }

  return body as T;
}

function buildQueryString(query: Partial<TodoQuery>): string {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.status && query.status !== "all") params.set("status", query.status);
  if (query.project) params.set("project", query.project);
  if (query.team) params.set("team", query.team);
  if (query.dueDate) params.set("dueDate", query.dueDate);
  if (query.sortBy) params.set("sortBy", query.sortBy);
  if (query.order) params.set("order", query.order);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export async function fetchTodos(
  query: Partial<TodoQuery>
): Promise<{ data: Todo[]; meta: PaginationMeta }> {
  const qs = buildQueryString(query);
  return request<{ success: true; data: Todo[]; meta: PaginationMeta }>(`/api/todos${qs}`);
}

export async function fetchStats(): Promise<TodoStats> {
  const res = await request<{ success: true; data: TodoStats }>("/api/todos/stats");
  return res.data;
}

export async function fetchFilters(): Promise<TodoFilters> {
  const res = await request<{ success: true; data: TodoFilters }>("/api/todos/filters");
  return res.data;
}

export async function fetchCalendar(month: string): Promise<CalendarSummary> {
  const res = await request<{ success: true; data: CalendarSummary }>(
    `/api/todos/calendar?month=${encodeURIComponent(month)}`
  );
  return res.data;
}

export async function createTodo(input: CreateTodoInput): Promise<Todo> {
  const res = await request<{ success: true; data: Todo }>("/api/todos", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function updateTodo(id: string, input: UpdateTodoInput): Promise<Todo> {
  const res = await request<{ success: true; data: Todo }>(`/api/todos/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function toggleTodo(id: string): Promise<Todo> {
  const res = await request<{ success: true; data: Todo }>(`/api/todos/${id}/toggle`, {
    method: "PATCH",
  });
  return res.data;
}

export async function deleteTodo(id: string): Promise<void> {
  await request<{ success: true }>(`/api/todos/${id}`, { method: "DELETE" });
}