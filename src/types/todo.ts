// Shared data types for the app — match the response shape from server/.

export interface Todo {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
}

export type StatusFilter = "all" | "active" | "completed";

export type SortField = "createdAt" | "updatedAt" | "title";

export type SortOrder = "asc" | "desc";

export interface TodoQuery {
  search: string;
  status: StatusFilter;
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
}

export interface UpdateTodoInput {
  title?: string;
  description?: string;
}

// Error shape returned by the backend when validation fails or an exception occurs.
export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: string[];
}
