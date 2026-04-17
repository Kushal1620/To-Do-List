const db = require("../db/database");

// ─── GET /tasks ───────────────────────────────────────────────
async function getTasks(req, res) {
  try {
    const {
      filter = "all",
      search = "",
      sort   = "created_at",
      order  = "desc",
      page   = 1,
      limit  = 15,
    } = req.query;

    const conditions = [];
    const params     = [];

    // Filter by status
    if (filter === "completed") {
      conditions.push("completed = 1");
    } else if (filter === "pending") {
      conditions.push("completed = 0");
    }

    // Search
    if (search.trim()) {
      conditions.push("(title LIKE ? OR description LIKE ?)");
      const term = `%${search.trim()}%`;
      params.push(term, term);
    }

    const where    = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const validSorts = { created_at: "created_at", due_date: "due_date", priority: "priority" };
    const sortCol  = validSorts[sort] || "created_at";
    const sortDir  = order === "asc" ? "ASC" : "DESC";

    let orderClause;
    if (sortCol === "priority") {
      orderClause = `ORDER BY CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END ${sortDir}`;
    } else {
      orderClause = `ORDER BY ${sortCol} ${sortDir}`;
    }

    const pageNum  = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const offset   = (pageNum - 1) * limitNum;

    const countRow = await db.asyncGet(
      `SELECT COUNT(*) AS count FROM tasks ${where}`,
      params
    );
    const total = countRow.count;

    const tasks = await db.asyncAll(
      `SELECT * FROM tasks ${where} ${orderClause} LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    res.json({
      tasks,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch tasks." });
  }
}

// ─── POST /tasks ──────────────────────────────────────────────
async function createTask(req, res) {
  try {
    const { title, description = "", priority = "medium", due_date = null } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: "Title is required." });
    }

    const result = await db.asyncRun(
      `INSERT INTO tasks (title, description, priority, due_date) VALUES (?, ?, ?, ?)`,
      [title.trim(), description.trim(), priority, due_date || null]
    );

    const task = await db.asyncGet(
      `SELECT * FROM tasks WHERE id = ?`,
      [result.lastID]
    );

    res.status(201).json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create task." });
  }
}

// ─── PUT /tasks/:id ───────────────────────────────────────────
async function updateTask(req, res) {
  try {
    const { id } = req.params;
    const existing = await db.asyncGet(`SELECT * FROM tasks WHERE id = ?`, [id]);
    if (!existing) return res.status(404).json({ error: "Task not found." });

    const {
      title       = existing.title,
      description = existing.description,
      completed   = existing.completed,
      priority    = existing.priority,
      due_date    = existing.due_date,
    } = req.body;

    if (!title || !title.toString().trim()) {
      return res.status(400).json({ error: "Title is required." });
    }

    await db.asyncRun(
      `UPDATE tasks SET title=?, description=?, completed=?, priority=?, due_date=? WHERE id=?`,
      [
        title.toString().trim(),
        description.toString().trim(),
        completed ? 1 : 0,
        priority,
        due_date || null,
        id,
      ]
    );

    const updated = await db.asyncGet(`SELECT * FROM tasks WHERE id = ?`, [id]);
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update task." });
  }
}

// ─── DELETE /tasks/:id ────────────────────────────────────────
async function deleteTask(req, res) {
  try {
    const { id } = req.params;
    const existing = await db.asyncGet(`SELECT * FROM tasks WHERE id = ?`, [id]);
    if (!existing) return res.status(404).json({ error: "Task not found." });

    await db.asyncRun(`DELETE FROM tasks WHERE id = ?`, [id]);
    res.json({ success: true, id: parseInt(id) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete task." });
  }
}

module.exports = { getTasks, createTask, updateTask, deleteTask };
