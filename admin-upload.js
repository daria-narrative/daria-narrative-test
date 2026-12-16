const TABLE = "photoshoots";
const CATEGORIES_TABLE = "categories";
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

// --- ВИПРАВЛЕНО: категорії беремо з бази, а не тільки 2 хардкоджені ---
let categoriesList = [];
async function loadCategories() {
  if (!categoryInput) return;
  const keep = categoryInput.value || "lovestory";
  try {
    const res = await supabaseClient
      .from(CATEGORIES_TABLE)
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (!res.error && res.data && res.data.length > 0) {
      categoriesList = res.data;
    } else {
      throw new Error("empty");
    }
  } catch (e) {
    // Fallback: якщо таблиця categories порожня або недоступна — старі 2 категорії
    categoriesList = [
      { slug: "lovestory", title: "Love Story" },
      { slug: "individual", title: "Індивідуальна зйомка" }
    ];
  }
  categoryInput.innerHTML = "";
  categoriesList.forEach(function(cat) {
    const opt = document.createElement("option");
    opt.value = cat.slug;
    opt.textContent = cat.title;
    categoryInput.appendChild(opt);
  });
  // Якщо редагуємо стару зйомку, а її категорії нема в списку — додаємо її, щоб не втратити
  if (keep && ![...categoryInput.options].some(function(o) { return o.value === keep; })) {
    const opt = document.createElement("option");
    opt.value = keep;
    opt.textContent = keep;
    categoryInput.appendChild(opt);
  }
  if ([...categoryInput.options].some(function(o) { return o.value === keep; })) {
    categoryInput.value = keep;
  }
}

// --- Порядок фото ---
let hasUnsavedPhotoOrder = false;
let originalPhotoOrder = [];

let orderBar = document.getElementById("photo-order-bar");
if (!orderBar) {
  orderBar = document.createElement("div");
  orderBar.id = "photo-order-bar";
  orderBar.style.display = "none";
  orderBar.style.margin = "12px 0";
  orderBar.style.padding = "12px";
  orderBar.style.borderRadius = "12px";
  orderBar.style.alignItems = "center";
  orderBar.style.justifyContent = "space-between";
  orderBar.style.gap = "12px";
  orderBar.style.flexWrap = "wrap";

  const orderText = document.createElement("span");
  orderText.id = "photo-order-text";
  orderText.textContent = "Є незбережені зміни порядку фото. На сайті порядок ще не змінився.";

  const orderBtns = document.createElement("div");
  orderBtns.id = "photo-order-buttons";
  orderBtns.style.display = "flex";
  orderBtns.style.gap = "8px";

  const saveOrderBtn = document.createElement("button");
  saveOrderBtn.type = "button";
  saveOrderBtn.textContent = "Зберегти порядок фото";
  saveOrderBtn.className = "btn-outline";
  saveOrderBtn.style.fontWeight = "700";
  saveOrderBtn.addEventListener("click", savePhotoOrder);

  const cancelOrderBtn = document.createElement("button");
  cancelOrderBtn.type = "button";
  cancelOrderBtn.textContent = "Скасувати";
  cancelOrderBtn.className = "btn-outline";
  cancelOrderBtn.addEventListener("click", cancelPhotoOrder);

  orderBtns.append(saveOrderBtn, cancelOrderBtn);
  orderBar.append(orderText, orderBtns);
  if (galleryPreview && galleryPreview.parentNode) {
    galleryPreview.parentNode.insertBefore(orderBar, galleryPreview);
  }
}

function showOrderBar(mode) {
  if (!orderBar) return;
  const textEl = document.getElementById("photo-order-text");
  const btnsEl = document.getElementById("photo-order-buttons");
  if (mode === "unsaved") {
    orderBar.style.display = "flex";
    orderBar.style.background = "#fffbe8";
    orderBar.style.border = "1px solid #c9c9a8";
    if (textEl) textEl.textContent = "Є незбережені зміни порядку фото. На сайті порядок ще не змінився.";
    if (btnsEl) btnsEl.style.display = "flex";
  } else if (mode === "success") {
    orderBar.style.display = "flex";
    orderBar.style.background = "#e6f4ea";
    orderBar.style.border = "1px solid #a8d5a2";
    if (textEl) textEl.textContent = "Порядок фото успішно збережено ✅ На сайті фото тепер в такому порядку.";
    if (btnsEl) btnsEl.style.display = "none";
  } else if (mode === "error") {
    orderBar.style.display = "flex";
    orderBar.style.background = "#fde8e8";
    orderBar.style.border = "1px solid #f0a0a0";
    if (textEl) textEl.textContent = "Не вдалося зберегти порядок фото ❌ Спробуй ще раз.";
    if (btnsEl) btnsEl.style.display = "flex";
  } else {
    orderBar.style.display = "none";
  }
}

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

// Скільки колонок зараз на екрані: як на сайті — 2 на телефоні, 3 на компʼютері
function getColumns() {
  return window.innerWidth <= 600 ? 2 : 3;
}

function movePhoto(index, direction) {
  const cols = getColumns();
  let target = index;
  if (direction === "left") target = index - 1;
  if (direction === "right") target = index + 1;
  if (direction === "up") target = index - cols;
  if (direction === "down") target = index + cols;
  if (target < 0 || target >= existingGalleryUrls.length) return;
  const tmp = existingGalleryUrls[index];
  existingGalleryUrls[index] = existingGalleryUrls[target];
  existingGalleryUrls[target] = tmp;
  hasUnsavedPhotoOrder = true;
  showOrderBar("unsaved");
  renderPreview();
}

async function savePhotoOrder() {
  if (!editId) return;
  if (!hasUnsavedPhotoOrder) return;
  if (newGalleryFiles.length > 0) {
    const ok = confirm("У тебе є нові фото, які ще не завантажені кнопкою «Зберегти зміни». Зберегти тільки порядок старих фото?");
    if (!ok) return;
  }
  try {
    const { error } = await supabaseClient.from(TABLE).update({ images: existingGalleryUrls, updated_at: new Date().toISOString() }).eq("id", editId);
    if (error) throw error;
    hasUnsavedPhotoOrder = false;
    originalPhotoOrder = [...existingGalleryUrls];
    showOrderBar("success");
    setTimeout(() => { if (!hasUnsavedPhotoOrder) showOrderBar("hide"); }, 5000);
  } catch (err) {
    showOrderBar("error");
    showStatus("Не вдалося зберегти порядок фото: " + (err.message || err), "error");
  }
}

function cancelPhotoOrder() {
  existingGalleryUrls = [...originalPhotoOrder];
  hasUnsavedPhotoOrder = false;
  showOrderBar("hide");
  renderPreview();
}

function renderPreview() {
  coverPreview.innerHTML = ""; coverPreview.classList.add("hidden"); galleryPreview.innerHTML = "";
  const coverUrl = coverFile ? URL.createObjectURL(coverFile) : existingCoverUrl;
  if (coverUrl) { const img = document.createElement("img"); img.src = coverUrl; img.alt = "Обкладинка"; coverPreview.appendChild(img); coverPreview.classList.remove("hidden"); }
  existingGalleryUrls.forEach((url, index) => {
    const card = document.createElement("div"); card.className = "preview-card";
    const img = document.createElement("img"); img.src = url; img.alt = `Фото ${index + 1}`;
    const num = document.createElement("span");
    num.className = "preview-num";
    num.textContent = `${index + 1}`;

    // 4 кнопки: вліво, вгору, вниз, вправо
    const controls = document.createElement("div");
    controls.className = "preview-controls";

    const leftBtn = document.createElement("button");
    leftBtn.type = "button"; leftBtn.className = "btn-outline"; leftBtn.textContent = "←"; leftBtn.title = "Вліво";
    leftBtn.disabled = index === 0;
    leftBtn.addEventListener("click", () => movePhoto(index, "left"));

    const upBtn = document.createElement("button");
    upBtn.type = "button"; upBtn.className = "btn-outline"; upBtn.textContent = "↑"; upBtn.title = "Вгору — на один ряд";
    upBtn.disabled = index - getColumns() < 0;
    upBtn.addEventListener("click", () => movePhoto(index, "up"));

    const downBtn = document.createElement("button");
    downBtn.type = "button"; downBtn.className = "btn-outline"; downBtn.textContent = "↓"; downBtn.title = "Вниз — на один ряд";
    downBtn.disabled = index + getColumns() >= existingGalleryUrls.length;
    downBtn.addEventListener("click", () => movePhoto(index, "down"));

    const rightBtn = document.createElement("button");
    rightBtn.type = "button"; rightBtn.className = "btn-outline"; rightBtn.textContent = "→"; rightBtn.title = "Вправо";
    rightBtn.disabled = index === existingGalleryUrls.length - 1;
    rightBtn.addEventListener("click", () => movePhoto(index, "right"));

    controls.append(leftBtn, upBtn, downBtn, rightBtn);

    const btn = document.createElement("button"); btn.type = "button"; btn.className = "remove-photo-btn"; btn.textContent = "×";
    btn.addEventListener("click", () => { removedGalleryUrls.push(url); existingGalleryUrls = existingGalleryUrls.filter((u) => u !== url); renderPreview(); });
    card.append(img, num, btn, controls); galleryPreview.appendChild(card);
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
  titleInput.value = data.title || "";
  // Категорія: спочатку перебудовуємо список з бази, щоб значення зйомки не загубилось
  await loadCategories();
  categoryInput.value = data.category || "lovestory";
  statusInput.value = data.status || "published";
  existingCoverUrl = data.cover_url || null; existingGalleryUrls = data.images || [];
  originalPhotoOrder = [...existingGalleryUrls];
  hasUnsavedPhotoOrder = false;
  showOrderBar("hide");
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
    hasUnsavedPhotoOrder = false;
    originalPhotoOrder = [...finalGallery];
    showOrderBar("hide");
    if (!editId) { form.reset(); coverFile = null; newGalleryFiles = []; existingCoverUrl = null; existingGalleryUrls = []; await loadCategories(); renderPreview(); }
    else { newGalleryFiles = []; removedGalleryUrls = []; existingGalleryUrls = finalGallery; renderPreview(); }
  } catch (err) {
    console.error(err);
    if (uploadedPaths.length) await supabaseClient.storage.from(BUCKET).remove(uploadedPaths);
    showStatus("Помилка: " + (err.message || err), "error");
  } finally { uploadBtn.disabled = false; }
});
(async () => { const session = await requireAdmin(); if (!session) return; await loadCategories(); if (editId) await loadForEdit(); else renderPreview(); })();