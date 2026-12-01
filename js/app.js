import { supabase, isConfigured } from "./supabase.js";
import { fetchStudents, getPhotoUrl } from "./students.js";
import { filterAndSortStudents, categoryRingClass, normalizeCategory } from "./filters.js";
import { uploadStudentPhoto } from "./upload.js";

const $ = (id) => document.getElementById(id);
const els = {
  loginPanel: $("loginPanel"), directoryPanel: $("directoryPanel"), loginForm: $("loginForm"),
  loginMessage: $("loginMessage"), logoutButton: $("logoutButton"), search: $("searchInput"),
  gender: $("genderFilter"), batch: $("batchFilter"), category: $("categoryFilter"),
  seat: $("seatFilter"), sort: $("sortFilter"), clear: $("clearFiltersButton"),
  grid: $("studentGrid"), count: $("resultCount"), active: $("activeFilterText"),
  empty: $("emptyState"), status: $("statusMessage"), refresh: $("refreshButton"),
  photoInput: $("photoInput"), toast: $("toast")
};

let allStudents = [];
let selectedStudent = null;
let toastTimer;

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2800);
}

function setSignedIn(signedIn) {
  els.loginPanel.classList.toggle("hidden", signedIn);
  els.directoryPanel.classList.toggle("hidden", !signedIn);
  els.logoutButton.classList.toggle("hidden", !signedIn);
}

function currentFilters() {
  return {
    search: els.search.value,
    gender: els.gender.value,
    batch: els.batch.value,
    category: els.category.value,
    seat: els.seat.value,
    sort: els.sort.value
  };
}

function fillDynamicFilters() {
  const batches = [...new Set(allStudents.map(s => s.batch).filter(Boolean))].sort((a,b) => b-a);
  const seats = [...new Set(allStudents.map(s => s.seat_type).filter(Boolean))].sort();
  const oldBatch = els.batch.value, oldSeat = els.seat.value;
  els.batch.innerHTML = '<option value="">All batches</option>' + batches.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("");
  els.seat.innerHTML = '<option value="">All seat types</option>' + seats.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("");
  els.batch.value = oldBatch; els.seat.value = oldSeat;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
}

function defaultAvatar(gender) {
  // Local SVG illustrations: no third-party avatar service is used.
  return gender === "F" ? "assets/female-avatar.svg" : "assets/male-avatar.svg";
}

async function renderStudents() {
  const visible = filterAndSortStudents(allStudents, currentFilters());
  els.grid.innerHTML = "";
  els.count.textContent = `${visible.length} of ${allStudents.length} students`;
  const f = currentFilters();
  const activeCount = [f.search, f.gender, f.batch, f.category, f.seat].filter(Boolean).length;
  els.active.textContent = activeCount ? `${activeCount} filter${activeCount === 1 ? "" : "s"} applied` : "Showing all students";
  els.empty.classList.toggle("hidden", visible.length !== 0);

  const cards = await Promise.all(visible.map(async (student) => {
    let imageUrl = defaultAvatar(student.gender);
    if (student.profile_image) {
      try { imageUrl = await getPhotoUrl(student.profile_image); }
      catch (error) { console.warn("Could not load photo for", student.student_name, error); }
    }
    return { student, imageUrl };
  }));

  els.grid.innerHTML = cards.map(({student:s, imageUrl}) => {
    const ring = categoryRingClass(normalizeCategory(s.admission_category));
    const photoLabel = s.profile_image ? "Change photo" : "Upload photo";
    return `
      <article class="student-card">
        <div class="avatar-frame ${ring}">
          <div class="avatar-inner">
            <img src="${escapeHtml(imageUrl)}" alt="Profile image for ${escapeHtml(s.student_name)}" loading="lazy">
          </div>
        </div>
        <h3 class="student-name">${escapeHtml(s.student_name)}</h3>
        <p class="student-meta">
          <span>Batch <strong>${escapeHtml(s.batch ?? "—")}</strong></span>
          <span>NEET <strong>${escapeHtml(s.neet_score ?? "—")}</strong></span>
          <span>Seat <strong>${escapeHtml(s.seat_type ?? "—")}</strong></span>
        </p>
        <button class="photo-button" type="button" data-student-id="${escapeHtml(s.id)}">＋ ${photoLabel}</button>
      </article>`;
  }).join("");

  els.grid.querySelectorAll(".photo-button").forEach(button => {
    button.addEventListener("click", () => {
      selectedStudent = allStudents.find(s => String(s.id) === button.dataset.studentId);
      if (selectedStudent) els.photoInput.click();
    });
  });
}

async function loadDirectory() {
  els.status.textContent = "Loading student records…";
  try {
    allStudents = await fetchStudents();
    fillDynamicFilters();
    await renderStudents();
    els.status.textContent = "";
  } catch (error) {
    console.error(error);
    els.status.textContent = `Could not load students: ${error.message}`;
  }
}

async function initialize() {
  if (!isConfigured) {
    els.loginMessage.textContent = "Add your Supabase project URL and anon key in js/config.js, then reload this page.";
    return;
  }
  const { data: { session } } = await supabase.auth.getSession();
  setSignedIn(Boolean(session));
  if (session) await loadDirectory();

  supabase.auth.onAuthStateChange((_event, sessionNow) => {
    setSignedIn(Boolean(sessionNow));
    if (sessionNow) loadDirectory();
    else { allStudents = []; els.grid.innerHTML = ""; }
  });
}

els.loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  els.loginMessage.textContent = "";
  const button = els.loginForm.querySelector("button");
  button.disabled = true;
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: $("emailInput").value.trim(),
      password: $("passwordInput").value
    });
    if (error) throw error;
  } catch (error) {
    els.loginMessage.textContent = error.message;
  } finally { button.disabled = false; }
});

els.logoutButton.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) showToast(error.message);
});

[els.search, els.gender, els.batch, els.category, els.seat, els.sort].forEach(control => {
  control.addEventListener(control === els.search ? "input" : "change", renderStudents);
});

els.clear.addEventListener("click", () => {
  els.search.value = ""; els.gender.value = ""; els.batch.value = "";
  els.category.value = ""; els.seat.value = ""; els.sort.value = "name-asc";
  renderStudents();
});

els.refresh.addEventListener("click", loadDirectory);

els.photoInput.addEventListener("change", async () => {
  const file = els.photoInput.files?.[0];
  if (!file || !selectedStudent) return;
  const button = [...els.grid.querySelectorAll(".photo-button")]
    .find(b => b.dataset.studentId === String(selectedStudent.id));
  if (button) { button.disabled = true; button.textContent = "Uploading…"; }
  try {
    await uploadStudentPhoto(selectedStudent, file);
    selectedStudent.profile_image = `${selectedStudent.batch}/${selectedStudent.id}.${file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg"}`;
    showToast("Photo uploaded successfully.");
    await renderStudents();
  } catch (error) {
    console.error(error);
    showToast(`Upload failed: ${error.message}`);
    if (button) { button.disabled = false; button.textContent = "＋ Upload / Change photo"; }
  } finally {
    els.photoInput.value = "";
    selectedStudent = null;
  }
});

initialize();
