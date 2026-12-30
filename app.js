const STORAGE_KEY = "taskflow.tasks";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const taskList = document.querySelector("#task-list");
const taskTemplate = document.querySelector("#task-template");
const emptyState = document.querySelector("#empty-state");
const emptyMessage = document.querySelector("#empty-message");
const taskCount = document.querySelector("#task-count");
const completedCount = document.querySelector("#completed-count");
const clearCompletedButton = document.querySelector("#clear-completed");
const filterButtons = document.querySelectorAll(".filter-button");
const currentDate = document.querySelector("#current-date");
const currentTime = document.querySelector("#current-time");

let tasks = loadTasks();
let activeFilter = "all";

function loadTasks() {
  try {
    const storedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(storedTasks)) return [];

    return storedTasks.filter((task) =>
      task &&
      typeof task.id === "string" &&
      typeof task.text === "string" &&
      typeof task.completed === "boolean" &&
      typeof task.createdAt === "string"
    );
  } catch (error) {
    console.error("Could not read saved tasks.", error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Could not save tasks.", error);
  }
}

function createTask(text) {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    text: text.trim(),
    completed: false,
    createdAt: new Date().toISOString()
  };
}

function getVisibleTasks() {
  if (activeFilter === "active") return tasks.filter((task) => !task.completed);
  if (activeFilter === "completed") return tasks.filter((task) => task.completed);
  return tasks;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

function updateSummary() {
  const completed = tasks.filter((task) => task.completed).length;
  taskCount.textContent = `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`;
  completedCount.textContent = `${completed} completed`;
  clearCompletedButton.disabled = completed === 0;
  clearCompletedButton.style.opacity = completed === 0 ? "0.45" : "1";
}

function updateEmptyState(visibleTasks) {
  const isEmpty = visibleTasks.length === 0;
  emptyState.hidden = !isEmpty;
  taskList.hidden = isEmpty;

  if (activeFilter === "active") {
    emptyMessage.textContent = "No active tasks. Enjoy the clear list.";
  } else if (activeFilter === "completed") {
    emptyMessage.textContent = "Completed tasks will appear here.";
  } else {
    emptyMessage.textContent = "Add a task above to get started.";
  }
}

function renderTasks() {
  const visibleTasks = getVisibleTasks();
  taskList.replaceChildren();

  visibleTasks.forEach((task) => {
    const taskElement = taskTemplate.content.cloneNode(true);
    const article = taskElement.querySelector(".task-item");
    const checkbox = taskElement.querySelector(".task-checkbox");
    const text = taskElement.querySelector(".task-text");
    const date = taskElement.querySelector(".task-date");
    const editButton = taskElement.querySelector(".edit-button");
    const deleteButton = taskElement.querySelector(".delete-button");

    article.dataset.taskId = task.id;
    article.classList.toggle("completed", task.completed);
    checkbox.checked = task.completed;
    text.textContent = task.text;
    date.textContent = `Added ${formatDate(task.createdAt)}`;
    checkbox.setAttribute("aria-label", task.completed ? "Mark task active" : "Mark task complete");
    editButton.setAttribute("aria-label", `Edit ${task.text}`);
    deleteButton.setAttribute("aria-label", `Delete ${task.text}`);

    taskList.appendChild(taskElement);
  });

  updateSummary();
  updateEmptyState(visibleTasks);
}

function addTask(text) {
  tasks.unshift(createTask(text));
  saveTasks();
  renderTasks();
}

function toggleTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  task.completed = !task.completed;
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  renderTasks();
}

function beginEditing(article, textElement) {
  const task = tasks.find((item) => item.id === article.dataset.taskId);
  if (!task) return;

  const input = document.createElement("input");
  input.className = "edit-input";
  input.type = "text";
  input.maxLength = 120;
  input.value = task.text;
  textElement.replaceWith(input);
  input.focus();
  input.select();

  const finishEditing = () => {
    const nextText = input.value.trim();
    if (nextText) {
      task.text = nextText;
      saveTasks();
    }
    renderTasks();
  };

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") finishEditing();
    if (event.key === "Escape") renderTasks();
  });
  input.addEventListener("blur", finishEditing, { once: true });
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;
  addTask(text);
  taskForm.reset();
  taskInput.focus();
});

taskList.addEventListener("change", (event) => {
  if (!event.target.matches(".task-checkbox")) return;
  toggleTask(event.target.closest(".task-item").dataset.taskId);
});

taskList.addEventListener("click", (event) => {
  const article = event.target.closest(".task-item");
  if (!article) return;

  if (event.target.closest(".delete-button")) {
    deleteTask(article.dataset.taskId);
  }

  if (event.target.closest(".edit-button")) {
    beginEditing(article, article.querySelector(".task-text"));
  }
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((item) => item.classList.toggle("active", item === button));
    renderTasks();
  });
});

clearCompletedButton.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks();
});

function updateClock() {
  const now = new Date();
  currentDate.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric"
  }).format(now);
  currentTime.textContent = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit"
  }).format(now);
}

updateClock();
setInterval(updateClock, 30000);
renderTasks();
