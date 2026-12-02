const API_URL = "/api/teachers";
const el = id => document.getElementById(id);
let teachers = [];
let filtered = [];
let page = 1;
let busy = false;
let teacherToDelete = null;

function message(target, text, type = "") {
    target.textContent = text;
    target.className = type;
}

function showSuccessDialog(text) {
    el("successText").textContent = text;
    el("successModal").showModal();
}

async function request(url, options = {}) {
    const response = await fetch(url, { cache: "no-store", ...options });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || `HTTP ${response.status}`);
    return result;
}

async function loadTeachers() {
    if (busy) return;
    el("refreshButton").disabled = true;
    try {
        const result = await request(API_URL);
        if (!Array.isArray(result.data)) throw new Error("Invalid teacher records format");
        teachers = result.data;
        el("totalTeachers").textContent = teachers.length;
        const departments = [...new Set(teachers.map(t => t.department).filter(Boolean))].sort();
        el("totalDepartments").textContent = departments.length;
        const selected = el("filterDepartment").value;
        el("filterDepartment").replaceChildren(new Option("All Departments", ""), ...departments.map(d => new Option(d, d)));
        el("filterDepartment").value = departments.includes(selected) ? selected : "";
        applyFilters();
        message(el("dashboardMessage"), "");
    } catch (error) {
        message(el("dashboardMessage"), `Unable to load teachers: ${error.message}`, "error");
        if (!teachers.length) tableMessage("Unable to load teacher records.");
    } finally {
        el("refreshButton").disabled = false;
    }
}

function applyFilters(resetPage = false) {
    if (resetPage) page = 1;
    const term = el("searchInput").value.trim().toLowerCase();
    const department = el("filterDepartment").value;
    filtered = teachers.filter(teacher => {
        if (department && teacher.department !== department) return false;
        const fields = ["_id", "name", "email", "department", "subject"];
        return fields.some(key => String(teacher[key] ?? "").toLowerCase().includes(term));
    });
    switch (el("sortBy").value) {
        case "oldest": filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); break;
        case "nameAsc": filtered.sort((a, b) => a.name.localeCompare(b.name)); break;
        case "nameDesc": filtered.sort((a, b) => b.name.localeCompare(a.name)); break;
        case "departmentAsc": filtered.sort((a, b) => a.department.localeCompare(b.department)); break;
        default: filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    el("filteredCount").textContent = filtered.length;
    page = Math.min(page, Math.max(1, Math.ceil(filtered.length / Number(el("rowsPerPage").value))));
    renderTable();
}

function tableMessage(text, showAdd = false) {
    const cell = document.createElement("td");
    cell.colSpan = 7;
    cell.className = "empty-message";
    const label = document.createElement("p");
    label.textContent = text;
    cell.append(label);
    if (showAdd) {
        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.className = "btn-primary empty-add-button";
        addButton.textContent = "Add Teacher";
        addButton.addEventListener("click", () => openForm());
        cell.append(addButton);
    }
    const row = document.createElement("tr");
    row.append(cell);
    el("teacherTable").replaceChildren(row);
}

function button(label, className, onClick) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = className;
    if (["View", "Edit", "Delete"].includes(label)) {
        item.setAttribute("aria-label", `${label} teacher`);
        item.title = `${label} teacher`;
        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.classList.add("icon");
        const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
        use.setAttribute("href", `#icon-${label.toLowerCase()}`);
        icon.append(use);
        item.append(icon);
    } else item.textContent = label;
    item.addEventListener("click", onClick);
    return item;
}

function renderTable() {
    const size = Number(el("rowsPerPage").value);
    const start = (page - 1) * size;
    const items = filtered.slice(start, start + size);
    const body = el("teacherTable");
    body.replaceChildren();
    if (!items.length) tableMessage(teachers.length ? "No teachers match your search or filters." : "No teacher records available.", teachers.length === 0);
    for (const teacher of items) {
        const row = document.createElement("tr");
        const idCell = document.createElement("td");
        idCell.textContent = `…${teacher._id.slice(-8)}`;
        idCell.title = teacher._id;
        idCell.setAttribute("aria-label", `Teacher ID ${teacher._id}`);
        idCell.dataset.label = "Teacher ID";
        row.append(idCell);
        const photoCell = document.createElement("td");
        const avatar = document.createElement("span");
        avatar.className = "record-avatar";
        avatar.setAttribute("aria-label", `${teacher.name} avatar`);
        if (teacher.photo) {
            const image = document.createElement("img");
            image.src = teacher.photo;
            image.alt = "";
            avatar.append(image);
        } else {
            avatar.textContent = teacher.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
        }
        photoCell.append(avatar);
        photoCell.dataset.label = "Photo";
        row.append(photoCell);
        for (const [index, value] of [teacher.name, teacher.email, teacher.department, teacher.subject].entries()) {
            const cell = document.createElement("td");
            cell.dataset.label = ["Name", "Email", "Department", "Subject"][index];
            cell.textContent = value ?? "";
            row.append(cell);
        }
        const actions = document.createElement("td");
        const group = document.createElement("div");
        group.className = "action-buttons";
        group.append(
            button("View", "btn-view", () => viewTeacher(teacher._id)),
            button("Edit", "btn-edit", () => editTeacher(teacher._id)),
            button("Delete", "btn-delete", () => openDelete(teacher))
        );
        actions.append(group);
        actions.dataset.label = "Actions";
        row.append(actions);
        body.append(row);
    }
    el("paginationInfo").textContent = `Showing ${items.length ? start + 1 : 0} to ${Math.min(start + items.length, filtered.length)} of ${filtered.length} records`;
    const totalPages = Math.max(1, Math.ceil(filtered.length / size));
    el("prevButton").disabled = page === 1;
    el("nextButton").disabled = page === totalPages;
    const numbers = el("pageNumbers");
    numbers.replaceChildren();
    const first = Math.max(1, Math.min(page - 2, totalPages - 4));
    for (let number = first; number <= Math.min(totalPages, first + 4); number++) {
        const item = button(String(number), "pagination-btn", () => { page = number; renderTable(); });
        if (number === page) item.classList.add("active");
        numbers.append(item);
    }
}

function openForm(teacher = null) {
    el("teacherForm").reset();
    el("teacherId").value = teacher?._id || "";
    for (const field of ["name", "email", "department", "subject"]) el(field).value = teacher?.[field] || "";
    showRecordPhoto(el("teacherPhotoPreview"), teacher?.photo);
    el("teacherPhotoHint").hidden = !teacher?.photo;
    el("formTitle").textContent = teacher ? "Edit Teacher" : "Add Teacher";
    el("formSubtitle").textContent = teacher ? "Update the teacher information below." : "Enter the teacher information below.";
    el("saveButton").textContent = teacher ? "Update Teacher" : "Save Teacher";
    message(el("formMessage"), "");
    el("teacherModal").showModal();
}

async function getTeacher(id) {
    return (await request(`${API_URL}/${encodeURIComponent(id)}`)).data;
}

async function editTeacher(id) {
    try { openForm(await getTeacher(id)); }
    catch (error) { message(el("dashboardMessage"), error.message, "error"); }
}

async function viewTeacher(id) {
    try {
        const teacher = await getTeacher(id);
        const details = el("teacherDetails");
        details.replaceChildren();
        if (teacher.photo) {
            const image = document.createElement("img");
            image.className = "detail-photo";
            image.src = teacher.photo;
            image.alt = "Teacher photo";
            details.append(image);
        }
        for (const [label, value] of [["Teacher ID", teacher._id], ["Name", teacher.name], ["Email", teacher.email], ["Department", teacher.department], ["Subject", teacher.subject], ["Date Created", teacher.createdAt], ["Last Updated", teacher.updatedAt]]) {
            const group = document.createElement("div");
            group.className = "detail-group";
            const title = document.createElement("span");
            title.className = "detail-label";
            title.textContent = label;
            const content = document.createElement("p");
            content.textContent = label.startsWith("Date") || label.startsWith("Last") ? new Date(value).toLocaleString() : value ?? "";
            group.append(title, content);
            details.append(group);
        }
        el("viewModal").showModal();
    } catch (error) { message(el("dashboardMessage"), error.message, "error"); }
}

async function saveTeacher(event) {
    event.preventDefault();
    if (busy) return;
    const id = el("teacherId").value;
    const teacher = Object.fromEntries(["name", "email", "department", "subject"].map(field => [field, el(field).value.trim()]));
    teacher.email = teacher.email.toLowerCase();
    busy = true;
    el("saveButton").disabled = true;
    try {
        const photo = await readRecordPhoto(el("teacherPhoto"));
        if (photo) teacher.photo = photo;
        const result = await request(id ? `${API_URL}/${encodeURIComponent(id)}` : API_URL, {
            method: id ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(teacher)
        });
        el("teacherModal").close();
        busy = false;
        await loadTeachers();
        showSuccessDialog(result.message);
    } catch (error) { message(el("formMessage"), error.message, "error"); }
    finally { busy = false; el("saveButton").disabled = false; }
}

function openDelete(teacher) {
    teacherToDelete = teacher;
    el("deleteTeacherName").textContent = teacher.name;
    message(el("deleteMessage"), "");
    el("deleteModal").showModal();
}

async function deleteTeacher() {
    if (busy || !teacherToDelete) return;
    busy = true;
    el("confirmDeleteButton").disabled = true;
    try {
        const result = await request(`${API_URL}/${encodeURIComponent(teacherToDelete._id)}`, { method: "DELETE" });
        el("deleteModal").close();
        teacherToDelete = null;
        busy = false;
        await loadTeachers();
        showSuccessDialog(result.message);
    } catch (error) { message(el("deleteMessage"), error.message, "error"); }
    finally { busy = false; el("confirmDeleteButton").disabled = false; }
}

el("teacherForm").addEventListener("submit", saveTeacher);
el("closeSuccessButton").addEventListener("click", () => el("successModal").close());
el("teacherPhoto").addEventListener("change", async () => {
    try {
        const photo = await readRecordPhoto(el("teacherPhoto"));
        if (photo) showRecordPhoto(el("teacherPhotoPreview"), photo);
    } catch (error) {
        el("teacherPhoto").value = "";
        message(el("formMessage"), error.message, "error");
    }
});
el("addTeacherButton").addEventListener("click", () => openForm());
el("refreshButton").addEventListener("click", loadTeachers);
el("confirmDeleteButton").addEventListener("click", deleteTeacher);
for (const id of ["searchInput", "filterDepartment", "sortBy", "rowsPerPage"]) {
    el(id).addEventListener(id === "searchInput" ? "input" : "change", () => applyFilters(true));
}
el("resetFiltersButton").addEventListener("click", () => {
    for (const id of ["searchInput", "filterDepartment"]) el(id).value = "";
    el("sortBy").value = "newest";
    applyFilters(true);
});
el("prevButton").addEventListener("click", () => { if (page > 1) { page--; renderTable(); } });
el("nextButton").addEventListener("click", () => { if (page * Number(el("rowsPerPage").value) < filtered.length) { page++; renderTable(); } });
for (const id of ["closeFormButton", "cancelButton"]) el(id).addEventListener("click", () => { if (!busy) el("teacherModal").close(); });
for (const id of ["closeViewButton", "modalCloseButton"]) el(id).addEventListener("click", () => el("viewModal").close());
for (const id of ["closeDeleteButton", "cancelDeleteButton"]) el(id).addEventListener("click", () => { if (!busy) el("deleteModal").close(); });
loadTeachers();
