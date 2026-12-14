// Supabase клієнт береться з admin-supabase.js — тут дубль не потрібен
const db = supabaseClient;

const BUCKET = "photos";
const TABLE = "photoshoots";
const CATEGORIES_TABLE = "categories";

// Елементи
const loginView = document.getElementById("login-view");
const adminView = document.getElementById("admin-view");
const loginForm = document.getElementById("login-form");
const loginStatus = document.getElementById("login-status");
const logoutBtn = document.getElementById("logout-btn");
const photoshootForm = document.getElementById("photoshoot-form");
const titleInput = document.getElementById("title");
const categoryInput = document.getElementById("category");
const coverInput = document.getElementById("cover-file");
const galleryInput = document.getElementById("gallery-files");
const coverPreview = document.getElementById("cover-preview");
const galleryPreview = document.getElementById("gallery-preview");
const galleryCount = document.getElementById("gallery-count");
const publicationCover = document.getElementById("publication-cover");
const publicationCategory = document.getElementById("publication-category");
const publicationTitle = document.getElementById("publication-title");
const publicationCount = document.getElementById("publication-count");
const publicationGallery = document.getElementById("publication-gallery");
const uploadBtn = document.getElementById("upload-btn");
const uploadStatus = document.getElementById("upload-status");
const list = document.getElementById("list");
const refreshBtn = document.getElementById("refresh-btn");

let coverFile = null;
let galleryFiles = [];
let coverPreviewUrl = null;
let galleryPreviewUrls = [];
let categories = [];

function showStatus(el, message, type = "") {
  el.textContent = message;
  el.className = "status " + type;
}

// Назва категорії — з таблиці categories, щоб редагування в Галереї підтягувалось сюди
function categoryLabel(category) {
  const found = categories.find(function(c) { return c.slug === category; });
  if (found) return found.title;
  if (category === "lovestory") return "Love Story";
  if (category === "individual") return "Індивідуальна зйомка";
  return category || "";
}

// --- КАТЕГОРІЇ: завантажити з бази і заповнити селект ---
async function loadCategories() {
  if (!categoryInput) return;
  const prevValue = categoryInput.value;
  try {
    const res = await db
      .from(CATEGORIES_TABLE)
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (res.error) throw res.error;
    categories = res.data || [];
  } catch (err) {
    console.error("Категорії не завантажились:", err);
    categories = [];
  }

  // Якщо таблиця ще порожня — fallback, щоб форма не зламалась
  if (!categories.length) {
    categories = [
      { slug: "lovestory", title: "Love Story" },
      { slug: "individual", title: "Індивідуальна зйомка" }
    ];
  }

  categoryInput.innerHTML = "";
  categories.forEach(function(cat) {
    const opt = document.createElement("option");
    opt.value = cat.slug;
    opt.textContent = cat.title;
    categoryInput.appendChild(opt);
  });

  if (prevValue && categories.some(function(c) { return c.slug === prevValue; })) {
    categoryInput.value = prevValue;
  } else {
    categoryInput.value = categories[0].slug;
  }
  renderPreview();
}

function createFileName(file) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  return `${crypto.randomUUID()}.${ext}`;
}
function getStoragePath(url) {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  if (!url.includes(marker)) return null;
  return decodeURIComponent(url.split(marker)[1]);
}
function clearObjectUrls() {
  if (coverPreviewUrl) { URL.revokeObjectURL(coverPreviewUrl); coverPreviewUrl = null; }
  galleryPreviewUrls.forEach((u) => URL.revokeObjectURL(u));
  galleryPreviewUrls = [];
}
function renderPreview() {
  clearObjectUrls();
  coverPreview.innerHTML = "";
  coverPreview.classList.add("hidden");
  galleryPreview.innerHTML = "";
  publicationCover.innerHTML = "";
  publicationGallery.innerHTML = "";
  const title = titleInput.value.trim() || "Назва фотосесії";
  const category = categoryInput.value;
  publicationTitle.textContent = title;
  publicationCategory.textContent = categoryLabel(category);
  if (coverFile) {
    coverPreviewUrl = URL.createObjectURL(coverFile);
    const card = document.createElement("div");
    card.className = "preview-card cover-card";
    const img = document.createElement("img");
    img.src = coverPreviewUrl;
    img.alt = "Обкладинка";
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "remove-photo-btn";
    removeBtn.setAttribute("aria-label", "Прибрати обкладинку");
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", () => { coverFile = null; coverInput.value = ""; renderPreview(); });
    card.append(img, removeBtn);
    coverPreview.appendChild(card);
    coverPreview.classList.remove("hidden");
    const pubImg = document.createElement("img");
    pubImg.src = coverPreviewUrl;
    pubImg.alt = title;
    publicationCover.appendChild(pubImg);
  } else {
    const empty = document.createElement("div");
    empty.className = "empty-preview";
    empty.textContent = "Тут буде обкладинка";
    publicationCover.appendChild(empty);
  }
  if (galleryFiles.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-preview";
    empty.textContent = "Фото галереї з’являться тут";
    publicationGallery.appendChild(empty);
  } else {
    galleryFiles.forEach((file, index) => {
      const url = URL.createObjectURL(file);
      galleryPreviewUrls.push(url);
      const card = document.createElement("div");
      card.className = "preview-card";
      const previewImg = document.createElement("img");
      previewImg.src = url;
      previewImg.alt = "Фото галереї";
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "remove-photo-btn";
      removeBtn.setAttribute("aria-label", "Прибрати фото");
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", () => { galleryFiles.splice(index, 1); galleryInput.value = ""; renderPreview(); });
      card.append(previewImg, removeBtn);
      galleryPreview.appendChild(card);
      const pubImg = document.createElement("img");
      pubImg.src = url;
      pubImg.alt = "Фото галереї";
      publicationGallery.appendChild(pubImg);
    });
  }
  galleryCount.textContent = `Фотографій: ${galleryFiles.length}`;
  publicationCount.textContent = `${galleryFiles.length} фотографій у галереї`;
}
coverInput.addEventListener("change", () => { coverFile = coverInput.files?.[0] || null; renderPreview(); });
galleryInput.addEventListener("change", () => {
  const newFiles = Array.from(galleryInput.files || []);
  galleryFiles = galleryFiles.concat(newFiles);
  galleryInput.value = "";
  renderPreview();
});
titleInput.addEventListener("input", renderPreview);
categoryInput.addEventListener("change", renderPreview);
async function uploadFile(file) {
  const path = `${Date.now()}-${createFileName(file)}`;
  const { error } = await db.storage.from(BUCKET).upload(path, file, { cacheControl: "3600", upsert: false });
  if (error) throw error;
  const { data } = db.storage.from(BUCKET).getPublicUrl(path);
  return { path, url: data.publicUrl };
}
photoshootForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  const category = categoryInput.value;
  if (!title) { showStatus(uploadStatus, "Введи назву фотосесії.", "error"); return; }
  if (!category) { showStatus(uploadStatus, "Вибери категорію.", "error"); return; }
  if (!coverFile) { showStatus(uploadStatus, "Спочатку вибери обкладинку.", "error"); return; }
  uploadBtn.disabled = true;
  showStatus(uploadStatus, "Завантажую фотографії…");
  const uploadedPaths = [];
  try {
    const cover = await uploadFile(coverFile);
    uploadedPaths.push(cover.path);
    const galleryUrls = [];
    for (const file of galleryFiles) {
      const uploaded = await uploadFile(file);
      uploadedPaths.push(uploaded.path);
      galleryUrls.push(uploaded.url);
    }
    const { error } = await db.from(TABLE).insert({ title, category, cover_url: cover.url, images: galleryUrls });
    if (error) throw error;
    showStatus(uploadStatus, "Фотосесію успішно опубліковано!", "success");
    photoshootForm.reset();
    coverFile = null; galleryFiles = []; coverInput.value = ""; galleryInput.value = "";
    // Після reset селект порожній — повертаємо першу категорію
    if (categories.length) categoryInput.value = categories[0].slug;
    renderPreview();
    await loadPhotoshoots();
  } catch (err) {
    console.error(err);
    if (uploadedPaths.length) { await db.storage.from(BUCKET).remove(uploadedPaths); }
    showStatus(uploadStatus, "Помилка: " + (err.message || err), "error");
  } finally { uploadBtn.disabled = false; }
});
async function loadPhotoshoots() {
  list.textContent = "Завантаження…";
  const { data, error } = await db.from(TABLE).select("*").order("created_at", { ascending: false });
  if (error) { list.textContent = "Не вдалося завантажити: " + error.message; return; }
  list.innerHTML = "";
  if (!data || data.length === 0) { list.textContent = "Поки що немає опублікованих фотосесій."; return; }
  data.forEach((item) => {
    const row = document.createElement("div"); row.className = "item";
    const left = document.createElement("div"); left.className = "item-left";
    const img = document.createElement("img"); img.className = "item-thumb"; img.src = item.cover_url; img.alt = item.title; img.loading = "lazy";
    const info = document.createElement("div"); info.className = "item-info";
    const name = document.createElement("strong"); name.textContent = item.title;
    const details = document.createElement("small");
    const count = (item.images || []).length;
    details.textContent = `${categoryLabel(item.category)} · ${count} фото`;
    info.append(name, details); left.append(img, info);
    const deleteBtn = document.createElement("button"); deleteBtn.type = "button"; deleteBtn.className = "btn-danger"; deleteBtn.textContent = "Видалити";
    deleteBtn.addEventListener("click", () => deletePhotoshoot(item));
    row.append(left, deleteBtn); list.appendChild(row);
  });
}
async function deletePhotoshoot(item) {
  const confirmed = confirm(`Видалити фотосесію «${item.title}»?`);
  if (!confirmed) return;
  const paths = [getStoragePath(item.cover_url), ...(item.images || []).map(getStoragePath)].filter(Boolean);
  try {
    if (paths.length) { const { error: storageError } = await db.storage.from(BUCKET).remove(paths); if (storageError) throw storageError; }
    const { error } = await db.from(TABLE).delete().eq("id", item.id);
    if (error) throw error;
    await loadPhotoshoots();
  } catch (err) { console.error(err); alert("Не вдалося видалити: " + (err.message || err)); }
}
refreshBtn.addEventListener("click", loadPhotoshoots);
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  showStatus(loginStatus, "Виконується вхід…");
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) { showStatus(loginStatus, error.message, "error"); }
});
logoutBtn.addEventListener("click", async () => { await db.auth.signOut(); });
async function checkAuth() {
  const { data } = await db.auth.getSession();
  if (data.session) { loginView.classList.add("hidden"); adminView.classList.remove("hidden"); await loadCategories(); await loadPhotoshoots(); }
  else { adminView.classList.add("hidden"); loginView.classList.remove("hidden"); }
}
db.auth.onAuthStateChange(() => { checkAuth(); });
renderPreview();
checkAuth();