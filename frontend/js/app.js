/* ─── STATE ─────────────────────────────────────────────────── */
const state = {
  filter: "all",
  search: "",
  sort:   "created_at",
  order:  "desc",
  page:   1,
  limit:  15,
};

/* ─── DOM ────────────────────────────────────────────────────── */
const taskList       = document.getElementById("task-list");
const emptyState     = document.getElementById("empty-state");
const pagination     = document.getElementById("pagination");
const searchInput    = document.getElementById("search-input");
const sortSelect     = document.getElementById("sort-select");
const modalOverlay   = document.getElementById("modal-overlay");
const modalTitle     = document.getElementById("modal-title");
const taskIdInput    = document.getElementById("task-id");
const taskTitleInput = document.getElementById("task-title");
const taskDescInput  = document.getElementById("task-desc");
const taskPriority   = document.getElementById("task-priority");
const taskDue        = document.getElementById("task-due");
const toastContainer = document.getElementById("toast-container");

let editId = null;

/* ─── API HELPER ─────────────────────────────────────────────── */
async function api(url, opts = {}) {
  const res  = await fetch(url, { headers: { "Content-Type": "application/json" }, ...opts });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

/* ─── LOAD TASKS ─────────────────────────────────────────────── */
async function loadTasks() {
  const params = new URLSearchParams({
    filter: state.filter,
    search: state.search,
    sort:   state.sort,
    order:  state.order,
    page:   state.page,
    limit:  state.limit,
  });

  try {
    const data = await api(`/tasks?${params}`);
    renderTasks(data.tasks);
    renderPagination(data.pagination);
    refreshCounts();
  } catch (err) {
    toast("Failed to load tasks.", "error");
  }
}

async function refreshCounts() {
  try {
    const [all, done] = await Promise.all([
      api("/tasks?limit=1"),
      api("/tasks?filter=completed&limit=1"),
    ]);
    const total   = all.pagination.total;
    const completed = done.pagination.total;
    const pending = total - completed;

    document.getElementById("count-all").textContent       = total;
    document.getElementById("count-pending").textContent   = pending;
    document.getElementById("count-completed").textContent = completed;
    document.getElementById("stat-total").textContent      = total;
    document.getElementById("stat-done").textContent       = completed;
  } catch {}
}

/* ─── RENDER ─────────────────────────────────────────────────── */
function renderTasks(tasks) {
  document.querySelectorAll(".task-card").forEach(el => el.remove());

  if (!tasks.length) {
    emptyState.style.display = "flex";
    return;
  }
  emptyState.style.display = "none";

  const frag = document.createDocumentFragment();
  tasks.forEach((t, i) => frag.appendChild(buildCard(t, i)));
  taskList.appendChild(frag);
}

function buildCard(t, i) {
  const card       = document.createElement("div");
  card.className   = `task-card${t.completed ? " completed" : ""}`;
  card.dataset.id  = t.id;
  card.style.animationDelay = `${i * 25}ms`;

  const isOverdue = t.due_date && !t.completed && new Date(t.due_date) < new Date();

  card.innerHTML = `
    <div class="task-check" title="Toggle complete">${t.completed ? "✓" : ""}</div>
    <div class="task-body">
      <div class="task-title" title="${esc(t.title)}">${esc(t.title)}</div>
      ${t.description ? `<div class="task-desc">${esc(t.description)}</div>` : ""}
      <div class="task-meta">
        <span class="tag tag-${t.priority}">${t.priority}</span>
        ${t.due_date ? `<span class="task-due${isOverdue ? " overdue" : ""}">⏱ ${fmtDate(t.due_date)}${isOverdue ? " · overdue" : ""}</span>` : ""}
        <span class="task-due">✦ ${timeAgo(t.created_at)}</span>
      </div>
    </div>
    <div class="task-actions">
      <button class="action-btn edit"   title="Edit">✎</button>
      <button class="action-btn delete" title="Delete">✕</button>
    </div>
  `;

  card.querySelector(".task-check").addEventListener("click", () => toggleTask(t));
  card.querySelector(".edit").addEventListener("click",       () => openEdit(t));
  card.querySelector(".delete").addEventListener("click",     () => deleteTask(t.id));
  return card;
}

function renderPagination({ page, totalPages }) {
  pagination.innerHTML = "";
  if (totalPages <= 1) return;

  const mkBtn = (label, disabled, active) => {
    const b = document.createElement("button");
    b.className  = `page-btn${active ? " active" : ""}`;
    b.textContent = label;
    b.disabled   = disabled;
    return b;
  };

  const prev = mkBtn("←", page === 1, false);
  prev.addEventListener("click", () => { state.page--; loadTasks(); });
  pagination.appendChild(prev);

  const pages = [...new Set([1, page - 1, page, page + 1, totalPages].filter(p => p >= 1 && p <= totalPages))].sort((a,b)=>a-b);
  let last = 0;
  pages.forEach(p => {
    if (last && p - last > 1) {
      const d = document.createElement("span");
      d.textContent = "…";
      d.style.cssText = "color:var(--text3);padding:0 4px;font-size:.75rem";
      pagination.appendChild(d);
    }
    const b = mkBtn(p, false, p === page);
    b.addEventListener("click", () => { state.page = p; loadTasks(); });
    pagination.appendChild(b);
    last = p;
  });

  const next = mkBtn("→", page === totalPages, false);
  next.addEventListener("click", () => { state.page++; loadTasks(); });
  pagination.appendChild(next);
}

/* ─── ACTIONS ────────────────────────────────────────────────── */
async function toggleTask(t) {
  try {
    await api(`/tasks/${t.id}`, {
      method: "PUT",
      body: JSON.stringify({ ...t, completed: !t.completed }),
    });
    loadTasks();
  } catch (err) { toast(err.message, "error"); }
}

async function deleteTask(id) {
  if (!confirm("Delete this task?")) return;
  try {
    await api(`/tasks/${id}`, { method: "DELETE" });
    toast("Task deleted.", "success");
    const cards = document.querySelectorAll(".task-card");
    if (state.page > 1 && cards.length === 1) state.page--;
    loadTasks();
  } catch (err) { toast(err.message, "error"); }
}

async function saveTask() {
  const title = taskTitleInput.value.trim();
  if (!title) { taskTitleInput.focus(); shake(taskTitleInput); return; }

  const payload = {
    title,
    description: taskDescInput.value.trim(),
    priority:    taskPriority.value,
    due_date:    taskDue.value || null,
  };

  try {
    if (editId) {
      await api(`/tasks/${editId}`, { method: "PUT",  body: JSON.stringify(payload) });
      toast("Task updated ✓", "success");
    } else {
      await api("/tasks",          { method: "POST", body: JSON.stringify(payload) });
      toast("Task created ✓", "success");
      state.page = 1;
    }
    closeModal();
    loadTasks();
  } catch (err) { toast(err.message, "error"); }
}

/* ─── MODAL ──────────────────────────────────────────────────── */
function openModal(task = null) {
  editId = task?.id ?? null;
  modalTitle.textContent   = task ? "Edit Task" : "New Task";
  taskIdInput.value        = task?.id ?? "";
  taskTitleInput.value     = task?.title ?? "";
  taskDescInput.value      = task?.description ?? "";
  taskPriority.value       = task?.priority ?? "medium";
  taskDue.value            = task?.due_date?.split("T")[0] ?? "";
  modalOverlay.classList.add("open");
  setTimeout(() => taskTitleInput.focus(), 60);
}

function openEdit(t) { openModal(t); }

function closeModal() {
  modalOverlay.classList.remove("open");
  editId = null;
}

/* ─── TOAST ──────────────────────────────────────────────────── */
function toast(msg, type = "success") {
  const t = document.createElement("div");
  t.className   = `toast ${type}`;
  t.textContent = msg;
  toastContainer.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

/* ─── HELPERS ────────────────────────────────────────────────── */
function esc(s) {
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function fmtDate(d) {
  return new Date(d).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" });
}
function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (s < 60)   return "just now";
  if (s < 3600)  return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
}
function shake(el) {
  el.style.animation = "none";
  el.offsetHeight;
  el.style.border = "1px solid var(--red)";
  setTimeout(() => { el.style.border = ""; }, 1500);
}

/* ─── EVENTS ─────────────────────────────────────────────────── */
document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.filter = btn.dataset.filter;
    state.page   = 1;
    loadTasks();
  });
});

let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = searchInput.value;
    state.page   = 1;
    loadTasks();
  }, 300);
});

sortSelect.addEventListener("change", () => {
  const [sort, order] = sortSelect.value.split("|");
  state.sort  = sort;
  state.order = order;
  state.page  = 1;
  loadTasks();
});

document.getElementById("open-modal").addEventListener("click",   () => openModal());
document.getElementById("modal-close").addEventListener("click",  closeModal);
document.getElementById("cancel-modal").addEventListener("click", closeModal);
document.getElementById("save-task").addEventListener("click",    saveTask);
modalOverlay.addEventListener("click", e => { if (e.target === modalOverlay) closeModal(); });
taskTitleInput.addEventListener("keydown", e => { if (e.key === "Enter") saveTask(); });

document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); searchInput.focus(); searchInput.select(); }
  if (e.key === "Escape" && modalOverlay.classList.contains("open")) closeModal();
});

/* ─── INIT ───────────────────────────────────────────────────── */
loadTasks();
