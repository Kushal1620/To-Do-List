function addTask() {
    let taskInput = document.getElementById("taskInput");
    let taskText = taskInput.value.trim();

    if (taskText === "") {
        alert("Please enter a task!");
        return;
    }

    let li = document.createElement("li");

    li.innerHTML = `
        <span>${taskText}</span> 
        <button class="done-btn" onclick="markAsDone(this)">✔ Done</button>
        <button class="delete-btn" onclick="removeTask(this)">✖</button>
    `;

    document.getElementById("taskList").appendChild(li);
    taskInput.value = "";

}

function removeTask(button) {
    let li = button.parentElement;
    li.style.opacity = "0";
    li.style.transform = "translateX(20px)";
    setTimeout(() => li.remove(), 300);
}

function markAsDone(button) {
    let task = button.parentElement.querySelector("span");
    task.classList.toggle("completed");

    if (task.classList.contains("completed")) {
        button.textContent = "Undo";
        button.style.background = "#ffc107";
    } else {
        button.textContent = "✔ Done";
        button.style.background = "#28a745";
    }
}
