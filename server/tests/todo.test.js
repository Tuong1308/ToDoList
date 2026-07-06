const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const request = require("supertest");
const createApp = require("../src/app");
const Todo = require("../src/models/Todo");

// startDate/deadline are required on every task — this helper fills in a
// valid default range so each test only needs to override what it cares about.
function taskPayload(overrides = {}) {
  return {
    title: "Untitled task",
    startDate: "2026-07-01",
    deadline: "2026-07-10",
    ...overrides,
  };
}

describe("Todo API", () => {
  let app;
  let mongod;

  // Spins up a real (in-memory) MongoDB instance for the whole test file —
  // no separate MongoDB install/service needed to run the suite. The first
  // run downloads a MongoDB binary (one-time, requires internet access).
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    app = createApp();
  }, 60000);

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  beforeEach(async () => {
    await Todo.deleteMany({});
  });

  describe("POST /api/todos", () => {
    it("creates a task successfully with valid data", async () => {
      const res = await request(app).post("/api/todos").send(taskPayload({ title: "Learn Node.js" }));
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe("Learn Node.js");
      expect(res.body.data.startDate).toBe("2026-07-01");
      expect(res.body.data.deadline).toBe("2026-07-10");
      expect(res.body.data.completed).toBe(false);
      expect(res.body.data.id).toBeDefined();
    });

    it("returns 400 when title is missing", async () => {
      const res = await request(app).post("/api/todos").send(taskPayload({ title: undefined }));
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors.length).toBeGreaterThan(0);
    });

    it("returns 400 when title is only whitespace", async () => {
      const res = await request(app).post("/api/todos").send(taskPayload({ title: "   " }));
      expect(res.status).toBe(400);
    });

    it("returns 400 when title is too long (>200 characters)", async () => {
      const res = await request(app)
        .post("/api/todos")
        .send(taskPayload({ title: "a".repeat(201) }));
      expect(res.status).toBe(400);
    });

    it("returns 400 when body is not a valid object", async () => {
      const res = await request(app).post("/api/todos").send(["title"]);
      expect(res.status).toBe(400);
    });

    it("returns 400 when startDate is missing", async () => {
      const res = await request(app).post("/api/todos").send(taskPayload({ startDate: undefined }));
      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.includes("Start date"))).toBe(true);
    });

    it("returns 400 when deadline is missing", async () => {
      const res = await request(app).post("/api/todos").send(taskPayload({ deadline: undefined }));
      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.includes("Deadline"))).toBe(true);
    });

    it("returns 400 when deadline is before startDate", async () => {
      const res = await request(app)
        .post("/api/todos")
        .send(taskPayload({ startDate: "2026-07-10", deadline: "2026-07-01" }));
      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.includes("earlier than"))).toBe(true);
    });

    it("returns 400 when a date is not a valid YYYY-MM-DD string", async () => {
      const res = await request(app).post("/api/todos").send(taskPayload({ startDate: "07/01/2026" }));
      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/todos", () => {
    beforeEach(async () => {
      await request(app).post("/api/todos").send(taskPayload({ title: "Buy milk" }));
      await request(app)
        .post("/api/todos")
        .send(taskPayload({ title: "Clean the house", description: "Living room" }));
      const res = await request(app).post("/api/todos").send(taskPayload({ title: "Write report" }));
      await request(app).patch(`/api/todos/${res.body.data.id}/toggle`);
    });

    it("returns the list with pagination meta", async () => {
      const res = await request(app).get("/api/todos");
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(3);
      expect(res.body.meta.total).toBe(3);
    });

    it("filters by status=completed", async () => {
      const res = await request(app).get("/api/todos?status=completed");
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].title).toBe("Write report");
    });

    it("filters by status=active", async () => {
      const res = await request(app).get("/api/todos?status=active");
      expect(res.body.data.length).toBe(2);
    });

    it("searches by keyword in title/description", async () => {
      const res = await request(app).get("/api/todos?search=living");
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].title).toBe("Clean the house");
    });

    it("paginates correctly with a small limit", async () => {
      const res = await request(app).get("/api/todos?page=1&limit=2");
      expect(res.body.data.length).toBe(2);
      expect(res.body.meta.totalPages).toBe(2);
    });

    it("returns 400 when status is invalid", async () => {
      const res = await request(app).get("/api/todos?status=xyz");
      expect(res.status).toBe(400);
    });

    it("filters by exact dueDate (deadline)", async () => {
      await request(app).post("/api/todos").send(taskPayload({ title: "Due today", deadline: "2026-07-05" }));
      const res = await request(app).get("/api/todos?dueDate=2026-07-05");
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].title).toBe("Due today");
    });
  });

  describe("PUT /api/todos/:id", () => {
    it("updates successfully", async () => {
      const created = await request(app).post("/api/todos").send(taskPayload({ title: "Old title" }));
      const res = await request(app)
        .put(`/api/todos/${created.body.data.id}`)
        .send({ title: "New title" });
      expect(res.status).toBe(200);
      expect(res.body.data.title).toBe("New title");
    });

    it("returns 404 when id does not exist", async () => {
      const res = await request(app).put("/api/todos/does-not-exist").send({ title: "X" });
      expect(res.status).toBe(404);
    });

    it("returns 400 when body is empty", async () => {
      const created = await request(app).post("/api/todos").send(taskPayload({ title: "Old title" }));
      const res = await request(app).put(`/api/todos/${created.body.data.id}`).send({});
      expect(res.status).toBe(400);
    });

    it("updates the deadline successfully", async () => {
      const created = await request(app).post("/api/todos").send(taskPayload({ title: "Reschedule me" }));
      const res = await request(app)
        .put(`/api/todos/${created.body.data.id}`)
        .send({ deadline: "2026-08-01" });
      expect(res.status).toBe(200);
      expect(res.body.data.deadline).toBe("2026-08-01");
    });

    it("returns 400 when clearing deadline to an empty string", async () => {
      const created = await request(app).post("/api/todos").send(taskPayload({ title: "Keep deadline" }));
      const res = await request(app).put(`/api/todos/${created.body.data.id}`).send({ deadline: "" });
      expect(res.status).toBe(400);
    });
  });

  describe("PATCH /api/todos/:id/toggle", () => {
    it("toggles the completed state correctly back and forth", async () => {
      const created = await request(app).post("/api/todos").send(taskPayload({ title: "Test toggle" }));
      const id = created.body.data.id;

      const first = await request(app).patch(`/api/todos/${id}/toggle`);
      expect(first.body.data.completed).toBe(true);

      const second = await request(app).patch(`/api/todos/${id}/toggle`);
      expect(second.body.data.completed).toBe(false);
    });

    it("returns 404 when id does not exist", async () => {
      const res = await request(app).patch("/api/todos/does-not-exist/toggle");
      expect(res.status).toBe(404);
    });
  });

  describe("DELETE /api/todos/:id", () => {
    it("deletes successfully", async () => {
      const created = await request(app).post("/api/todos").send(taskPayload({ title: "Delete me" }));
      const res = await request(app).delete(`/api/todos/${created.body.data.id}`);
      expect(res.status).toBe(200);

      const list = await request(app).get("/api/todos");
      expect(list.body.data.length).toBe(0);
    });

    it("returns 404 when id does not exist", async () => {
      const res = await request(app).delete("/api/todos/does-not-exist");
      expect(res.status).toBe(404);
    });
  });

  describe("Project / team fields", () => {
    it("creates a task with project and team", async () => {
      const res = await request(app)
        .post("/api/todos")
        .send(taskPayload({ title: "Design UI", project: "User Interface", team: "Design" }));
      expect(res.status).toBe(201);
      expect(res.body.data.project).toBe("User Interface");
      expect(res.body.data.team).toBe("Design");
    });

    it("returns 400 when project exceeds 60 characters", async () => {
      const res = await request(app)
        .post("/api/todos")
        .send(taskPayload({ title: "X", project: "a".repeat(61) }));
      expect(res.status).toBe(400);
    });

    it("filters the list by project", async () => {
      await request(app).post("/api/todos").send(taskPayload({ title: "Task A", project: "Branding" }));
      await request(app).post("/api/todos").send(taskPayload({ title: "Task B", project: "User Interface" }));
      const res = await request(app).get("/api/todos?project=Branding");
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].title).toBe("Task A");
    });

    it("filters the list by team", async () => {
      await request(app).post("/api/todos").send(taskPayload({ title: "Task C", team: "Dev" }));
      await request(app).post("/api/todos").send(taskPayload({ title: "Task D", team: "Marketing" }));
      const res = await request(app).get("/api/todos?team=Dev");
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].title).toBe("Task C");
    });

    it("GET /api/todos/filters returns projects/teams with counts", async () => {
      await request(app).post("/api/todos").send(taskPayload({ title: "T1", project: "Branding", team: "Dev" }));
      await request(app)
        .post("/api/todos")
        .send(taskPayload({ title: "T2", project: "Branding", team: "Marketing" }));
      await request(app).post("/api/todos").send(taskPayload({ title: "T3" })); // no project/team attached

      const res = await request(app).get("/api/todos/filters");
      expect(res.status).toBe(200);
      expect(res.body.data.projects).toEqual([{ name: "Branding", count: 2 }]);
      expect(res.body.data.teams).toEqual(
        expect.arrayContaining([
          { name: "Dev", count: 1 },
          { name: "Marketing", count: 1 },
        ])
      );
    });
  });

  describe("GET /api/todos/calendar", () => {
    it("returns tasks grouped by day for the given month", async () => {
      await request(app).post("/api/todos").send(taskPayload({ title: "A", deadline: "2026-07-05" }));
      await request(app).post("/api/todos").send(taskPayload({ title: "B", deadline: "2026-07-05" }));
      await request(app).post("/api/todos").send(taskPayload({ title: "C", deadline: "2026-08-01" }));

      const res = await request(app).get("/api/todos/calendar?month=2026-07");
      expect(res.status).toBe(200);
      expect(Object.keys(res.body.data)).toEqual(["2026-07-05"]);
      expect(res.body.data["2026-07-05"]).toHaveLength(2);
      expect(res.body.data["2026-07-05"][0]).toMatchObject({ title: "A", completed: false });
    });

    it("returns 400 when month is missing or malformed", async () => {
      const res = await request(app).get("/api/todos/calendar?month=2026-7");
      expect(res.status).toBe(400);
    });
  });

  describe("Unknown route", () => {
    it("returns a JSON 404", async () => {
      const res = await request(app).get("/api/unknown");
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});