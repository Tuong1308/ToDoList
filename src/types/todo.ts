// Shared domain types for the app — match the response shape from server/.

export interface Todo {
  id: string;
  title: string;
  description: string;
  project: string; // project name, empty if not set
  team: string; // team name, empty if not set
  startDate: string; // required, "YYYY-MM-DD"
  deadline: string; // required, "YYYY-MM-DD"
  completed: boolean;
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
}

export interface FilterOption {
  name: string;
  count: number;
}

export interface TodoFilters {
  projects: FilterOption[];
  teams: FilterOption[];
}

export type StatusFilter = "all" | "active" | "completed";

export type SortField = "createdAt" | "updatedAt" | "title" | "deadline" | "startDate";

export type SortOrder = "asc" | "desc";

export interface TodoQuery {
  search: string;
  status: StatusFilter;
  project: string;
  team: string;
  dueDate: string;
  sortBy: SortField;
  order: SortOrder;
  page: number;
  limit: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TodoStats {
  total: number;
  active: number;
  completed: number;
}

export interface CreateTodoInput {
  title: string;
  description?: string;
  project?: string;
  team?: string;
  startDate: string;
  deadline: string;
}

export interface UpdateTodoInput {
  title?: string;
  description?: string;
  project?: string;
  team?: string;
  startDate?: string;
  deadline?: string;
}

// Lightweight task info shown inline on the Calendar view.
export interface CalendarTaskSummary {
  id: string;
  title: string;
  completed: boolean;
}

// Map of "YYYY-MM-DD" -> tasks due that day, for the Calendar view.
export type CalendarSummary = Record<string, CalendarTaskSummary[]>;

// Error shape returned by the backend on validation failure or an exception.
export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: string[];
}