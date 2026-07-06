const mongoose = require("mongoose");
const Todo = require("./Todo");

const VALID_SORT_FIELDS = ["createdAt", "updatedAt", "title", "deadline", "startDate"];
const VALID_STATUS = ["all", "active", "completed"];

// Escape regex special characters so user-provided search/filter text can
// never be interpreted as part of the regex pattern (e.g. "a.*b").
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Normalize a Mongoose document into the stable shape the rest of the
 * app expects (in particular `id` instead of Mongo's `_id`).
 */
function serialize(doc) {
  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description || "",
    project: doc.project || "",
    team: doc.team || "",
    startDate: doc.startDate || "",
    deadline: doc.deadline || "",
    completed: Boolean(doc.completed),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

/**
 * List todos with support for search, status/project/team/dueDate
 * filtering, sorting and pagination.
 * @param {Object} options
 * @param {string} options.search - keyword to match against title/description
 * @param {string} options.status - 'all' | 'active' | 'completed'
 * @param {string} options.project - filter by exact project name (empty = no filter)
 * @param {string} options.team - filter by exact team name (empty = no filter)
 * @param {string} options.dueDate - filter by exact deadline "YYYY-MM-DD" (empty = no filter)
 * @param {string} options.sortBy - 'createdAt' | 'updatedAt' | 'title' | 'deadline' | 'startDate'
 * @param {string} options.order - 'asc' | 'desc'
 * @param {number} options.page - current page (starts at 1)
 * @param {number} options.limit - items per page
 */
async function list({
  search = "",
  status = "all",
  project = "",
  team = "",
  dueDate = "",
  sortBy = "createdAt",
  order = "desc",
  page = 1,
  limit = 10,
}) {
  const filter = {};

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegExp(search.trim()), "i");
    filter.$or = [{ title: regex }, { description: regex }];
  }

  if (status === "active") {
    filter.completed = false;
  } else if (status === "completed") {
    filter.completed = true;
  }

  if (project && project.trim()) {
    filter.project = new RegExp(`^${escapeRegExp(project.trim())}$`, "i");
  }

  if (team && team.trim()) {
    filter.team = new RegExp(`^${escapeRegExp(team.trim())}$`, "i");
  }

  if (dueDate && dueDate.trim()) {
    filter.deadline = dueDate.trim();
  }

  const field = VALID_SORT_FIELDS.includes(sortBy) ? sortBy : "createdAt";
  const direction = order === "asc" ? 1 : -1;

  const total = await Todo.countDocuments(filter);
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const skip = (safePage - 1) * limit;

  const docs = await Todo.find(filter)
    .collation({ locale: "en", strength: 2 }) // case-insensitive, natural ordering for title sort
    .sort({ [field]: direction })
    .skip(skip)
    .limit(limit);

  return {
    data: docs.map(serialize),
    meta: { total, page: safePage, limit, totalPages },
  };
}

async function findById(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await Todo.findById(id);
  return doc ? serialize(doc) : null;
}

async function create({ title, description, project, team, startDate, deadline }) {
  const doc = await Todo.create({
    title: title.trim(),
    description: (description || "").trim(),
    project: (project || "").trim(),
    team: (team || "").trim(),
    startDate,
    deadline,
  });
  return serialize(doc);
}

async function update(id, { title, description, project, team, startDate, deadline }) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;

  const updates = {};
  if (title !== undefined) updates.title = title.trim();
  if (description !== undefined) updates.description = description.trim();
  if (project !== undefined) updates.project = project.trim();
  if (team !== undefined) updates.team = team.trim();
  if (startDate !== undefined) updates.startDate = startDate;
  if (deadline !== undefined) updates.deadline = deadline;

  const doc = await Todo.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
  return doc ? serialize(doc) : null;
}

async function toggleComplete(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await Todo.findById(id);
  if (!doc) return null;
  doc.completed = !doc.completed;
  await doc.save();
  return serialize(doc);
}

async function remove(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return false;
  const result = await Todo.findByIdAndDelete(id);
  return Boolean(result);
}

async function stats() {
  const total = await Todo.countDocuments({});
  const completed = await Todo.countDocuments({ completed: true });
  return { total, completed, active: total - completed };
}

/**
 * Return the list of Projects / Teams actually in use (not hardcoded),
 * with a task count for each, so the sidebar can build its filter list
 * from real data. Sorted by count descending, then by name; only
 * non-empty values are counted.
 */
async function distinctFilters() {
  async function tally(field) {
    const results = await Todo.aggregate([
      { $match: { [field]: { $nin: ["", null] } } },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
    ]);
    return results.map((r) => ({ name: r._id, count: r.count }));
  }

  const [projects, teams] = await Promise.all([tally("project"), tally("team")]);
  return { projects, teams };
}

/**
 * Return a { "YYYY-MM-DD": [{ id, title, completed }] } map of the tasks
 * due on each day of the given month — used to render task titles
 * directly inside each day cell on the calendar view (Google
 * Calendar-style), without shipping full task records to the client.
 * @param {string} month - "YYYY-MM"
 */
async function calendarSummary(month) {
  const docs = await Todo.find(
    { deadline: { $regex: `^${escapeRegExp(month)}` } },
    { title: 1, completed: 1, deadline: 1 }
  );

  const byDay = {};
  for (const doc of docs) {
    if (!byDay[doc.deadline]) byDay[doc.deadline] = [];
    byDay[doc.deadline].push({ id: doc._id.toString(), title: doc.title, completed: doc.completed });
  }
  return byDay;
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
  calendarSummary,
  VALID_SORT_FIELDS,
  VALID_STATUS,
};