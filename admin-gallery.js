const TABLE = "photoshoots";
const BUCKET = "photos";
const list = document.getElementById("list");
const refreshBtn = document.getElementById("refresh-btn");

let items = [];
let hasUnsavedOrder = false;
let currentFilter = "all";

// --- ЧИСТИЙ БІЛИЙ ФОН + БЕЗ ЛІНІЙ ---
document.documentElement.style.background = "#fff";
document.body.style.background = "#fff";
document.body.style.backgroundColor = "#fff";
document.body.style.border = "none";
const mainEl2 = document.querySelector("main");
if (mainEl2) { mainEl2.style.background = "#fff"; mainEl2.style.backgroundColor = "#fff"; mainEl2.style.border = "none"; mainEl2.style.boxShadow = "none"; }

// Ховаємо верх через CSS, щоб ніхто не перебив
let hideStyle = document.getElementById("gallery-hide-top-style");
if (!hideStyle) {
  hideStyle = document.createElement("style");
  hideStyle.id = "gallery-hide-top-style";
  hideStyle.textContent = "#admin-nav, .admin-nav, nav.admin-nav { display: none !important; } html, body, main, .admin-wrap, .admin-container, .container, .admin-page, .page, .wrapper, #list, #gallery-top, #filter-bar { background: #fff !important; background-color: #fff !important; border: none !important; box-shadow: none !important; } h3, .item, .item-left { border: none !important; border-top: none !important; border-bottom: none !important; box-shadow: none !important; }";
  document.head.appendChild(hideStyle);
}
if (refreshBtn) refreshBtn.style.display = "none";
const topNavEl = document.getElementById("admin-nav");
if (topNavEl) topNavEl.style.display = "none";

function hideAllSeriesBlock() {
  if (refreshBtn) refreshBtn.style.display = "none";
  const heads = document.querySelectorAll("h1, h2, h3");
  for (let i = 0; i < heads.length; i++) {
    if (heads[i].textContent.trim() === "Всі серії") {
      const wrap = heads[i].closest("div");
      if (wrap) wrap.style.display = "none";
      else heads[i].style.display = "none";
    }
  }
}
hideAllSeriesBlock();
setTimeout(hideAllSeriesBlock, 500);
setTimeout(hideAllSeriesBlock, 1500);

// Прибираємо старі док / кнопку
const oldAdd = document.getElementById("add-shoot-wrap");
if (oldAdd) oldAdd.remove();
const oldNav = document.getElementById("bottom-nav");
if (oldNav) oldNav.remove();
const oldDock = document.getElementById("bottom-dock");
if (oldDock) oldDock.remove();

// --- НИЖНЯ ПАНЕЛЬ: створюємо ОДРАЗУ ---
const dock = document.createElement("div");
dock.id = "bottom-dock";
dock.style.position = "fixed";
dock.style.left = "0";
dock.style.right = "0";
dock.style.bottom = "0";
dock.style.zIndex = "999";
dock.style.background = "#fff";
dock.style.border = "none";
dock.style.borderTop = "none";
dock.style.boxShadow = "none";
dock.style.padding = "6px 12px calc(6px + env(safe-area-inset-bottom))";

const bottomNav = document.createElement("div");
bottomNav.id = "bottom-nav";
bottomNav.style.display = "flex";
bottomNav.style.justifyContent = "space-around";
bottomNav.style.alignItems = "flex-start";

// ІКОНКИ - НОРМАЛЬНІ, ГАРНІ, КОЛЬОРОВІ, БЕЗ SVG
const ICONS = {
  home: "🏠",
  gallery: "🖼",
  analytics: "📊",
  settings: "⚙"
};

function makeNavItem(href, iconKey, label, active) {
  const a = document.createElement("a");
  a.href = href;
  a.style.display = "flex";
  a.style.flexDirection = "column";
  a.style.alignItems = "center";
  a.style.gap = "3px";
  a.style.textDecoration = "none";
  a.style.flex = "1";
  a.style.color = active ? "#8f9a5a" : "#5a5a5a";
  a.style.fontFamily = "'Georgia', 'Times New Roman', serif";
  a.style.fontSize = "12px";
  a.style.fontWeight = active ? "700" : "400";
  a.style.padding = "4px 0 0";
  a.style.lineHeight = "1.2";

  // Кружечок за іконкою - як в нормальних додатках
  const iconWrap = document.createElement("span");
  iconWrap.style.width = "44px";
  iconWrap.style.height = "44px";
  iconWrap.style.borderRadius = "50%";
  iconWrap.style.display = "flex";
  iconWrap.style.alignItems = "center";
  iconWrap.style.justifyContent = "center";
  iconWrap.style.background = active ? "rgba(143, 154, 90, 0.18)" : "#f4f2ec";
  iconWrap.style.border = "none";

  const iconEl = document.createElement("span");
  iconEl.textContent = ICONS[iconKey];
  iconEl.style.fontSize = "26px";
  iconEl.style.lineHeight = "1";
  iconEl.style.display = "block";
  iconEl.style.opacity = "1";

  iconWrap.appendChild(iconEl);

  const labelEl = document.createElement("span");
  labelEl.textContent = label;

  const underline = document.createElement("span");
  underline.style.display = "block";
  underline.style.width = "32px";
  underline.style.height = "3px";
  underline.style.borderRadius = "99px";
  underline.style.marginTop = "2px";
  underline.style.background = active ? "#8f9a5a" : "transparent";

  a.appendChild(iconWrap);
  a.appendChild(labelEl);
  a.appendChild(underline);
  return a;
}

bottomNav.appendChild(makeNavItem("admin.html", "home", "Панель", false));
bottomNav.appendChild(makeNavItem("admin-gallery.html", "gallery", "Галерея", true));
bottomNav.appendChild(makeNavItem("admin-analytics.html", "analytics", "Аналітика", false));
bottomNav.appendChild(makeNavItem("admin-settings.html", "settings", "Налаштування", false));

dock.appendChild(bottomNav);
document.body.appendChild(dock);
document.body.style.paddingBottom = "76px";

// --- ВЕРХ: Ваші зйомки — БЕЗ РАМКИ, чисто білий ---
let galleryTop = document.getElementById("gallery-top");
if (galleryTop) galleryTop.remove();

galleryTop = document.createElement("div");
galleryTop.id = "gallery-top";
galleryTop.style.display = "flex";
galleryTop.style.justifyContent = "space-between";
galleryTop.style.alignItems = "center";
galleryTop.style.gap = "14px";
galleryTop.style.background = "#fff";
galleryTop.style.border = "none";
galleryTop.style.borderRadius = "0";
galleryTop.style.padding = "16px 0";
galleryTop.style.margin = "4px 0 16px";
galleryTop.style.boxShadow = "none";

const leftCol = document.createElement("div");
leftCol.style.flex = "1";
leftCol.style.minWidth = "0";

const galleryTitle = document.createElement("div");
galleryTitle.textContent = "Ваші зйомки";
galleryTitle.style.fontFamily = "'Georgia', 'Times New Roman', serif";
galleryTitle.style.fontSize = "20px";
galleryTitle.style.fontWeight = "700";
galleryTitle.style.lineHeight = "1.2";
galleryTitle.style.letterSpacing = "-0.2px";
galleryTitle.style.color = "#222";

const gallerySub = document.createElement("div");
gallerySub.textContent = "Зберігайте та керуйте своїми фотосесіями.";
gallerySub.style.fontFamily = "'Georgia', 'Times New Roman', serif";
gallerySub.style.fontSize = "13px";
gallerySub.style.lineHeight = "1.45";
gallerySub.style.color = "#6f6a5e";
gallerySub.style.marginTop = "5px";

leftCol.appendChild(galleryTitle);
leftCol.appendChild(gallerySub);

const addBtn = document.createElement("a");
addBtn.href = "admin-upload.html";
addBtn.textContent = "+  Додати";
addBtn.style.flexShrink = "0";
addBtn.style.textDecoration = "none";
addBtn.style.background = "#8f9a5a";
addBtn.style.color = "#fff";
addBtn.style.fontFamily = "'Georgia', 'Times New Roman', serif";
addBtn.style.fontSize = "14px";
addBtn.style.fontWeight = "700";
addBtn.style.padding = "10px 16px";
addBtn.style.borderRadius = "999px";
addBtn.style.whiteSpace = "nowrap";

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
  filterBar.style.background = "#fff";
  filterBar.style.border = "none";
  filterBar.style.boxShadow = "none";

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

function renderCategory(title, categoryItems) {
  if (!categoryItems.length) return;

  const heading = document.createElement("h3");
  heading.textContent = title + " (" + categoryItems.length + ")";
  heading.style.margin = "24px 0 8px";
  heading.style.fontFamily = "'Georgia', 'Times New Roman', serif";
  heading.style.fontSize = "18px";
  heading.style.border = "none";
  heading.style.borderBottom = "none";
  heading.style.boxShadow = "none";
  list.appendChild(heading);

  categoryItems.forEach(function(item, index) {
    const globalIndex = items.indexOf(item);
    const row = document.createElement("div");
    row.className = "item";
    row.style.background = "#fff";
    row.style.border = "none";
    row.style.borderTop = "none";
    row.style.borderBottom = "none";
    row.style.boxShadow = "none";
    const left = document.createElement("div");
    left.className = "item-left";
    left.style.border = "none";
    const img = document.createElement("img");
    img.className = "item-thumb";
    img.src = item.cover_url;
    img.alt = item.title;
    img.loading = "lazy";
    const info = document.createElement("div");
    info.className = "item-info";
    const name = document.createElement("strong");
    name.textContent = (index + 1) + ". " + item.title;
    const details = document.createElement("small");
    const count = (item.images || []).length;
    const status = item.status === "draft" ? "Чернетка" : "Опубліковано";
    details.textContent = categoryLabel(item.category) + " · " + count + " фото · " + status;
    info.appendChild(name);
    info.appendChild(details);
    left.appendChild(img);
    left.appendChild(info);
    const actions = document.createElement("div");
    actions.className = "item-actions";

    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn-outline";
    upBtn.textContent = "↑";
    upBtn.disabled = index === 0;
    upBtn.addEventListener("click", function() { movePhotoshoot(globalIndex, -1, item.category); });

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn-outline";
    downBtn.textContent = "↓";
    downBtn.disabled = index === categoryItems.length - 1;
    downBtn.addEventListener("click", function() { movePhotoshoot(globalIndex, 1, item.category); });

    const editLink = document.createElement("a");
    editLink.href = "admin-upload.html?id=" + item.id;
    editLink.className = "btn-outline";
    editLink.textContent = "Редагувати";

    const previewLink = document.createElement("a");
    previewLink.href = "series.html?id=" + item.id;
    previewLink.target = "_blank";
    previewLink.rel = "noopener";
    previewLink.className = "btn-outline";
    previewLink.textContent = "Перегляд";

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-danger";
    deleteBtn.textContent = "Видалити";
    deleteBtn.addEventListener("click", function() { deletePhotoshoot(item); });

    actions.appendChild(upBtn);
    actions.appendChild(downBtn);
    actions.appendChild(editLink);
    actions.appendChild(previewLink);
    actions.appendChild(deleteBtn);
    row.appendChild(left);
    row.appendChild(actions);
    list.appendChild(row);
  });
}

function renderList() {
  if (!list) return;
  list.innerHTML = "";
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
  if (!list) return;
  list.textContent = "Завантаження…";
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
  renderList();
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
    let session = null;
    if (typeof requireAdmin === "function") {
      session = await Promise.race([
        requireAdmin(),
        new Promise(function(resolve) { setTimeout(function() { resolve("TIMEOUT"); }, 5000); })
      ]);
    }
    if (!list) return;
    if (session && session !== "TIMEOUT") {
      await loadPhotoshoots();
    } else {
      await loadPhotoshoots();
    }
  } catch (err) {
    if (list) list.textContent = "Помилка: " + (err.message || err);
  }
})();