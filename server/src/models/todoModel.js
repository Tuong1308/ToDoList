const { randomUUID } = require("crypto");
const { readData, writeData } = require("../db");

const VALID_SORT_FIELDS = ["createdAt", "updatedAt", "title"];
const VALID_STATUS = ["all", "active", "completed"];

/**
 * Normalize a todo record before returning it (keeps a stable shape).
 * project/team are free-form user labels and may be empty.
 */
function serialize(todo) {
  return {
    id: todo.id,
    title: todo.title,
    description: todo.description || "",
    project: todo.project || "",
    team: todo.team || "",
    completed: Boolean(todo.completed),
    createdAt: todo.createdAt,
    updatedAt: todo.updatedAt,
  };
}

function getAll() {
  const { todos } = readData();
  return todos;
}

function saveAll(todos) {
  writeData({ todos });
}

/**
 * List todos with support for search, status/project/team filtering,
 * sorting and pagination.
 * @param {Object} options
 * @param {string} options.search - keyword to match against title/description
 * @param {string} options.status - 'all' | 'active' | 'completed'
 * @param {string} options.project - filter by exact project name (empty = no filter)
 * @param {string} options.team - filter by exact team name (empty = no filter)
 * @param {string} options.sortBy - 'createdAt' | 'updatedAt' | 'title'
 * @param {string} options.order - 'asc' | 'desc'
 * @param {number} options.page - current page (starts at 1)
 * @param {number} options.limit - items per page
 */
function list({
  search = "",
  status = "all",
  project = "",
  team = "",
  sortBy = "createdAt",
  order = "desc",
  page = 1,
  limit = 10,
}) {
  let todos = getAll().map(serialize);

  if (search && search.trim()) {
    const keyword = search.trim().toLowerCase();
    todos = todos.filter(
      (t) => t.title.toLowerCase().includes(keyword) || t.description.toLowerCase().includes(keyword)
    );
  }

  if (status === "active") {
    todos = todos.filter((t) => !t.completed);
  } else if (status === "completed") {
    todos = todos.filter((t) => t.completed);
  }

  if (project && project.trim()) {
    todos = todos.filter((t) => t.project.toLowerCase() === project.trim().toLowerCase());
  }

  if (team && team.trim()) {
    todos = todos.filter((t) => t.team.toLowerCase() === team.trim().toLowerCase());
  }

  const field = VALID_SORT_FIELDS.includes(sortBy) ? sortBy : "createdAt";
  const direction = order === "asc" ? 1 : -1;
  todos.sort((a, b) => {
    if (field === "title") {
      return a.title.localeCompare(b.title) * direction;
    }
    return (new Date(a[field]).getTime() - new Date(b[field]).getTime()) * direction;
  });

  const total = todos.length;
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * limit;
  const paginated = todos.slice(start, start + limit);

  return {
    data: paginated,
    meta: { total, page: safePage, limit, totalPages },
  };
}

function findById(id) {
  const todo = getAll().find((t) => t.id === id);
  return todo ? serialize(todo) : null;
}

function create({ title, description, project, team }) {
  const todos = getAll();
  const now = new Date().toISOString();
  const todo = {
    id: randomUUID(),
    title: title.trim(),
    description: (description || "").trim(),
    project: (project || "").trim(),
    team: (team || "").trim(),
    completed: false,
    createdAt: now,
    updatedAt: now,
  };
  todos.push(todo);
  saveAll(todos);
  return serialize(todo);
}

function update(id, { title, description, project, team }) {
  const todos = getAll();
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const existing = todos[index];
  const updated = {
    ...existing,
    title: title !== undefined ? title.trim() : existing.title,
    description: description !== undefined ? description.trim() : existing.description,
    project: project !== undefined ? project.trim() : existing.project,
    team: team !== undefined ? team.trim() : existing.team,
    updatedAt: new Date().toISOString(),
  };
  todos[index] = updated;
  saveAll(todos);
  return serialize(updated);
}

function toggleComplete(id) {
  const todos = getAll();
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) return null;

  todos[index] = {
    ...todos[index],
    completed: !todos[index].completed,
    updatedAt: new Date().toISOString(),
  };
  saveAll(todos);
  return serialize(todos[index]);
}

function remove(id) {
  const todos = getAll();
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) return false;

  todos.splice(index, 1);
  saveAll(todos);
  return true;
}

function stats() {
  const todos = getAll();
  const total = todos.length;
  const completed = todos.filter((t) => t.completed).length;
  return { total, completed, active: total - completed };
}

/**
 * Return the list of Projects / Teams actually in use (not hardcoded),
 * with a task count for each, so the sidebar can build its filter list
 * from real data. Sorted by count descending, then by name; only
 * non-empty values are counted.
 */
function distinctFilters() {
  const todos = getAll().map(serialize);

  function tally(field) {
    const counts = new Map();
    for (const t of todos) {
      const value = t[field];
      if (!value) continue;
      counts.set(value, (counts.get(value) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }

  return { projects: tally("project"), teams: tally("team") };
}

module.exports = {
  list,
  findById,
  create,
  update,
  toggleComplete,
  remove,
  stats,
  distinctFilters,
  VALID_SORT_FIELDS,
  VALID_STATUS,
};