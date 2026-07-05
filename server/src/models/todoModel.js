const { randomUUID } = require("crypto");
const { readData, writeData } = require("../db");

const VALID_SORT_FIELDS = ["createdAt", "updatedAt", "title"];
const VALID_STATUS = ["all", "active", "completed"];

/**
 * Normalizes a todo record before returning it (guarantees a stable shape).
 */
function serialize(todo) {
  return {
    id: todo.id,
    title: todo.title,
    description: todo.description || "",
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
 * Lists todos with support for search, status filtering, sorting, and pagination.
 * @param {Object} options
 * @param {string} options.search - keyword to search in title/description
 * @param {string} options.status - 'all' | 'active' | 'completed'
 * @param {string} options.sortBy - 'createdAt' | 'updatedAt' | 'title'
 * @param {string} options.order - 'asc' | 'desc'
 * @param {number} options.page - current page (starts at 1)
 * @param {number} options.limit - items per page
 */
function list({ search = "", status = "all", sortBy = "createdAt", order = "desc", page = 1, limit = 10 }) {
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

function create({ title, description }) {
  const todos = getAll();
  const now = new Date().toISOString();
  const todo = {
    id: randomUUID(),
    title: title.trim(),
    description: (description || "").trim(),
    completed: false,
    createdAt: now,
    updatedAt: now,
  };
  todos.push(todo);
  saveAll(todos);
  return serialize(todo);
}

function update(id, { title, description }) {
  const todos = getAll();
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const existing = todos[index];
  const updated = {
    ...existing,
    title: title !== undefined ? title.trim() : existing.title,
    description: description !== undefined ? description.trim() : existing.description,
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

module.exports = {
  list,
  findById,
  create,
  update,
  toggleComplete,
  remove,
  stats,
  VALID_SORT_FIELDS,
  VALID_STATUS,
};
