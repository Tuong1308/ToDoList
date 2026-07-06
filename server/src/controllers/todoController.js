const todoModel = require("../models/todoModel");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const MONTH_REGEX = /^\d{4}-\d{2}$/;

function parsePagination(query) {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);

  if (!Number.isInteger(page) || page < 1) page = DEFAULT_PAGE;
  if (!Number.isInteger(limit) || limit < 1) limit = DEFAULT_LIMIT;
  if (limit > MAX_LIMIT) limit = MAX_LIMIT;

  return { page, limit };
}

// GET /api/todos
const getTodos = asyncHandler(async (req, res) => {
  const {
    search = "",
    status = "all",
    project = "",
    team = "",
    dueDate = "",
    sortBy = "createdAt",
    order = "desc",
  } = req.query;

  if (!todoModel.VALID_STATUS.includes(status)) {
    throw ApiError.badRequest(
      `Invalid status. Allowed values: ${todoModel.VALID_STATUS.join(", ")}.`
    );
  }
  if (!todoModel.VALID_SORT_FIELDS.includes(sortBy)) {
    throw ApiError.badRequest(
      `Invalid sortBy. Allowed values: ${todoModel.VALID_SORT_FIELDS.join(", ")}.`
    );
  }
  if (!["asc", "desc"].includes(order)) {
    throw ApiError.badRequest("Invalid order. Allowed values: asc, desc.");
  }

  const { page, limit } = parsePagination(req.query);
  const result = await todoModel.list({ search, status, project, team, dueDate, sortBy, order, page, limit });

  res.json({ success: true, data: result.data, meta: result.meta });
});

// GET /api/todos/stats  (total / active / completed counts — used by the sidebar)
const getStats = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await todoModel.stats() });
});

// GET /api/todos/filters  (distinct Projects / Teams in use — used by the sidebar)
const getFilters = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await todoModel.distinctFilters() });
});

// GET /api/todos/calendar?month=YYYY-MM  (task count per day — used by the Calendar view)
const getCalendar = asyncHandler(async (req, res) => {
  const { month } = req.query;
  if (!month || !MONTH_REGEX.test(month)) {
    throw ApiError.badRequest("month is required and must be in YYYY-MM format.");
  }
  res.json({ success: true, data: await todoModel.calendarSummary(month) });
});

// GET /api/todos/:id
const getTodoById = asyncHandler(async (req, res) => {
  const todo = await todoModel.findById(req.params.id);
  if (!todo) throw ApiError.notFound("Task not found.");
  res.json({ success: true, data: todo });
});

// POST /api/todos
const createTodo = asyncHandler(async (req, res) => {
  const { title, description, project, team, startDate, deadline } = req.body;
  const todo = await todoModel.create({ title, description, project, team, startDate, deadline });
  res.status(201).json({ success: true, data: todo });
});

// PUT /api/todos/:id
const updateTodo = asyncHandler(async (req, res) => {
  const { title, description, project, team, startDate, deadline } = req.body;
  const todo = await todoModel.update(req.params.id, { title, description, project, team, startDate, deadline });
  if (!todo) throw ApiError.notFound("Task not found.");
  res.json({ success: true, data: todo });
});

// PATCH /api/todos/:id/toggle
const toggleTodo = asyncHandler(async (req, res) => {
  const todo = await todoModel.toggleComplete(req.params.id);
  if (!todo) throw ApiError.notFound("Task not found.");
  res.json({ success: true, data: todo });
});

// DELETE /api/todos/:id
const deleteTodo = asyncHandler(async (req, res) => {
  const deleted = await todoModel.remove(req.params.id);
  if (!deleted) throw ApiError.notFound("Task not found.");
  res.status(200).json({ success: true, data: { id: req.params.id } });
});

module.exports = {
  getTodos,
  getStats,
  getFilters,
  getCalendar,
  getTodoById,
  createTodo,
  updateTodo,
  toggleTodo,
  deleteTodo,
};