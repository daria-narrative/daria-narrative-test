const TABLE = "photoshoots";
const BUCKET = "photos";
const list = document.getElementById("list");
const refreshBtn = document.getElementById("refresh-btn");

let items = [];
let hasUnsavedOrder = false;
let currentFilter = "all";

// --- ФІКС 1: ховаємо верх через CSS, щоб admin-nav.js не перебив ---
// Раніше ми ховали через style.display - а admin-nav.js малював навігацію ПІСЛЯ нас і вона знов з'являлась
let hideStyle = document.getElementById("gallery-hide-top-style");
if (!hideStyle) {
  hideStyle = document.createElement("style");
  hideStyle.id = "gallery-hide-top-style";
  hideStyle.textContent = "#admin-nav, .admin-nav, nav.admin-nav { display: none !important; }";
  document.head.appendChild(hideStyle);
}
if (refreshBtn) refreshBtn.style.display = "none";
const topNavEl = document.getElementById("admin-nav");
if (topNavEl) topNavEl.style.display = "none";

// Ховаємо блок "Всі серії + Оновити" - і зараз, і якщо він домалюється пізніше
function hideAllSeriesBlock() {
  if (refreshBtn) refreshBtn.style.display = "none";
  document.querySelectorAll("h1, h2, h3").forEach((el) => {
    if (el.textContent.trim() === "Всі серії") {
      const wrap = el.closest("div");
      if (wrap) wrap.style.display = "none";
      else el.style.display = "none";
    }
  });
}
hideAllSeriesBlock();
setTimeout(hideAllSeriesBlock, 500);
setTimeout(hideAllSeriesBlock, 1500);

// --- Прибираємо старі варіанти кнопки / дока, щоб не дублювались ---
const oldAdd = document.getElementById("add-shoot-wrap");
if (oldAdd) oldAdd.remove();
const oldNav = document.getElementById("bottom-nav");
if (oldNav) oldNav.remove();
const oldDock = document.getElementById("bottom-dock");
if (oldDock) oldDock.remove();

// --- НИЖНЯ ПАНЕЛЬ: створюємо ОДРАЗУ, не чекаємо Supabase ---
const dock = document.createElement("div");
dock.id = "bottom-dock";
dock.style.position = "fixed";
dock.style.left = "0";
dock.style.right = "0";
dock.style.bottom = "0";
dock.style.zIndex = "999";
dock.style.background = "#fff";
dock.style.borderTop = "1px solid #e6e1d6";
dock.style.padding = "6px 12px calc(6px + env(safe-area-inset-bottom))";

const bottomNav = document.createElement("div");
bottomNav.id = "bottom-nav";
bottomNav.style.display = "flex";
bottomNav.style.justifyContent = "space-around";
bottomNav.style.alignItems = "flex-start";

const ICONS = {
  home: '[STRIPPED 11 bytes]"22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 L12 3 L21 11.5"/><path d="M5.5 10.5 V20 H18.5 V10.5"/></svg>',
  gallery: '[STRIPPED 11 bytes]"22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.4"/><path d="M21 16 L16.5 11.5 L7 19"/></svg>',
  analytics: '[STRIPPED 11 bytes]"22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 20 V10"/><path d="M11 20 V4"/><path d="M16 20 V8"/><path d="M21 20 V12"/></svg>',
  settings: '[STRIPPED 11 bytes]"22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5 V4.5 M12 19.5 V21.5 M2.5 12 H4.5 M19.5 12 H21.5 M5 5 L6.4 6.4 M17.6 17.6 L19 19 M19 5 L17.6 6.4 M6.4 17.6 L5 19"/></svg>'
};

function makeNavItem(href, iconKey, label, active) {
  const a = document.createElement("a");
  a.href = href;
  a.style.display = "flex";
  a.style.flexDirection = "column";
  a.style.alignItems = "center";
  a.style.gap = "2px";
  a.style.textDecoration = "none";
  a.style.flex = "1";
  a.style.color = active ? "#8f9a5a" : "#6b6b6b";
  a.style.fontFamily = "'Georgia', 'Times New Roman', serif";
  a.style.fontSize = "11px";
  a.style.fontWeight = active ? "700" : "400";
  a.style.padding = "2px 0 0";
  a.style.lineHeight = "1.2";
  const labelEl = document.createElement("span");
  labelEl.textContent = label;
  const iconWrap = document.createElement("span");
  iconWrap.innerHTML = ICONS[iconKey];
  iconWrap.style.display = "flex";
  const underline = document.createElement("span");
  underline.style.display = "block";
  underline.style.width = "32px";
  underline.style.height = "3px";
  underline.style.borderRadius = "99px";
  underline.style.marginTop = "3px";
  underline.style.background = active ? "#8f9a5a" : "transparent";
  a.append(iconWrap, labelEl, underline);
  return a;
}

bottomNav.append(
  makeNavItem("admin.html", "home", "Панель", false),
  makeNavItem("admin-gallery.html", "gallery", "Галерея", true),
  makeNavItem("admin-analytics.html", "analytics", "Аналітика", false),
  makeNavItem("admin-settings.html", "settings", "Налаштування", false)
);

dock.appendChild(bottomNav);
document.body.appendChild(dock);
document.body.style.paddingBottom = "76px";

// --- ВЕРХ: Ваші зйомки — біла картка ---
let galleryTop = document.getElementById("gallery-top");
if (galleryTop) galleryTop.remove();

galleryTop = document.createElement("div");
galleryTop.id = "gallery-top";
galleryTop.style.display = "flex";
galleryTop.style.justifyContent = "space-between";
galleryTop.style.alignItems = "center";
galleryTop.style.gap = "14px";
galleryTop.style.background = "#fff";
galleryTop.style.border = "1px solid #ddd6c8";
galleryTop.style.borderRadius = "16px";
galleryTop.style.padding = "16px";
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

leftCol.append(galleryTitle, gallerySub);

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

galleryTop.append(leftCol, addBtn);
if (list && list.parentNode) list.parentNode.insertBefore(galleryTop, list);

// --- Фільтр: випадаючий список ---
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
  filterSelect.style.border = "1px solid #ddd6c8";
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

  filterSelect.append(optAll, optLove, optInd);
  filterSelect.value = currentFilter;
  filterSelect.addEventListener("change", () => setFilter(filterSelect.value));

  filterBar.append(filterLabel, filterSelect);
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

// Плашка: жовта — незбережені зміни, зелена — успішно збережено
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

  saveBtns.append(saveBtn, cancelBtn);
  saveBar.append(saveText, saveBtns);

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
    if (textEl) textEl.textContent = "Порядок успішно збережено ✅ На сайті тепер такий самий порядок.";
    if (btnsEl) btnsEl.style.display = "none";
  } else if (mode === "error") {
    saveBar.style.display = "flex";
    saveBar.style.background = "#fde8e8";
    saveBar.style.border = "1px solid #f0a0a0";
    if (textEl) textEl.textContent = "Не вдалося зберегти порядок ❌ Спробуй ще раз.";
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
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  if (!url.includes(marker)) return null;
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
    const { data, error } = await supabaseClient
      .from(TABLE)
      .select("*")
      .order("category", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      list.textContent = "Не вдалося завантажити: " + error.message;
      return;
    }
    items = data || [];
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
  heading.textContent = `${title} (${categoryItems.length})`;
  heading.style.margin = "24px 0 8px";
  heading.style.fontFamily = "'Georgia', 'Times New Roman', serif";
  heading.style.fontSize = "18px";
  list.appendChild(heading);

  categoryItems.forEach((item, index) => {
    const globalIndex = items.indexOf(item);
    const row = document.createElement("div");
    row.className = "item";
    const left = document.createElement("div");
    left.className = "item-left";
    const img = document.createElement("img");
    img.className = "item-thumb";
    img.src = item.cover_url;
    img.alt = item.title;
    img.loading = "lazy";
    const info = document.createElement("div");
    info.className = "item-info";
    const name = document.createElement("strong");
    name.textContent = `${index + 1}. ${item.title}`;
    const details = document.createElement("small");
    const count = (item.images || []).length;
    const status = item.status === "draft" ? "Чернетка" : "Опубліковано";
    details.textContent = `${categoryLabel(item.category)} · ${count} фото · ${status}`;
    info.append(name, details);
    left.append(img, info);
    const actions = document.createElement("div");
    actions.className = "item-actions";

    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn-outline";
    upBtn.textContent = "↑";
    upBtn.disabled = index === 0;
    upBtn.addEventListener("click", () => movePhotoshoot(globalIndex, -1, item.category));

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn-outline";
    downBtn.textContent = "↓";
    downBtn.disabled = index === categoryItems.length - 1;
    downBtn.addEventListener("click", () => movePhotoshoot(globalIndex, 1, item.category));

    const editLink = document.createElement("a");
    editLink.href = `admin-upload.html?id=${item.id}`;
    editLink.className = "btn-outline";
    editLink.textContent = "Редагувати";

    const previewLink = document.createElement("a");
    previewLink.href = `series.html?id=${item.id}`;
    previewLink.target = "_blank";
    previewLink.rel = "noopener";
    previewLink.className = "btn-outline";
    previewLink.textContent = "Перегляд";

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-danger";
    deleteBtn.textContent = "Видалити";
    deleteBtn.addEventListener("click", () => deletePhotoshoot(item));
    actions.append(upBtn, downBtn, editLink, previewLink, deleteBtn);
    row.append(left, actions);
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

  const lovestoryItems = items.filter((i) => i.category === "lovestory");
  const individualItems = items.filter((i) => i.category !== "lovestory");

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
  const sameCategory = items.filter((i) => (i.category || "lovestory") === (category || "lovestory"));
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
    items.forEach((item) => {
      const cat = item.category || "lovestory";
      if (!byCategory[cat]) byCategory[cat] = [];
      byCategory[cat].push(item);
    });

    for (const cat of Object.keys(byCategory)) {
      const arr = byCategory[cat];
      for (let i = 0; i < arr.length; i++) {
        const { error } = await supabaseClient
          .from(TABLE)
          .update({ sort_order: i + 1 })
          .eq("id", arr[i].id);
        if (error) throw error;
      }
    }

    hasUnsavedOrder = false;
    showSaveBar("success");
    renderList();
    setTimeout(() => {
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
  const { data, error } = await supabaseClient
    .from(TABLE)
    .select("*")
    .order("category", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) {
    list.textContent = "Не вдалося завантажити: " + error.message;
    return;
  }
  items = data || [];
  renderList();
}

async function deletePhotoshoot(item) {
  const confirmed = confirm(`Видалити фотосесію «${item.title}»?`);
  if (!confirmed) return;
  const paths = [
    getStoragePath(item.cover_url),
    ...(item.images || []).map(getStoragePath),
  ].filter(Boolean);
  try {
    if (paths.length) {
      const { error } = await supabaseClient.storage.from(BUCKET).remove(paths);
      if (error) throw error;
    }
    const { error } = await supabaseClient.from(TABLE).delete().eq("id", item.id);
    if (error) throw error;
    await loadPhotoshoots();
  } catch (err) {
    alert("Не вдалося видалити: " + (err.message || err));
  }
}

if (refreshBtn) refreshBtn.addEventListener("click", loadPhotoshoots);

// --- ФІКС 2: не чекаємо requireAdmin вічно ---
(async () => {
  try {
    let session = null;
    if (typeof requireAdmin === "function") {
      session = await Promise.race([
        requireAdmin(),
        new Promise((resolve) => setTimeout(() => resolve(null), 5000))
      ]);
      // Якщо requireAdmin завис на 5 сек - все одно пробуємо завантажити, а не висимо на Завантаження...
      if (session === null) {
        // пробуємо ще раз без таймаута, але список вже покаже помилку, а не зависне
        try { session = await requireAdmin(); } catch (e) { session = null; }
      }
    }
    // Якщо сесії нема - requireAdmin сам мав кинути на логін, але щоб не висіло Завантаження - показуємо
    if (!list) return;
    if (session) await loadPhotoshoots();
    else if (list.textContent === "Завантаження…") list.textContent = "Не вдалося перевірити вхід. Онови сторінку або зайди заново.";
  } catch (err) {
    if (list) list.textContent = "Помилка: " + (err.message || err);
  }
})();