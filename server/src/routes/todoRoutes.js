const express = require("express");
const controller = require("../controllers/todoController");
const { validateCreate, validateUpdate } = require("../middleware/validateTodo");

const router = express.Router();

router.get("/stats", controller.getStats);
router.get("/filters", controller.getFilters);
router.get("/calendar", controller.getCalendar);
router.get("/", controller.getTodos);
router.get("/:id", controller.getTodoById);
router.post("/", validateCreate, controller.createTodo);
router.put("/:id", validateUpdate, controller.updateTodo);
router.patch("/:id/toggle", controller.toggleTodo);
router.delete("/:id", controller.deleteTodo);

module.exports = router;