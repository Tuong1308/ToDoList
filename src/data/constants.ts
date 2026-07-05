import type { SortField, SortOrder, StatusFilter } from "../types/todo";

export const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

export const SORT_OPTIONS: { value: SortField; order: SortOrder; label: string }[] = [
  { value: "createdAt", order: "desc", label: "Newest" },
  { value: "createdAt", order: "asc", label: "Oldest" },
  { value: "title", order: "asc", label: "Name (A → Z)" },
];

export const DEFAULT_PAGE_SIZE = 8;

// Debounce for the search input, to avoid firing an API call on every keystroke.
export const SEARCH_DEBOUNCE_MS = 350;