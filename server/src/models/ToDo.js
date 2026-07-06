const { Schema, model } = require("mongoose");

/**
 * Mongoose schema for a task. Field-level constraints here are a second
 * line of defense — the primary validation (clear error messages, custom
 * rules like "deadline >= startDate") lives in
 * middleware/validateTodo.js and runs before a request ever reaches the
 * model layer.
 */
const todoSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    project: { type: String, default: "", trim: true, maxlength: 60 },
    team: { type: String, default: "", trim: true, maxlength: 60 },
    // Stored as "YYYY-MM-DD" strings (not a Date type) to match exactly
    // what the <input type="date"> on the frontend sends/expects, and to
    // avoid timezone-conversion surprises for a field that only ever
    // needs day-level precision.
    startDate: { type: String, required: true },
    deadline: { type: String, required: true },
    completed: { type: Boolean, default: false },
  },
  {
    // Adds createdAt/updatedAt Date fields, maintained automatically.
    timestamps: true,
  }
);

// Indexes matching the app's real query patterns (see todoModel.js's
// list/distinctFilters/calendarSummary), so filtering/sorting stays fast
// as the collection grows rather than falling back to a full collection
// scan for every request.
todoSchema.index({ completed: 1 }); // status=active/completed filter
todoSchema.index({ project: 1 }); // project filter + "distinct projects" aggregation
todoSchema.index({ team: 1 }); // team filter + "distinct teams" aggregation
todoSchema.index({ deadline: 1 }); // dueDate filter, calendar month lookup, sortBy=deadline
todoSchema.index({ createdAt: -1 }); // default sort order

module.exports = model("Todo", todoSchema);