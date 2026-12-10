const TABLE = "photoshoots";
const BUCKET = "photos";
const MAX_SIZE = 10 * 1024 * 1024;
const form = document.getElementById("photoshoot-form");
const titleInput = document.getElementById("title");
const categoryInput = document.getElementById("category");
const statusInput = document.getElementById("status");
const coverInput = document.getElementById("cover-file");
const galleryInput = document.getElementById("gallery-files");
const coverPreview = document.getElementById("cover-preview");
const galleryPreview = document.getElementById("gallery-preview");
const galleryCount = document.getElementById("gallery-count");
const coverExisting = document.getElementById("cover-existing");
const uploadBtn = document.getElementById("upload-btn");
const uploadStatus = document.getElementById("upload-status");
const formTitle = document.getElementById("form-title");
const pageSubtitle = document.getElementById("page-subtitle");
const editId = new URLSearchParams(window.location.search).get("id");
let coverFile = null;
let newGalleryFiles = [];
let existingCoverUrl = null;
let existingGalleryUrls = [];
let removedGalleryUrls = [];
function showStatus(msg, type = "") { uploadStatus.textContent = msg; uploadStatus.className = "status " + type; }
function isValidFile(file) {
  if (!file.type.startsWith("image/")) { showStatus(`Файл ${file.name} — не зображення.`, "error"); return false; }
  if (file.size > MAX_SIZE) { showStatus(`Файл ${file.name} більше 10 МБ.`, "error"); return false; }
  return true;
}
function createFileName(file) { const ext = (file.name.split(".").pop() || "jpg").toLowerCase(); return `${crypto.randomUUID()}.${ext}`; }
async function uploadFile(file) {
  const path = `${Date.now()}-${createFileName(file)}`;
  const { error } = await supabaseClient.storage.from(BUCKET).upload(path, file, { cacheControl: "3600", upsert: false });
  if (error) throw error;
  const { data } = supabaseClient.storage.from(BUCKET).getPublicUrl(path);
  return { path, url: data.publicUrl };
}
function renderPreview() {
  coverPreview.innerHTML = ""; coverPreview.classList.add("hidden"); galleryPreview.innerHTML = "";
  const coverUrl = coverFile ? URL.createObjectURL(coverFile) : existingCoverUrl;
  if (coverUrl) { const img = document.createElement("img"); img.src = coverUrl; img.alt = "Обкладинка"; coverPreview.appendChild(img); coverPreview.classList.remove("hidden"); }
  existingGalleryUrls.forEach((url) => {
    const card = document.createElement("div"); card.className = "preview-card";
    const img = document.createElement("img"); img.src = url;
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "remove-photo-btn"; btn.textContent = "×";
    btn.addEventListener("click", () => { removedGalleryUrls.push(url); existingGalleryUrls = existingGalleryUrls.filter((u) => u !== url); renderPreview(); });
    card.append(img, btn); galleryPreview.appendChild(card);
  });
  newGalleryFiles.forEach((file, index) => {
    const url = URL.createObjectURL(file);
    const card = document.createElement("div"); card.className = "preview-card";
    const img = document.createElement("img"); img.src = url;
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "remove-photo-btn"; btn.textContent = "×";
    btn.addEventListener("click", () => { newGalleryFiles.splice(index, 1); renderPreview(); });
    card.append(img, btn); galleryPreview.appendChild(card);
  });
  galleryCount.textContent = `Фотографій: ${existingGalleryUrls.length + newGalleryFiles.length}`;
}
coverInput.addEventListener("change", () => { const file = coverInput.files?.[0]; if (file && !isValidFile(file)) { coverInput.value = ""; return; } coverFile = file || null; renderPreview(); });
galleryInput.addEventListener("change", () => { const files = Array.from(galleryInput.files || []).filter(isValidFile); newGalleryFiles = newGalleryFiles.concat(files); galleryInput.value = ""; renderPreview(); });
async function loadForEdit() {
  const { data, error } = await supabaseClient.from(TABLE).select("*").eq("id", editId).single();
  if (error || !data) { showStatus("Не вдалося завантажити фотосесію для редагування.", "error"); return; }
  titleInput.value = data.title || ""; categoryInput.value = data.category || "lovestory"; statusInput.value = data.status || "published";
  existingCoverUrl = data.cover_url || null; existingGalleryUrls = data.images || [];
  formTitle.textContent = "Редагувати фотосесію"; pageSubtitle.textContent = "Редагування"; uploadBtn.textContent = "Зберегти зміни";
  if (existingCoverUrl) coverExisting.textContent = "Поточна обкладинка показана нижче. Щоб замінити — вибери нову.";
  renderPreview();
}
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  if (!title) { showStatus("Введи назву.", "error"); return; }
  if (!editId && !coverFile) { showStatus("Спочатку вибери обкладинку.", "error"); return; }
  uploadBtn.disabled = true; showStatus("Зберігаю…");
  const uploadedPaths = [];
  try {
    let coverUrl = existingCoverUrl;
    if (coverFile) { const uploaded = await uploadFile(coverFile); uploadedPaths.push(uploaded.path); coverUrl = uploaded.url; }
    const newUrls = [];
    for (const file of newGalleryFiles) { const uploaded = await uploadFile(file); uploadedPaths.push(uploaded.path); newUrls.push(uploaded.url); }
    const finalGallery = [...existingGalleryUrls, ...newUrls];
    const payload = { title, category: categoryInput.value, status: statusInput.value, cover_url: coverUrl, images: finalGallery, updated_at: new Date().toISOString() };
    let error;
    if (editId) { ({ error } = await supabaseClient.from(TABLE).update(payload).eq("id", editId)); }
    else { ({ error } = await supabaseClient.from(TABLE).insert(payload)); }
    if (error) throw error;
    showStatus(editId ? "Зміни збережено!" : "Фотосесію збережено!", "success");
    if (!editId) { form.reset(); coverFile = null; newGalleryFiles = []; existingCoverUrl = null; existingGalleryUrls = []; renderPreview(); }
    else { newGalleryFiles = []; removedGalleryUrls = []; renderPreview(); }
  } catch (err) {
    console.error(err);
    if (uploadedPaths.length) await supabaseClient.storage.from(BUCKET).remove(uploadedPaths);
    showStatus("Помилка: " + (err.message || err), "error");
  } finally { uploadBtn.disabled = false; }
});
(async () => { const session = await requireAdmin(); if (!session) return; if (editId) await loadForEdit(); else renderPreview(); })();