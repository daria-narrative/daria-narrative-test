const TABLE = "photoshoots";
const BUCKET = "photos";
const list = document.getElementById("list");
const refreshBtn = document.getElementById("refresh-btn");

let items = [];
let hasUnsavedOrder = false;
let currentFilter = "all";

if (refreshBtn) refreshBtn.style.display = "none";
const topNavEl = document.getElementById("admin-nav");
if (topNavEl) topNavEl.style.display = "none";

// Прибираємо тільки старий док, НИЖНЮ ПАНЕЛЬ З HTML НЕ ЧІПАЄМО
const oldAdd = document.getElementById("add-shoot-wrap");
if (oldAdd) oldAdd.remove();
const oldDock = document.getElementById("bottom-dock");
if (oldDock) oldDock.remove();

// --- ВЕРХ: Ваші зйомки ---
let galleryTop = document.getElementById("gallery-top");
if (galleryTop) galleryTop.remove();

galleryTop = document.createElement("div");
galleryTop.id = "gallery-top";
galleryTop.className = "gallery-top";

const leftCol = document.createElement("div");
leftCol.className = "gallery-top-left";

const galleryTitle = document.createElement("div");
galleryTitle.className = "gallery-top-title";
galleryTitle.textContent = "Ваші зйомки";

const gallerySub = document.createElement("div");
gallerySub.className = "gallery-top-sub";
gallerySub.textContent = "Зберігайте та керуйте своїми фотосесіями.";

leftCol.appendChild(galleryTitle);
leftCol.appendChild(gallerySub);

// ЗМІНЕНО: було "+  Додати" → стало "+  Додати зйомку", стилі тепер в CSS
const addBtn = document.createElement("a");
addBtn.href = "admin-upload.html";
addBtn.className = "gallery-add-btn";
addBtn.textContent = "+  Додати зйомку";

galleryTop.appendChild(leftCol);
galleryTop.appendChild(addBtn);
if (list && list.parentNode) list.parentNode.insertBefore(galleryTop, list);

// --- Фільтр ---
let filterBar = document.getElementById("filter-bar");
if (!filterBar) {
  filterBar = document.createElement("div");
  filterBar.id = "filter-bar";
  filterBar.style.display = "flex";
  filterBar.style.flexDirection = "column";
  filterBar.style.gap = "8px";
  filterBar.style.margin = "0 0 20px";

  const filterLabel = document.createElement("label");
  filterLabel.textContent = "Оберіть категорію зйомки";
  filterLabel.htmlFor = "category-filter";
  filterLabel.style.fontFamily = "'Georgia', 'Times New Roman', serif";
  filterLabel.style.fontSize = "14px";
  filterLabel.style.fontWeight = "700";
  filterLabel.style.color = "#2b2b2b";

  const filterSelect = document.createElement("select");
  filterSelect.id = "category-filter";
  filterSelect.style.padding = "12px";
  filterSelect.style.borderRadius = "10px";
  filterSelect.style.border = "1px solid #eee";
  filterSelect.style.fontSize = "14px";
  filterSelect.style.fontFamily = "'Georgia', 'Times New Roman', serif";
  filterSelect.style.background = "#fff";
  filterSelect.style.width = "100%";
  filterSelect.style.boxSizing = "border-box";

  const optAll = document.createElement("option");
  optAll.value = "all";
  optAll.textContent = "Всі серії";

  const optLove = document.createElement("option");
  optLove.value = "lovestory";
  optLove.textContent = "Love Story";

  const optInd = document.createElement("option");
  optInd.value = "individual";
  optInd.textContent = "Індивідуальні";

  filterSelect.appendChild(optAll);
  filterSelect.appendChild(optLove);
  filterSelect.appendChild(optInd);
  filterSelect.value = currentFilter;
  filterSelect.addEventListener("change", function() { setFilter(filterSelect.value); });

  filterBar.appendChild(filterLabel);
  filterBar.appendChild(filterSelect);
}
if (list && list.parentNode && filterBar) {
  list.parentNode.insertBefore(filterBar, galleryTop.nextSibling);
}

function setFilter(filter) {
  if (hasUnsavedOrder) {
    const ok = confirm("У тебе є незбережені зміни порядку. Перейти до іншого фільтру і втратити їх?");
    if (!ok) {
      const sel = document.getElementById("category-filter");
      if (sel) sel.value = currentFilter;
      return;
    }
    hasUnsavedOrder = false;
    showSaveBar("hide");
  }
  currentFilter = filter;
  const sel = document.getElementById("category-filter");
  if (sel) sel.value = currentFilter;
  loadPhotoshoots();
}

// Плашка порядку
let saveBar = document.getElementById("save-order-bar");
if (!saveBar) {
  saveBar = document.createElement("div");
  saveBar.id = "save-order-bar";
  saveBar.style.display = "none";
  saveBar.style.margin = "12px 0";
  saveBar.style.padding = "12px";
  saveBar.style.borderRadius = "10px";
  saveBar.style.alignItems = "center";
  saveBar.style.justifyContent = "space-between";
  saveBar.style.gap = "12px";
  saveBar.style.flexWrap = "wrap";

  const saveText = document.createElement("span");
  saveText.id = "save-order-text";
  saveText.textContent = "Є незбережені зміни порядку. На сайті порядок ще не змінився.";

  const saveBtns = document.createElement("div");
  saveBtns.id = "save-order-buttons";
  saveBtns.style.display = "flex";
  saveBtns.style.gap = "8px";

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.textContent = "Зберегти порядок";
  saveBtn.className = "btn-outline";
  saveBtn.style.fontWeight = "700";
  saveBtn.addEventListener("click", saveOrder);

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.textContent = "Скасувати";
  cancelBtn.className = "btn-outline";
  cancelBtn.addEventListener("click", cancelOrder);

  saveBtns.appendChild(saveBtn);
  saveBtns.appendChild(cancelBtn);
  saveBar.appendChild(saveText);
  saveBar.appendChild(saveBtns);

  if (list && list.parentNode) {
    list.parentNode.insertBefore(saveBar, list);
  }
}

function showSaveBar(mode) {
  if (!saveBar) return;
  const textEl = document.getElementById("save-order-text");
  const btnsEl = document.getElementById("save-order-buttons");

  if (mode === "unsaved") {
    saveBar.style.display = "flex";
    saveBar.style.background = "#fffbe8";
    saveBar.style.border = "1px solid #c9c9a8";
    if (textEl) textEl.textContent = "Є незбережені зміни порядку. На сайті порядок ще не змінився.";
    if (btnsEl) btnsEl.style.display = "flex";
  } else if (mode === "success") {
    saveBar.style.display = "flex";
    saveBar.style.background = "#e6f4ea";
    saveBar.style.border = "1px solid #a8d5a2";
    if (textEl) textEl.textContent = "Порядок успішно збережено. На сайті тепер такий самий порядок.";
    if (btnsEl) btnsEl.style.display = "none";
  } else if (mode === "error") {
    saveBar.style.display = "flex";
    saveBar.style.background = "#fde8e8";
    saveBar.style.border = "1px solid #f0a0a0";
    if (textEl) textEl.textContent = "Не вдалося зберегти порядок. Спробуй ще раз.";
    if (btnsEl) btnsEl.style.display = "flex";
  } else {
    saveBar.style.display = "none";
  }
}

function categoryLabel(category) {
  return category === "lovestory" ? "Love Story" : "Індивідуальна зйомка";
}

function getStoragePath(url) {
  if (!url) return null;
  const marker = "/storage/v1/object/public/" + BUCKET + "/";
  if (url.indexOf(marker) === -1) return null;
  return decodeURIComponent(url.split(marker)[1]);
}

async function loadPhotoshoots() {
  if (hasUnsavedOrder) {
    const ok = confirm("У тебе є незбережені зміни порядку. Завантажити заново і втратити їх?");
    if (!ok) return;
  }
  if (!list) return;
  if (typeof supabaseClient === "undefined" || !supabaseClient) {
    list.textContent = "Не вдалося завантажити: немає підключення до бази (supabaseClient). Перевір порядок скриптів в HTML.";
    return;
  }
  list.textContent = "Завантаження…";
  try {
    const res = await supabaseClient
      .from(TABLE)
      .select("*")
      .order("category", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (res.error) {
      list.textContent = "Не вдалося завантажити: " + res.error.message;
      return;
    }
    items = res.data || [];
    hasUnsavedOrder = false;
    showSaveBar("hide");
    renderList();
  } catch (err) {
    list.textContent = "Не вдалося завантажити: " + (err.message || err);
  }
}
window.loadPhotoshoots = loadPhotoshoots;

// --- Налаштувати вигляд = показати / сховати стрілки порядку ---
function toggleCustomizeView(btn) {
  if (!list) return;
  const show = list.classList.toggle("show-order");
  const allBtns = document.querySelectorAll(".customize-btn");
  for (let i = 0; i < allBtns.length; i++) {
    allBtns[i].classList.toggle("is-active", show);
  }
  if (btn) btn.classList.toggle("is-active", show);
}

function renderCategory(title, categoryItems) {
  if (!categoryItems.length) return;

  const headRow = document.createElement("div");
  headRow.className = "category-head";
  headRow.style.display = "flex";
  headRow.style.alignItems = "center";
  headRow.style.justifyContent = "space-between";
  headRow.style.gap = "12px";
  headRow.style.margin = "24px 0 8px";
  headRow.style.paddingBottom = "10px";
  headRow.style.borderBottom = "1px solid #eee";

  const heading = document.createElement("h3");
  heading.textContent = title + " (" + categoryItems.length + ")";
  heading.style.margin = "0";
  heading.style.fontFamily = "'Georgia', 'Times New Roman', serif";
  heading.style.fontSize = "18px";
  heading.style.border = "none";
  heading.style.padding = "0";

  const customizeBtn = document.createElement("button");
  customizeBtn.type = "button";
  customizeBtn.className = "customize-btn";
  if (list && list.classList.contains("show-order")) customizeBtn.classList.add("is-active");
  customizeBtn.setAttribute("aria-label", "Налаштувати вигляд");
  customizeBtn.addEventListener("click", function() { toggleCustomizeView(customizeBtn); });

  const customizeIcon = document.createElement("span");
  customizeIcon.className = "customize-icon";
  customizeIcon.setAttribute("aria-hidden", "true");

  const row1 = document.createElement("span");
  row1.className = "slider-row s1";
  const row2 = document.createElement("span");
  row2.className = "slider-row s2";
  const row3 = document.createElement("span");
  row3.className = "slider-row s3";
  customizeIcon.appendChild(row1);
  customizeIcon.appendChild(row2);
  customizeIcon.appendChild(row3);

  const customizeText = document.createElement("span");
  customizeText.textContent = "Налаштувати вигляд";

  customizeBtn.appendChild(customizeIcon);
  customizeBtn.appendChild(customizeText);

  headRow.appendChild(heading);
  headRow.appendChild(customizeBtn);
  list.appendChild(headRow);

  categoryItems.forEach(function(item, index) {
    const globalIndex = items.indexOf(item);

    // --- ЗМІНЕНО: картка як на скріні ---
    const row = document.createElement("div");
    row.className = "item shoot-card";

    const img = document.createElement("img");
    img.className = "item-thumb";
    img.src = item.cover_url;
    img.alt = item.title;
    img.loading = "lazy";

    const body = document.createElement("div");
    body.className = "item-body";

    // Верх картки: назва + ...
    const topRow = document.createElement("div");
    topRow.className = "shoot-top";

    const name = document.createElement("strong");
    name.className = "shoot-title";
    name.textContent = (index + 1) + ". " + item.title;

    const dotsWrap = document.createElement("div");
    dotsWrap.className = "dots-wrap";

    const dotsBtn = document.createElement("button");
    dotsBtn.type = "button";
    dotsBtn.className = "dots-btn";
    dotsBtn.textContent = "•••";
    dotsBtn.setAttribute("aria-label", "Ще дії");

    const dotsMenu = document.createElement("div");
    dotsMenu.className = "dots-menu";
    dotsMenu.style.display = "none";

    const dotsEdit = document.createElement("a");
    dotsEdit.href = "admin-upload.html?id=" + item.id;
    dotsEdit.textContent = "Редагувати";

    const dotsPreview = document.createElement("a");
    dotsPreview.href = "series.html?id=" + item.id;
    dotsPreview.target = "_blank";
    dotsPreview.rel = "noopener";
    dotsPreview.textContent = "Перегляд";

    const dotsDelete = document.createElement("button");
    dotsDelete.type = "button";
    dotsDelete.textContent = "Видалити";
    dotsDelete.addEventListener("click", function() { deletePhotoshoot(item); });

    dotsMenu.appendChild(dotsEdit);
    dotsMenu.appendChild(dotsPreview);
    dotsMenu.appendChild(dotsDelete);

    dotsBtn.addEventListener("click", function(e) {
      e.stopPropagation();
      const open = dotsMenu.style.display === "block";
      document.querySelectorAll(".dots-menu").forEach(function(m) { m.style.display = "none"; });
      dotsMenu.style.display = open ? "none" : "block";
    });
    document.addEventListener("click", function() { dotsMenu.style.display = "none"; });

    dotsWrap.appendChild(dotsBtn);
    dotsWrap.appendChild(dotsMenu);
    topRow.appendChild(name);
    topRow.appendChild(dotsWrap);

    // Мета: кількість фото + пігулка статусу
    const meta = document.createElement("div");
    meta.className = "shoot-meta";

    const count = document.createElement("span");
    count.className = "shoot-count";
    count.textContent = "▣  " + (item.images || []).length + " фото";

    const dotSep = document.createElement("span");
    dotSep.className = "shoot-sep";
    dotSep.textContent = "•";

    const status = document.createElement("span");
    status.className = "shoot-status" + (item.status === "draft" ? " is-draft" : "");
    status.textContent = item.status === "draft" ? "Чернетка" : "Опубліковано";

    meta.appendChild(count);
    meta.appendChild(dotSep);
    meta.appendChild(status);

    // Кнопки — логіка та сама, тільки класи під новий CSS
    const actions = document.createElement("div");
    actions.className = "item-actions";

    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn-outline move-btn";
    upBtn.textContent = "↑";
    upBtn.disabled = index === 0;
    upBtn.addEventListener("click", function() { movePhotoshoot(globalIndex, -1, item.category); });

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn-outline move-btn";
    downBtn.textContent = "↓";
    downBtn.disabled = index === categoryItems.length - 1;
    downBtn.addEventListener("click", function() { movePhotoshoot(globalIndex, 1, item.category); });

    const editLink = document.createElement("a");
    editLink.href = "admin-upload.html?id=" + item.id;
    editLink.className = "btn-outline btn-edit";
    editLink.textContent = "✎  Редагувати";

    const previewLink = document.createElement("a");
    previewLink.href = "series.html?id=" + item.id;
    previewLink.target = "_blank";
    previewLink.rel = "noopener";
    previewLink.className = "btn-outline btn-preview";
    previewLink.textContent = "◉  Перегляд";

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-delete";
    deleteBtn.textContent = "🗑  Видалити";
    deleteBtn.addEventListener("click", function() { deletePhotoshoot(item); });

    actions.appendChild(upBtn);
    actions.appendChild(downBtn);
    actions.appendChild(editLink);
    actions.appendChild(previewLink);
    actions.appendChild(deleteBtn);

    body.appendChild(topRow);
    body.appendChild(meta);
    body.appendChild(actions);

    row.appendChild(img);
    row.appendChild(body);
    list.appendChild(row);
  });
}

function renderList() {
  if (!list) return;
  const wasShowOrder = list.classList.contains("show-order");
  list.innerHTML = "";
  if (wasShowOrder) list.classList.add("show-order");
  if (!items || items.length === 0) {
    list.textContent = "Поки що немає фотосесій.";
    return;
  }

  const lovestoryItems = items.filter(function(i) { return i.category === "lovestory"; });
  const individualItems = items.filter(function(i) { return i.category !== "lovestory"; });

  if (currentFilter === "all") {
    renderCategory("Love Story", lovestoryItems);
    renderCategory("Індивідуальні", individualItems);
  } else if (currentFilter === "lovestory") {
    if (!lovestoryItems.length) list.textContent = "Поки що немає Love Story.";
    else renderCategory("Love Story", lovestoryItems);
  } else if (currentFilter === "individual") {
    if (!individualItems.length) list.textContent = "Поки що немає Індивідуальних.";
    else renderCategory("Індивідуальні", individualItems);
  }
}

function movePhotoshoot(globalIndex, step, category) {
  const sameCategory = items.filter(function(i) { return (i.category || "lovestory") === (category || "lovestory"); });
  const posInCategory = sameCategory.indexOf(items[globalIndex]);
  const targetPos = posInCategory + step;
  if (targetPos < 0 || targetPos >= sameCategory.length) return;

  const current = sameCategory[posInCategory];
  const neighbour = sameCategory[targetPos];
  const currentGlobal = items.indexOf(current);
  const neighbourGlobal = items.indexOf(neighbour);

  const tmp = items[currentGlobal];
  items[currentGlobal] = items[neighbourGlobal];
  items[neighbourGlobal] = tmp;

  hasUnsavedOrder = true;
  showSaveBar("unsaved");
  renderList();
}

async function saveOrder() {
  if (!hasUnsavedOrder) return;

  const saveBtn = saveBar ? saveBar.querySelector("button") : null;
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = "Зберігаю...";
  }

  try {
    const byCategory = {};
    items.forEach(function(item) {
      const cat = item.category || "lovestory";
      if (!byCategory[cat]) byCategory[cat] = [];
      byCategory[cat].push(item);
    });

    const cats = Object.keys(byCategory);
    for (let c = 0; c < cats.length; c++) {
      const arr = byCategory[cats[c]];
      for (let i = 0; i < arr.length; i++) {
        const res = await supabaseClient.from(TABLE).update({ sort_order: i + 1 }).eq("id", arr[i].id);
        if (res.error) throw res.error;
      }
    }

    hasUnsavedOrder = false;
    showSaveBar("success");
    renderList();
    setTimeout(function() {
      if (!hasUnsavedOrder) showSaveBar("hide");
    }, 5000);

  } catch (err) {
    showSaveBar("error");
    alert("Не вдалося зберегти порядок: " + (err.message || err));
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = "Зберегти порядок";
    }
  }
}

async function cancelOrder() {
  hasUnsavedOrder = false;
  showSaveBar("hide");
  await loadPhotoshoots();
}

async function deletePhotoshoot(item) {
  const confirmed = confirm("Видалити фотосесію «" + item.title + "»?");
  if (!confirmed) return;
  const paths = [getStoragePath(item.cover_url)].concat((item.images || []).map(getStoragePath)).filter(Boolean);
  try {
    if (paths.length) {
      const res = await supabaseClient.storage.from(BUCKET).remove(paths);
      if (res.error) throw res.error;
    }
    const del = await supabaseClient.from(TABLE).delete().eq("id", item.id);
    if (del.error) throw del.error;
    await loadPhotoshoots();
  } catch (err) {
    alert("Не вдалося видалити: " + (err.message || err));
  }
}

if (refreshBtn) refreshBtn.addEventListener("click", loadPhotoshoots);

// СТАРТ: один раз, з таймаутом, без повторного зависання
(async function() {
  try {
    if (typeof requireAdmin === "function") {
      await Promise.race([
        requireAdmin(),
        new Promise(function(resolve) { setTimeout(function() { resolve("TIMEOUT"); }, 5000); })
      ]);
    }
    await loadPhotoshoots();
  } catch (err) {
    if (list) list.textContent = "Помилка: " + (err.message || err);
  }
})();