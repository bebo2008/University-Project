const API_URL = "http://localhost:3000";
const studentId = sessionStorage.getItem("studentId");
const professorId = sessionStorage.getItem("professorId");

let currentUser = null;
let isProfessor = Boolean(professorId);
let editingKey = null; // يحفظ اسم المادة أثناء التعديل

// 1. التحية الديناميكية حسب الوقت
function setDynamicGreeting() {
  const hour = new Date().getHours();
  const greetingEl = document.getElementById("greetingText");
  if (hour < 12) greetingEl.textContent = "Good Morning";
  else if (hour < 18) greetingEl.textContent = "Good Afternoon";
  else greetingEl.textContent = "Good Evening";
}
setDynamicGreeting();

// 2. التنقل بين الأقسام وزر تسجيل الخروج
const navLinks = document.querySelectorAll("a[data-section]");
const quickBtns = document.querySelectorAll("[data-target]");
const sections = document.querySelectorAll(".dashboard-section");

function showSection(sectionName) {
  const target = document.getElementById(`${sectionName}-section`);
  if (!target) return;

  sections.forEach(sec => sec.classList.add("hidden"));
  target.classList.remove("hidden");

  navLinks.forEach(link => {
    link.classList.toggle("active", link.dataset.section === sectionName);
  });
}

navLinks.forEach(link => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    showSection(link.dataset.section);
  });
});

quickBtns.forEach(btn => {
  btn.addEventListener("click", () => showSection(btn.dataset.target));
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.clear();
  window.location.href = "login.html";
});

// 3. جلب البيانات من الـ API (GET) للطالب أو البروفيسور
async function loadDashboardData() {
  try {
    const endpoint = isProfessor ? `professors/${professorId}` : `students/${studentId || "1"}`;
    const response = await fetch(`${API_URL}/${endpoint}`);
    currentUser = await response.json();

    // تعبئة الاسم والصورة في الشريط العلوي والترحيب
    document.getElementById("topUserName").textContent = currentUser.name;
    document.getElementById("bannerUserName").textContent = currentUser.name;
    document.getElementById("topUserAvatar").src = currentUser.avatar;
    document.getElementById("bannerUserAvatar").src = currentUser.avatar;
    document.getElementById("userFaculty").textContent = currentUser.college;
    // تعبئة بيانات قسم الملف الشخصي (My Profile)
    document.getElementById("profAvatar").src = currentUser.avatar;
    document.getElementById("profName").textContent = currentUser.name;
    document.getElementById("profRole").textContent = isProfessor ? "Professor" : "Student";
    document.getElementById("profEmail").textContent = currentUser.email;
    document.getElementById("profPhone").textContent = currentUser.phone;
    document.getElementById("profCollege").textContent = currentUser.college;

    if (isProfessor) {
      document.getElementById("profLocationLabel").textContent = "Office";
      document.getElementById("profLocation").textContent = currentUser.office;
    } else {
      document.getElementById("profLocationLabel").textContent = "Location";
      document.getElementById("profLocation").textContent = `${currentUser.city}, ${currentUser.country}`;
    }

    if (isProfessor) {
      // تكييف البطاقات والنموذج للبروفيسور
      document.getElementById("userCourses").textContent = `${currentUser.courses.length} Courses`;
      document.getElementById("userGpa").previousElementSibling.textContent = "Office";
      document.getElementById("userGpa").textContent = currentUser.office;
      document.getElementById("userLocation").previousElementSibling.textContent = "Office Hours";
      document.getElementById("userLocation").textContent = currentUser.officeHours;
      document.getElementById("courseGradeInput").classList.add("hidden");
      document.getElementById("courseGradeInput").removeAttribute("required");
    } else {
      // تعبئة بطاقات الطالب
      const coursesCount = Object.keys(currentUser.grades).length;
      document.getElementById("userCourses").textContent = `${coursesCount} Courses`;
      document.getElementById("userGpa").textContent = currentUser.gpa;
      document.getElementById("userLocation").textContent = `${currentUser.city}, ${currentUser.country}`;
    }

    renderCoursesAndGrades();
  } catch (error) {
    console.error("Failed to fetch data:", error);
  }
}

// 4. رسم البيانات في الرئيسية والجدول (READ)
function renderCoursesAndGrades() {
  const overviewList = document.getElementById("overviewGradesList");
  const tableBody = document.getElementById("coursesTableBody");
  overviewList.innerHTML = "";
  tableBody.innerHTML = "";

  if (isProfessor) {
    currentUser.courses.forEach((course, index) => {
      overviewList.innerHTML += `
        <div class="grade-item">
          <div class="grade-info"><h4>${course}</h4><span>Teaching Course</span></div>
          <span class="grade-score">Active</span>
        </div>`;

      tableBody.innerHTML += `
        <tr>
          <td>${course}</td>
          <td>Assigned</td>
          <td>
            <button class="action-btn edit-btn" onclick="startEdit('${index}')">Edit</button>
            <button class="action-btn delete-btn" onclick="deleteItem('${index}')">Delete</button>
          </td>
        </tr>`;
    });
  } else {
    for (const [course, grade] of Object.entries(currentUser.grades)) {
      overviewList.innerHTML += `
        <div class="grade-item">
          <div class="grade-info"><h4>${course}</h4><span>Core Subject</span></div>
          <span class="grade-score">${grade}%</span>
        </div>`;

      tableBody.innerHTML += `
        <tr>
          <td>${course}</td>
          <td>${grade}%</td>
          <td>
            <button class="action-btn edit-btn" onclick="startEdit('${course}')">Edit</button>
            <button class="action-btn delete-btn" onclick="deleteItem('${course}')">Delete</button>
          </td>
        </tr>`;
    }
  }
}

// 5. إضافة وتعديل البيانات وحفظها في السيرفر (CREATE & UPDATE)
document.getElementById("courseForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const nameInput = document.getElementById("courseNameInput").value.trim();
  const gradeInput = Number(document.getElementById("courseGradeInput").value);

  if (isProfessor) {
    if (editingKey !== null) currentUser.courses[editingKey] = nameInput;
    else currentUser.courses.push(nameInput);
  } else {
    if (editingKey !== null && editingKey !== nameInput) delete currentUser.grades[editingKey];
    currentUser.grades[nameInput] = gradeInput;
  }

  await saveChangesToServer();
  resetForm();
});

function startEdit(key) {
  editingKey = key;
  document.getElementById("formTitle").textContent = "Edit Course";
  document.getElementById("submitCourseBtn").textContent = "Update Course";

  if (isProfessor) {
    document.getElementById("courseNameInput").value = currentUser.courses[key];
  } else {
    document.getElementById("courseNameInput").value = key;
    document.getElementById("courseGradeInput").value = currentUser.grades[key];
  }
}

// 6. حذف مادة مع رسالة تأكيد (DELETE)
async function deleteItem(key) {
  if (!confirm("Are you sure you want to delete this course?")) return;

  if (isProfessor) currentUser.courses.splice(key, 1);
  else delete currentUser.grades[key];

  await saveChangesToServer();
}

// دالة مساعدة لإرسال التحديثات إلى db.json
async function saveChangesToServer() {
  const endpoint = isProfessor ? `professors/${currentUser.id}` : `students/${currentUser.id}`;
  await fetch(`${API_URL}/${endpoint}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(currentUser)
  });
  loadDashboardData();
}

function resetForm() {
  editingKey = null;
  document.getElementById("courseForm").reset();
  document.getElementById("formTitle").textContent = "Add New Course";
  document.getElementById("submitCourseBtn").textContent = "Save Course";
}

loadDashboardData();

// 7. تفعيل أزرار الشريط العلوي (Top Navbar)
// أ. زر الخطوط الثلاثة لإخفاء وإظهار القائمة الجانبية
document.getElementById("menuToggle").addEventListener("click", () => {
  document.querySelector(".sidebar").classList.toggle("collapsed");
});

// ب. الضغط على الاسم أو الصورة يفتح صفحة الملف الشخصي (My Profile)
document.querySelector(".user-profile").addEventListener("click", () => {
  showSection("profile");
});

// ج. الضغط على أيقونة الجرس يعرض إشعاراً سريعاً للمستخدم
document.querySelector(".topbar-right i.fa-bell").addEventListener("click", () => {
  alert(`Welcome ${currentUser.name}! You have no new notifications.`);
});
