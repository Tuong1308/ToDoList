const fs = require("fs");
const path = require("path");
const request = require("supertest");

// Use a dedicated data file for tests so it doesn't touch real dev data.
const TEST_DATA_FILE = path.join(__dirname, "..", "data", "todos.json");

function resetData() {
  fs.mkdirSync(path.dirname(TEST_DATA_FILE), { recursive: true });
  fs.writeFileSync(TEST_DATA_FILE, JSON.stringify({ todos: [] }, null, 2));
}

// Clear the module cache so each test suite starts with a "clean" app/model.
function loadApp() {
  jest.resetModules();
  const createApp = require("../src/app");
  return createApp();
}

describe("Todo API", () => {
  let app;

  beforeEach(() => {
    resetData();
    app = loadApp();
  });

  afterAll(() => {
    resetData();
  });

  describe("POST /api/todos", () => {
    it("creates a task successfully with valid data", async () => {
      const res = await request(app).post("/api/todos").send({ title: "Learn Node.js" });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe("Learn Node.js");
      expect(res.body.data.completed).toBe(false);
      expect(res.body.data.id).toBeDefined();
    });

    it("returns 400 when title is missing", async () => {
      const res = await request(app).post("/api/todos").send({ description: "no title here" });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors.length).toBeGreaterThan(0);
    });

    it("returns 400 when title is only whitespace", async () => {
      const res = await request(app).post("/api/todos").send({ title: "   " });
      expect(res.status).toBe(400);
    });

    it("returns 400 when title is too long (>200 characters)", async () => {
      const res = await request(app)
        .post("/api/todos")
        .send({ title: "a".repeat(201) });
      expect(res.status).toBe(400);
    });

    it("returns 400 when body is not a valid object", async () => {
      const res = await request(app).post("/api/todos").send(["title"]);
      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/todos", () => {
    beforeEach(async () => {
      await request(app).post("/api/todos").send({ title: "Buy milk" });
      await request(app).post("/api/todos").send({ title: "Clean the house", description: "Living room" });
      const res = await request(app).post("/api/todos").send({ title: "Write report" });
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
  });

  describe("PUT /api/todos/:id", () => {
    it("updates successfully", async () => {
      const created = await request(app).post("/api/todos").send({ title: "Old title" });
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
      const created = await request(app).post("/api/todos").send({ title: "Old title" });
      const res = await request(app).put(`/api/todos/${created.body.data.id}`).send({});
      expect(res.status).toBe(400);
    });
  });

  describe("PATCH /api/todos/:id/toggle", () => {
    it("toggles the completed state correctly back and forth", async () => {
      const created = await request(app).post("/api/todos").send({ title: "Test toggle" });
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
      const created = await request(app).post("/api/todos").send({ title: "Delete me" });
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
        .send({ title: "Design UI", project: "User Interface", team: "Design" });
      expect(res.status).toBe(201);
      expect(res.body.data.project).toBe("User Interface");
      expect(res.body.data.team).toBe("Design");
    });

    it("returns 400 when project exceeds 60 characters", async () => {
      const res = await request(app)
        .post("/api/todos")
        .send({ title: "X", project: "a".repeat(61) });
      expect(res.status).toBe(400);
    });

    it("filters the list by project", async () => {
      await request(app).post("/api/todos").send({ title: "Task A", project: "Branding" });
      await request(app).post("/api/todos").send({ title: "Task B", project: "User Interface" });
      const res = await request(app).get("/api/todos?project=Branding");
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].title).toBe("Task A");
    });

    it("filters the list by team", async () => {
      await request(app).post("/api/todos").send({ title: "Task C", team: "Dev" });
      await request(app).post("/api/todos").send({ title: "Task D", team: "Marketing" });
      const res = await request(app).get("/api/todos?team=Dev");
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].title).toBe("Task C");
    });

    it("GET /api/todos/filters returns projects/teams with counts", async () => {
      await request(app).post("/api/todos").send({ title: "T1", project: "Branding", team: "Dev" });
      await request(app).post("/api/todos").send({ title: "T2", project: "Branding", team: "Marketing" });
      await request(app).post("/api/todos").send({ title: "T3" }); // no project/team attached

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

  describe("Unknown route", () => {
    it("returns a JSON 404", async () => {
      const res = await request(app).get("/api/unknown");
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});