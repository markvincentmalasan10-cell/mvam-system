// ========================================
// 1. API CONFIGURATION
// ========================================

const API_URL = "/api/students";


// ========================================
// 2. GLOBAL VARIABLES
// ========================================

let allStudents = [];
let filteredStudents = [];

let currentPage = 1;
let rowsPerPage = 10;

let studentToDelete = null;

let isSaving = false;
let isDeleting = false;
let isLoading = false;
let isOpeningDetails = false;

let hasLoaded = false;


// ========================================
// 3. DOM ELEMENTS
// ========================================

const getElement = id => document.getElementById(id);

const form = getElement("studentForm");
const studentTable = getElement("studentTable");

const studentModal = getElement("studentModal");
const viewModal = getElement("viewModal");
const deleteModal = getElement("deleteModal");

const message = getElement("message");
const dashboardMessage = getElement("dashboardMessage");
const deleteMessage = getElement("deleteMessage");

const searchInput = getElement("searchInput");

const filterCourse = getElement("filterCourse");
const filterYear = getElement("filterYear");

const sortBy = getElement("sortBy");
const rowsPerPageSelect = getElement("rowsPerPage");

const saveButton = getElement("saveButton");
const refreshButton = getElement("refreshButton");
const confirmDeleteButton = getElement("confirmDeleteButton");


// ========================================
// 4. YEAR LEVEL LABELS
// ========================================

const yearLevels = {

    1: "1st Year",
    2: "2nd Year",
    3: "3rd Year",
    4: "4th Year",
    5: "5th Year"

};


// ========================================
// 5. HELPER FUNCTIONS
// ========================================


// SHOW MESSAGE

function showMessage(element, text, type) {

    element.textContent = text;
    element.className = type;

}


// CLEAR MESSAGE

function clearMessage(element) {

    element.textContent = "";
    element.className = "";

}


// NORMALIZE TEXT

function normalizeText(value) {

    return String(value ?? "")
        .trim()
        .toLowerCase();

}


// NORMALIZE COURSE

function normalizeCourse(value) {

    return String(value ?? "")
        .trim()
        .toUpperCase();

}


// FORMAT DATE

function formatDate(value) {

    if (!value) {
        return "Not available";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleString();

}


// CHECK IF A MODAL IS OPEN

function isModalOpen() {

    return studentModal.open ||
           viewModal.open ||
           deleteModal.open ||
           getElement("successModal").open;

}

function showSuccessDialog(text) {
    getElement("successText").textContent = text;
    getElement("successModal").showModal();
}


// ========================================
// 6. API REQUEST FUNCTION
// ========================================

async function apiRequest(url, options = {}) {

    const response = await fetch(url, {

        cache: "no-store",

        ...options

    });

    const responseText = await response.text();

    let result;

    try {

        result = JSON.parse(responseText);

    } catch (error) {

        throw new Error(
            `Server did not return valid JSON (HTTP ${response.status}).`
        );

    }

    if (!response.ok) {

        throw new Error(

            result?.message ||

            `Request failed: HTTP ${response.status}`

        );

    }

    return result;

}


// ========================================
// 7. GET ALL STUDENTS
// ========================================

async function loadStudents() {

    if (isLoading) return false;

    isLoading = true;

    refreshButton.disabled = true;
    refreshButton.querySelector(".button-label").textContent = "Loading...";

    clearMessage(dashboardMessage);

    if (!hasLoaded) {

        displayTableMessage("Loading student records...");

    }

    try {

        const result = await apiRequest(API_URL);

        console.log("Student API response:", result);


        // SUPPORT DIFFERENT API RESPONSE FORMATS

        if (Array.isArray(result)) {

            allStudents = result;

        } else if (Array.isArray(result.data)) {

            allStudents = result.data;

        } else if (Array.isArray(result.students)) {

            allStudents = result.students;

        } else {

            throw new Error(
                "The API returned an invalid student records format."
            );

        }

        hasLoaded = true;

        console.log("Loaded students:", allStudents);


        // UPDATE DASHBOARD

        updateSummary();

        populateCourseFilter();

        applyFilters(false);

        return true;

    } catch (error) {

        console.error("Error loading students:", error);

        showMessage(

            dashboardMessage,

            "Unable to load students: " + error.message,

            "error"

        );

        if (!hasLoaded) {

            displayTableMessage(
                "Unable to load student records. Check the API connection."
            );

            getElement("totalStudents").textContent = "—";
            getElement("totalCourses").textContent = "—";
            getElement("filteredCount").textContent = "—";

        }

        return false;

    } finally {

        isLoading = false;

        refreshButton.disabled = false;
        refreshButton.querySelector(".button-label").textContent = "Refresh";

    }

}


// ========================================
// 8. CREATE AND UPDATE STUDENT
// ========================================

async function saveStudent(event) {

    event.preventDefault();

    if (isSaving || isLoading) return;


    // GET STUDENT ID

    const id = getElement("studentId").value;


    // GET FORM VALUES

    const student = {

        name: getElement("name").value.trim(),

        email: getElement("email")
            .value.trim().toLowerCase(),

        course: normalizeCourse(
            getElement("course").value
        ),

        yearLevel: Number(
            getElement("yearLevel").value
        )

    };


    // VALIDATE INPUT

    if (
        !student.name ||
        !student.email ||
        !student.course ||
        !Number.isInteger(student.yearLevel) ||
        student.yearLevel < 1 ||
        student.yearLevel > 5
    ) {

        showMessage(
            message,
            "Please complete all required fields correctly.",
            "error"
        );

        return;

    }


    // DETERMINE REQUEST METHOD

    const method = id ? "PUT" : "POST";


    // DETERMINE API ENDPOINT

    const url = id

        ? `${API_URL}/${encodeURIComponent(id)}`

        : API_URL;


    isSaving = true;

    saveButton.disabled = true;

    saveButton.textContent = id
        ? "Updating..."
        : "Saving...";

    clearMessage(message);


    try {

        const photo = await readRecordPhoto(getElement("studentPhoto"));
        if (photo) student.photo = photo;

        const result = await apiRequest(url, {

            method: method,

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(student)

        });


        // CLOSE MODAL

        studentModal.close();

        resetForm();


        // RELOAD RECORDS

        const loaded = await loadStudents();


        const successMessage = result.message ||

            (id
                ? "Student updated successfully."
                : "Student created successfully.");


        showSuccessDialog(loaded
            ? successMessage
            : successMessage + " Please refresh the table.");

    } catch (error) {

        console.error("Error saving student:", error);

        showMessage(
            message,
            error.message,
            "error"
        );

    } finally {

        isSaving = false;

        saveButton.disabled = false;

        saveButton.textContent =

            getElement("studentId").value

                ? "Update Student"

                : "Save Student";

    }

}


// ========================================
// 9. GET STUDENT BY ID
// ========================================

async function getStudentById(id) {

    const result = await apiRequest(

        `${API_URL}/${encodeURIComponent(id)}`

    );


    // SUPPORT WRAPPED OR DIRECT OBJECT RESPONSE

    const student = result.data || result.student || result;

    if (!student || !student._id) {

        throw new Error("Invalid student information.");

    }

    return student;

}


// ========================================
// 10. VIEW STUDENT
// ========================================

async function viewStudent(id) {

    if (isOpeningDetails || isModalOpen()) return;

    isOpeningDetails = true;

    clearMessage(dashboardMessage);

    try {

        const student = await getStudentById(id);

        if (isModalOpen()) return;


        // DISPLAY STUDENT INFORMATION

        getElement("viewId").textContent =
            student._id;

        getElement("viewName").textContent =
            student.name;

        getElement("viewEmail").textContent =
            student.email;

        getElement("viewCourse").textContent =
            student.course;

        getElement("viewYearLevel").textContent =
            yearLevels[student.yearLevel] ||
            student.yearLevel;

        getElement("viewCreatedAt").textContent =
            formatDate(student.createdAt);

        getElement("viewUpdatedAt").textContent =
            formatDate(student.updatedAt);

        showRecordPhoto(getElement("viewStudentPhoto"), student.photo);


        // OPEN VIEW MODAL

        viewModal.showModal();

    } catch (error) {

        console.error("Error viewing student:", error);

        showMessage(
            dashboardMessage,
            error.message,
            "error"
        );

    } finally {

        isOpeningDetails = false;

    }

}


// ========================================
// 11. EDIT STUDENT
// ========================================

async function editStudent(id) {

    if (isOpeningDetails || isModalOpen()) return;

    isOpeningDetails = true;

    clearMessage(dashboardMessage);

    try {

        const student = await getStudentById(id);

        if (isModalOpen()) return;

        resetForm();


        // POPULATE FORM

        getElement("studentId").value =
            student._id;

        getElement("name").value =
            student.name;

        getElement("email").value =
            student.email;

        getElement("course").value =
            student.course;

        getElement("yearLevel").value =
            student.yearLevel;

        showRecordPhoto(getElement("studentPhotoPreview"), student.photo);
        getElement("studentPhotoHint").hidden = !student.photo;


        // CHANGE MODAL TITLE

        getElement("formTitle").textContent =
            "Edit Student";

        getElement("formSubtitle").textContent =
            "Update the student information below.";

        saveButton.textContent =
            "Update Student";


        // OPEN EDIT MODAL

        studentModal.showModal();

    } catch (error) {

        console.error("Error editing student:", error);

        showMessage(
            dashboardMessage,
            error.message,
            "error"
        );

    } finally {

        isOpeningDetails = false;

    }

}


// ========================================
// 12. DELETE STUDENT
// ========================================


// OPEN DELETE CONFIRMATION

function openDeleteModal(student) {

    if (isModalOpen() || isDeleting) return;

    studentToDelete = student._id;

    getElement("deleteStudentName").textContent =
        student.name;

    clearMessage(deleteMessage);

    deleteModal.showModal();

}


// CONFIRM DELETE

async function deleteStudent() {

    if (!studentToDelete || isDeleting || isLoading) return;

    isDeleting = true;

    confirmDeleteButton.disabled = true;

    confirmDeleteButton.textContent = "Deleting...";

    clearMessage(deleteMessage);

    try {

        const result = await apiRequest(

            `${API_URL}/${encodeURIComponent(studentToDelete)}`,

            {
                method: "DELETE"
            }

        );


        // CLOSE MODAL

        deleteModal.close();

        studentToDelete = null;


        // RELOAD STUDENTS

        const loaded = await loadStudents();


        const successMessage = result.message ||
            "Student deleted successfully.";


        showSuccessDialog(loaded
            ? successMessage
            : successMessage + " Please refresh the table.");

    } catch (error) {

        console.error("Error deleting student:", error);

        showMessage(
            deleteMessage,
            error.message,
            "error"
        );

    } finally {

        isDeleting = false;

        confirmDeleteButton.disabled = false;

        confirmDeleteButton.textContent =
            "Delete Student";

    }

}


// ========================================
// 13. SUMMARY CARDS
// ========================================

function updateSummary() {

    const courses = new Set(

        allStudents

            .map(student => normalizeCourse(student.course))

            .filter(Boolean)

    );

    getElement("totalStudents").textContent =
        allStudents.length;

    getElement("totalCourses").textContent =
        courses.size;

}


// ========================================
// 14. POPULATE COURSE FILTER
// ========================================

function populateCourseFilter() {

    const previousCourse = filterCourse.value;

    const courses = [

        ...new Set(

            allStudents

                .map(student => normalizeCourse(student.course))

                .filter(Boolean)

        )

    ].sort();


    // CLEAR EXISTING OPTIONS

    filterCourse.replaceChildren();


    // ADD DEFAULT OPTION

    filterCourse.add(

        new Option("All Courses", "")

    );


    // ADD AVAILABLE COURSES

    courses.forEach(course => {

        filterCourse.add(

            new Option(course, course)

        );

    });


    // RESTORE PREVIOUS FILTER

    if (courses.includes(previousCourse)) {

        filterCourse.value = previousCourse;

    }

}


// ========================================
// 15. AUTOMATIC SEARCH AND FILTERING
// ========================================

function applyFilters(resetPage = true) {

    if (!hasLoaded) return;

    const keyword = normalizeText(searchInput.value);

    const selectedCourse = filterCourse.value;

    const selectedYear = filterYear.value;


    filteredStudents = allStudents.filter(student => {

        const fields = [student._id, student.name, student.email,
            student.course, student.yearLevel, yearLevels[student.yearLevel]];
        const matchesSearch = fields.some(value =>
            normalizeText(value).includes(keyword)
        );


        // COURSE FILTER

        const matchesCourse =

            selectedCourse === "" ||

            normalizeCourse(student.course) === selectedCourse;


        // YEAR LEVEL FILTER

        const matchesYear =

            selectedYear === "" ||

            String(student.yearLevel) === selectedYear;


        // COMBINE ALL CONDITIONS

        return matchesSearch &&
               matchesCourse &&
               matchesYear;

    });


    // APPLY SORTING

    sortStudents();


    // UPDATE FILTERED COUNT

    getElement("filteredCount").textContent =
        filteredStudents.length;


    // RESET PAGE

    if (resetPage) {

        currentPage = 1;

    }


    // PREVENT INVALID PAGE

    currentPage = Math.min(
        currentPage,
        getTotalPages()
    );


    // UPDATE TABLE AUTOMATICALLY

    renderTable();

}


// ========================================
// 16. SORT STUDENTS
// ========================================

function sortStudents() {

    const selectedSort = sortBy.value;

    filteredStudents.sort((a, b) => {

        switch (selectedSort) {

            case "nameAsc":

                return normalizeText(a.name)
                    .localeCompare(normalizeText(b.name));


            case "nameDesc":

                return normalizeText(b.name)
                    .localeCompare(normalizeText(a.name));


            case "emailAsc":

                return normalizeText(a.email)
                    .localeCompare(normalizeText(b.email));


            case "emailDesc":

                return normalizeText(b.email)
                    .localeCompare(normalizeText(a.email));


            case "courseAsc":

                return normalizeText(a.course)
                    .localeCompare(normalizeText(b.course));


            case "courseDesc":

                return normalizeText(b.course)
                    .localeCompare(normalizeText(a.course));


            case "yearAsc":

                return Number(a.yearLevel) -
                       Number(b.yearLevel);


            case "yearDesc":

                return Number(b.yearLevel) -
                       Number(a.yearLevel);


            case "oldest":

                return getCreatedTime(a) -
                       getCreatedTime(b);


            case "newest":

            default:

                return getCreatedTime(b) -
                       getCreatedTime(a);

        }

    });

}


// GET CREATION TIME

function getCreatedTime(student) {

    const time = new Date(student.createdAt).getTime();

    if (Number.isFinite(time)) {

        return time;

    }

    // USE MONGODB OBJECT ID TIMESTAMP IF AVAILABLE

    if (/^[a-f0-9]{24}$/i.test(student._id || "")) {

        return parseInt(
            student._id.substring(0, 8),
            16
        ) * 1000;

    }

    return 0;

}


// ========================================
// 17. RESET FILTERS
// ========================================

function resetFilters() {


    searchInput.value = "";

    filterCourse.value = "";

    filterYear.value = "";

    sortBy.value = "newest";

    rowsPerPageSelect.value = "10";

    rowsPerPage = 10;

    currentPage = 1;

    applyFilters();

}


// ========================================
// 18. DISPLAY TABLE MESSAGE
// ========================================

function displayTableMessage(text, showAdd = false) {

    studentTable.replaceChildren();

    const row = document.createElement("tr");

    const cell = document.createElement("td");

    cell.colSpan = 7;

    cell.className = "empty-message";

    const label = document.createElement("p");
    label.textContent = text;
    cell.appendChild(label);
    if (showAdd) {
        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.className = "btn-primary empty-add-button";
        addButton.textContent = "Add Student";
        addButton.addEventListener("click", openAddModal);
        cell.appendChild(addButton);
    }

    row.appendChild(cell);

    studentTable.appendChild(row);

}


// ========================================
// 19. RENDER STUDENT TABLE
// ========================================

function renderTable() {

    studentTable.replaceChildren();


    // PAGINATION RANGE

    const start = (currentPage - 1) * rowsPerPage;

    const end = start + rowsPerPage;


    // RECORDS FOR CURRENT PAGE

    const pageStudents = filteredStudents.slice(
        start,
        end
    );


    // EMPTY TABLE

    if (pageStudents.length === 0) {

        displayTableMessage(

            allStudents.length === 0

                ? "No student records available."

                : "No students match your search or filters.",
            allStudents.length === 0

        );

        updatePagination();

        return;

    }


    // CREATE TABLE ROWS

    pageStudents.forEach(student => {

        const row = document.createElement("tr");

        const idCell = document.createElement("td");
        idCell.textContent = `…${student._id.slice(-8)}`;
        idCell.title = student._id;
        idCell.setAttribute("aria-label", `Student ID ${student._id}`);
        idCell.dataset.label = "Student ID";
        row.appendChild(idCell);

        const photoCell = document.createElement("td");
        const avatar = document.createElement("span");
        avatar.className = "record-avatar";
        avatar.setAttribute("aria-label", `${student.name} avatar`);
        if (student.photo) {
            const image = document.createElement("img");
            image.src = student.photo;
            image.alt = "";
            avatar.appendChild(image);
        } else {
            avatar.textContent = student.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
        }
        photoCell.appendChild(avatar);
        photoCell.dataset.label = "Photo";
        row.appendChild(photoCell);

        const values = [

            student.name,

            student.email,

            student.course,

            yearLevels[student.yearLevel] ||
            student.yearLevel

        ];


        // CREATE TABLE CELLS

        values.forEach((value, index) => {

            const cell = document.createElement("td");
            cell.dataset.label = ["Name", "Email", "Course", "Year Level"][index];

            cell.textContent = value ?? "";

            row.appendChild(cell);

        });


        // CREATE ACTION BUTTONS

        const actionCell = document.createElement("td");

        const actionButtons = document.createElement("div");

        actionButtons.className = "action-buttons";


        const viewButton = createButton(

            "View",

            "btn-view",

            () => viewStudent(student._id)

        );


        const editButton = createButton(

            "Edit",

            "btn-edit",

            () => editStudent(student._id)

        );


        const deleteButton = createButton(

            "Delete",

            "btn-delete",

            () => openDeleteModal(student)

        );


        actionButtons.append(

            viewButton,

            editButton,

            deleteButton

        );


        actionCell.appendChild(actionButtons);
        actionCell.dataset.label = "Actions";

        row.appendChild(actionCell);

        studentTable.appendChild(row);

    });


    updatePagination();

}


// ========================================
// 20. CREATE BUTTON
// ========================================

function createButton(text, className, action) {

    const button = document.createElement("button");

    button.type = "button";

    if (["View", "Edit", "Delete"].includes(text)) {
        button.setAttribute("aria-label", `${text} student`);
        button.title = `${text} student`;
        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.classList.add("icon");
        const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
        use.setAttribute("href", `#icon-${text.toLowerCase()}`);
        icon.appendChild(use);
        button.appendChild(icon);
    } else {
        button.textContent = text;
    }

    button.className = className;

    button.addEventListener("click", action);

    return button;

}


// ========================================
// 21. PAGINATION
// ========================================

function getTotalPages() {

    return Math.max(

        1,

        Math.ceil(
            filteredStudents.length / rowsPerPage
        )

    );

}


// UPDATE PAGINATION

function updatePagination() {

    const totalRecords = filteredStudents.length;

    const totalPages = getTotalPages();


    const start = totalRecords === 0

        ? 0

        : (currentPage - 1) * rowsPerPage + 1;


    const end = Math.min(

        currentPage * rowsPerPage,

        totalRecords

    );


    getElement("paginationInfo").textContent =

        `Showing ${start} to ${end} of ${totalRecords} records`;


    getElement("prevButton").disabled =
        currentPage === 1;

    getElement("nextButton").disabled =
        currentPage === totalPages;


    const pageNumbers = getElement("pageNumbers");

    pageNumbers.replaceChildren();

    if (totalRecords === 0) return;


    // DISPLAY UP TO FIVE PAGE NUMBERS

    const firstPage = Math.max(

        1,

        Math.min(currentPage - 2, totalPages - 4)

    );

    const lastPage = Math.min(

        totalPages,

        firstPage + 4

    );


    for (let page = firstPage; page <= lastPage; page++) {

        const button = createButton(

            page,

            "pagination-btn",

            () => changePage(page)

        );

        button.setAttribute(
            "aria-label",
            `Page ${page}`
        );

        if (page === currentPage) {

            button.classList.add("active");

            button.setAttribute(
                "aria-current",
                "page"
            );

        }

        pageNumbers.appendChild(button);

    }

}


// CHANGE PAGE

function changePage(page) {

    if (page < 1 || page > getTotalPages()) {

        return;

    }

    currentPage = page;

    renderTable();

}


// ========================================
// 22. MODAL FUNCTIONS
// ========================================


// RESET FORM

function resetForm() {
    showRecordPhoto(getElement("studentPhotoPreview"), "");
    getElement("studentPhotoHint").hidden = true;

    form.reset();

    getElement("studentId").value = "";

    getElement("formTitle").textContent =
        "Add Student";

    getElement("formSubtitle").textContent =
        "Enter the student information below.";

    saveButton.textContent =
        "Save Student";

    clearMessage(message);

}


// OPEN ADD STUDENT MODAL

function openAddModal() {

    if (isSaving || isModalOpen()) return;

    resetForm();

    clearMessage(dashboardMessage);

    studentModal.showModal();

}


// CLOSE ADD OR EDIT MODAL

function closeFormModal() {

    if (isSaving) return;

    studentModal.close();

    resetForm();

}


// CLOSE VIEW MODAL

function closeViewModal() {

    viewModal.close();

}


// CLOSE DELETE MODAL

function closeDeleteModal() {

    if (isDeleting) return;

    deleteModal.close();

    studentToDelete = null;

    clearMessage(deleteMessage);

}


// ========================================
// 23. CRUD EVENT LISTENERS
// ========================================

form.addEventListener("submit", saveStudent);
getElement("closeSuccessButton").addEventListener("click", () => getElement("successModal").close());
getElement("studentPhoto").addEventListener("change", async () => {
    try {
        const photo = await readRecordPhoto(getElement("studentPhoto"));
        if (photo) showRecordPhoto(getElement("studentPhotoPreview"), photo);
    } catch (error) {
        getElement("studentPhoto").value = "";
        showMessage(message, error.message, "error");
    }
});


getElement("addStudentButton")
    .addEventListener("click", openAddModal);


refreshButton.addEventListener("click", loadStudents);


confirmDeleteButton.addEventListener(
    "click",
    deleteStudent
);


// ========================================
// 24. AUTOMATIC FILTER EVENT LISTENERS
// ========================================


// REAL-TIME SEARCH

searchInput.addEventListener("input", () => {

    applyFilters();

});


// SEARCH FIELD


// COURSE FILTER

filterCourse.addEventListener("change", () => {

    applyFilters();

});


// YEAR LEVEL FILTER

filterYear.addEventListener("change", () => {

    applyFilters();

});


// SORTING

sortBy.addEventListener("change", () => {

    applyFilters();

});


// RECORDS PER PAGE

rowsPerPageSelect.addEventListener("change", () => {

    rowsPerPage = Number(rowsPerPageSelect.value);

    currentPage = 1;

    applyFilters();

});


// RESET FILTERS

getElement("resetFiltersButton")
    .addEventListener("click", resetFilters);


// ========================================
// 25. PAGINATION EVENT LISTENERS
// ========================================

getElement("prevButton")
    .addEventListener("click", () => {

        changePage(currentPage - 1);

    });


getElement("nextButton")
    .addEventListener("click", () => {

        changePage(currentPage + 1);

    });


// ========================================
// 26. MODAL EVENT LISTENERS
// ========================================


// ADD AND EDIT MODAL

getElement("closeFormButton")
    .addEventListener("click", closeFormModal);

getElement("cancelButton")
    .addEventListener("click", closeFormModal);


// VIEW MODAL

getElement("closeViewButton")
    .addEventListener("click", closeViewModal);

getElement("modalCloseButton")
    .addEventListener("click", closeViewModal);


// DELETE MODAL

getElement("closeDeleteButton")
    .addEventListener("click", closeDeleteModal);

getElement("cancelDeleteButton")
    .addEventListener("click", closeDeleteModal);


// CLOSE MODAL WHEN CLICKING OUTSIDE

studentModal.addEventListener("click", event => {

    if (event.target === studentModal) {

        closeFormModal();

    }

});


viewModal.addEventListener("click", event => {

    if (event.target === viewModal) {

        closeViewModal();

    }

});


deleteModal.addEventListener("click", event => {

    if (event.target === deleteModal) {

        closeDeleteModal();

    }

});


// PREVENT CLOSING WHILE SAVING

studentModal.addEventListener("cancel", event => {

    if (isSaving) {

        event.preventDefault();

    }

});


// PREVENT CLOSING WHILE DELETING

deleteModal.addEventListener("cancel", event => {

    if (isDeleting) {

        event.preventDefault();

    }

});


// RESET FORM AFTER CLOSING

studentModal.addEventListener("close", () => {

    if (!studentModal.open) {

        resetForm();

    }

});


// RESET DELETE SELECTION

deleteModal.addEventListener("close", () => {

    if (!deleteModal.open) {

        studentToDelete = null;

        clearMessage(deleteMessage);

    }

});


// ========================================
// 27. INITIALIZE APPLICATION
// ========================================

console.log("Student Management System initialized.");

loadStudents();
