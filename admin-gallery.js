const TABLE = "photoshoots";
const CATEGORIES_TABLE = "categories";
const BUCKET = "photos";
const list = document.getElementById("list");
const refreshBtn = document.getElementById("refresh-btn");

let items = [];
let categories = [];
let hasUnsavedOrder = false;
let hasUnsavedCategoryOrder = false;
let currentFilter = "all";
let currentView = "phone";
let activeCustomizeCategory = null;
try {
  const savedView = localStorage.getItem("admin-gallery-view");
  if (savedView === "phone" || savedView === "desktop") currentView = savedView;
} catch (e) {}

if (refreshBtn) refreshBtn.style.display = "none";
const topNavEl = document.getElementById("admin-nav");
if (topNavEl) topNavEl.style.display = "none";

// Прибираємо тільки старий док, НИЖНЮ ПАНЕЛЬ З HTML НЕ ЧІПАЄМО
const oldAdd = document.getElementById("add-shoot-wrap");
if (oldAdd) oldAdd.remove();
const oldDock = document.getElementById("bottom-dock");
if (oldDock) oldDock.remove();

// --- ВИПРАВЛЕНО: транслітерація для імен файлів в Storage ---
// Supabase Storage не приймає кирилицю в ключі: category-мотоцикли-... = Invalid key.
// Тому slug і ім'я файлу перекладаємо на латиницю, а назва категорії лишається українською.
const CYRILLIC_MAP = {
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ye",
  ж: "zh", з: "z", и: "y", і: "i", ї: "yi", й: "y", к: "k", л: "l",
  м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "",
  ю: "yu", я: "ya", ё: "yo", ы: "y", э: "e", ъ: "", э: "e"
};
function transliterate(text) {
  return String(text || "").split("").map(function(ch) {
    const lower = ch.toLowerCase();
    if (CYRILLIC_MAP[lower] !== undefined) {
      const out = CYRILLIC_MAP[lower];
      return ch === lower ? out : out.charAt(0).toUpperCase() + out.slice(1);
    }
    return ch;
  }).join("");
}
function safeSlug(text) {
  const s = transliterate(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return s || ("cat-" + Date.now());
}
function safeFileName(name) {
  const raw = String(name || "photo");
  const dot = raw.lastIndexOf(".");
  const base = dot > 0 ? raw.slice(0, dot) : raw;
  const ext = dot > 0 ? raw.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]+/g, "") : "jpg";
  const safeBase = transliterate(base).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "photo";
  return safeBase + "." + (ext || "jpg");
}

// --- ПЕРЕМИКАЧ ВИГЛЯДУ: Телефон / Компʼютер ---
const viewSwitcher = document.getElementById("view-switcher");
function applyView(view) {
  currentView = view;
  try { localStorage.setItem("admin-gallery-view", view); } catch (e) {}
  if (list) {
    list.classList.remove("view-phone", "view-desktop");
    list.classList.add(view === "desktop" ? "view-desktop" : "view-phone");
    list.dataset.view = view;
  }
  if (viewSwitcher) {
    const btns = viewSwitcher.querySelectorAll(".view-btn");
    for (let i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-active", btns[i].dataset.view === view);
    }
  }
}
function setupViewSwitcher() {
  if (!viewSwitcher) return;
  const btns = viewSwitcher.querySelectorAll(".view-btn");
  for (let i = 0; i < btns.length; i++) {
    btns[i].addEventListener("click", function() {
      applyView(btns[i].dataset.view);
      renderList();
    });
  }
  applyView(currentView);
}
setupViewSwitcher();
function syncViewSwitcherVisibility() {
  if (!viewSwitcher || !list) return;
  const show = list.classList.contains("show-order");
  viewSwitcher.hidden = !show;
}
function placeViewSwitcherUnderCategory() {
  if (!viewSwitcher || !list) return;
  if (!list.classList.contains("show-order")) return;
  let targetHead = null;
  if (activeCustomizeCategory) {
    const heads = list.querySelectorAll(".category-head");
    for (let i = 0; i < heads.length; i++) {
      const h = heads[i].querySelector("h3");
      if (h && h.textContent.indexOf(activeCustomizeCategory) === 0) {
        targetHead = heads[i];
        break;
      }
    }
  }
  if (!targetHead) targetHead = list.querySelector(".category-head");
  if (targetHead && targetHead.parentNode) {
    targetHead.parentNode.insertBefore(viewSwitcher, targetHead.nextSibling);
  }
}

// --- ВЕРХ: Ваші зйомки — ЯК БУЛО, міняємо тільки кнопку на меню ---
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

// ЗМІНА 1: замість одного посилання — обгортка + кнопка + меню з 2 пунктів
const addMenuWrap = document.createElement("div");
addMenuWrap.className = "add-menu-wrap";
addMenuWrap.id = "add-menu-wrap";

const addMenuBtn = document.createElement("button");
addMenuBtn.type = "button";
addMenuBtn.className = "gallery-add-btn";
addMenuBtn.id = "add-menu-btn";
addMenuBtn.setAttribute("aria-haspopup", "true");
addMenuBtn.setAttribute("aria-expanded", "false");
addMenuBtn.innerHTML = "+ Додати <span class=\"add-menu-arrow\" aria-hidden=\"true\">▾</span>";

const addMenu = document.createElement("div");
addMenu.className = "add-menu";
addMenu.id = "add-menu";
addMenu.hidden = true;

const addShootLink = document.createElement("a");
addShootLink.className = "add-menu-item";
addShootLink.href = "admin-upload.html";
addShootLink.innerHTML = "<span class=\"add-menu-item-icon\" aria-hidden=\"true\">📸</span><span class=\"add-menu-item-text\"><span class=\"add-menu-item-title\">Додати зйомку</span><span class=\"add-menu-item-sub\">Нова фотосесія в категорію</span></span>";

const addCategoryLink = document.createElement("a");
addCategoryLink.className = "add-menu-item";
addCategoryLink.href = "admin-category.html";
addCategoryLink.innerHTML = "<span class=\"add-menu-item-icon\" aria-hidden=\"true\">🗂</span><span class=\"add-menu-item-text\"><span class=\"add-menu-item-title\">Додати категорію в Портфоліо</span><span class=\"add-menu-item-sub\">Нова плитка в Портфоліо на сайті</span></span>";

addMenu.appendChild(addShootLink);
addMenu.appendChild(addCategoryLink);
addMenuWrap.appendChild(addMenuBtn);
addMenuWrap.appendChild(addMenu);

galleryTop.appendChild(leftCol);
galleryTop.appendChild(addMenuWrap);
if (list && list.parentNode) list.parentNode.insertBefore(galleryTop, list);

// ЗМІНА 2: тільки логіка відкрити / закрити меню, більше нічого
function setAddMenu(open) {
  if (!addMenu || !addMenuBtn) return;
  addMenu.hidden = !open;
  addMenuBtn.setAttribute("aria-expanded", open ? "true" : "false");
}
addMenuBtn.addEventListener("click", function(e) {
  e.stopPropagation();
  setAddMenu(addMenu.hidden);
});
document.addEventListener("click", function(e) {
  if (addMenu.hidden) return;
  if (addMenu.contains(e.target) || addMenuBtn.contains(e.target)) return;
  setAddMenu(false);
});
document.addEventListener("keydown", function(e) {
  if (e.key === "Escape") setAddMenu(false);
});

// --- Фільтр: Всі зйомки / Портфоліо / + категорії з бази ---
let filterBar = document.getElementById("filter-bar");
if (!filterBar) {
  filterBar = document.createElement("div");
  filterBar.id = "filter-bar";

  const filterLabel = document.createElement("label");
  filterLabel.textContent = "Показати:";
  filterLabel.htmlFor = "category-filter";

  const filterSelect = document.createElement("select");
  filterSelect.id = "category-filter";
  filterSelect.value = currentFilter;
  filterSelect.addEventListener("change", function() { setFilter(filterSelect.value); });

  filterBar.appendChild(filterLabel);
  filterBar.appendChild(filterSelect);
} else {
  // Страховка: якщо надпис вже є в HTML — оновлюємо його, нічого не видаляємо
  const existingLabel = filterBar.querySelector("label");
  if (existingLabel) existingLabel.textContent = "Показати:";
}
if (list && list.parentNode && filterBar) {
  list.parentNode.insertBefore(filterBar, galleryTop.nextSibling);
}

// ФІКС: перебудовуємо фільтр з реальних назв категорій з бази,
// щоб Змінити назву в Портфоліо міняло і фільтр
function rebuildFilterOptions() {
  const sel = document.getElementById("category-filter");
  if (!sel) return;
  const keep = sel.value || currentFilter;
  sel.innerHTML = "";

  const optAll = document.createElement("option");
  optAll.value = "all";
  optAll.textContent = "Всі зйомки";
  sel.appendChild(optAll);

  const optPortfolio = document.createElement("option");
  optPortfolio.value = "portfolio";
  optPortfolio.textContent = "Портфоліо";
  sel.appendChild(optPortfolio);

  categories.forEach(function(cat) {
    const opt = document.createElement("option");
    opt.value = cat.slug;
    opt.textContent = cat.title;
    sel.appendChild(opt);
  });

  if ([...sel.options].some(function(o) { return o.value === keep; })) {
    sel.value = keep;
  } else {
    sel.value = "all";
    currentFilter = "all";
  }
}

function setFilter(filter) {
  if (hasUnsavedOrder || hasUnsavedCategoryOrder) {
    const ok = confirm("У тебе є незбережені зміни порядку. Перейти до іншого фільтру і втратити їх?");
    if (!ok) {
      const sel = document.getElementById("category-filter");
      if (sel) sel.value = currentFilter;
      return;
    }
    hasUnsavedOrder = false;
    hasUnsavedCategoryOrder = false;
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

  const saveText = document.createElement("span");
  saveText.id = "save-order-text";
  saveText.textContent = "Є незбережені зміни порядку. На сайті порядок ще не змінився.";

  const saveBtns = document.createElement("div");
  saveBtns.id = "save-order-buttons";

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.textContent = "Зберегти порядок";
  saveBtn.className = "btn-outline";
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
  const found = categories.find(function(c) { return c.slug === category; });
  if (found) return found.title;
  if (category === "lovestory") return "Love Story";
  if (category === "individual") return "Індивідуальна зйомка";
  return category;
}

function getStoragePath(url) {
  if (!url) return null;
  const marker = "/storage/v1/object/public/" + BUCKET + "/";
  if (url.indexOf(marker) === -1) return null;
  return decodeURIComponent(url.split(marker)[1]);
}

// --- КАТЕГОРІЇ: з таблиці, а якщо порожньо — зі зйомок (як в portfolio.js) ---
async function loadCategories() {
  if (typeof supabaseClient === "undefined" || !supabaseClient) return;
  const res = await supabaseClient
    .from(CATEGORIES_TABLE)
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (!res.error && res.data && res.data.length > 0) {
    categories = res.data;
    return;
  }

  // Fallback: таблиця categories ще порожня — збираємо категорії зі зйомок
  const seen = {};
  const fallback = [];
  (items || []).forEach(function(s) {
    if (!s.category || seen[s.category]) return;
    seen[s.category] = true;
    fallback.push({
      id: "fallback-" + s.category,
      slug: s.category,
      title: s.category === "lovestory" ? "Love Story" : s.category === "individual" ? "Індивідуальна зйомка" : s.category,
      cover_url: s.cover_url || "",
      sort_order: fallback.length + 1,
      is_fallback: true
    });
  });
  categories = fallback;
}

// Якщо категорія ще тільки fallback (її нема в базі) — створюємо її в базі,
// щоб Змінити назву / Змінити фото / Зберегти порядок реально спрацювали
async function ensureRealCategory(cat) {
  if (!cat.is_fallback) return cat;
  const res = await supabaseClient
    .from(CATEGORIES_TABLE)
    .insert([{ slug: cat.slug, title: cat.title, cover_url: cat.cover_url || "", sort_order: cat.sort_order || 1 }])
    .select()
    .single();
  if (res.error) {
    // Якщо така категорія вже зʼявилась в базі (наприклад, створили з іншого місця) — беремо її
    const existing = await supabaseClient.from(CATEGORIES_TABLE).select("*").eq("slug", cat.slug).maybeSingle();
    if (existing.data) {
      const idx = categories.indexOf(cat);
      if (idx !== -1) categories[idx] = existing.data;
      return existing.data;
    }
    throw res.error;
  }
  const idx = categories.indexOf(cat);
  if (idx !== -1) categories[idx] = res.data;
  return res.data;
}

async function loadPhotoshoots() {
  if (hasUnsavedOrder || hasUnsavedCategoryOrder) {
    const ok = confirm("У тебе є незбережені зміни порядку. Завантажити заново і втратити їх?");
    if (!ok) return;
  }
  if (!list) return;
  if (typeof supabaseClient === "undefined" || !supabaseClient) {
    list.textContent = "Не вдалося завантажити: немає підключення до бази (supabaseClient). Перевір порядок скриптів в HTML.";
    return;
  }
  if (viewSwitcher && viewSwitcher.parentNode === list && list.parentNode) {
    list.parentNode.insertBefore(viewSwitcher, list);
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
    await loadCategories();
    rebuildFilterOptions();
    hasUnsavedOrder = false;
    hasUnsavedCategoryOrder = false;
    showSaveBar("hide");
    renderList();
  } catch (err) {
    list.textContent = "Не вдалося завантажити: " + (err.message || err);
  }
}
window.loadPhotoshoots = loadPhotoshoots;

// --- Налаштувати вигляд = тільки назва + стрілки, перемикач під цією категорією ---
function toggleCustomizeView(btn) {
  if (!list) return;
  let clickedCategory = null;
  if (btn && btn.closest) {
    const head = btn.closest(".category-head");
    const h = head ? head.querySelector("h3") : null;
    if (h) clickedCategory = h.textContent.replace(/\s\(\d+\)\s*$/, "");
  }
  const alreadyShow = list.classList.contains("show-order");
  let show;
  // Якщо режим вже ввімкнений і натиснули іншу категорію — не вимикаємо, а тільки переносимо перемикач
  if (alreadyShow && clickedCategory && activeCustomizeCategory && clickedCategory !== activeCustomizeCategory) {
    show = true;
    activeCustomizeCategory = clickedCategory;
  } else {
    show = list.classList.toggle("show-order");
    if (show) {
      activeCustomizeCategory = clickedCategory;
    } else {
      activeCustomizeCategory = null;
    }
  }
  const allBtns = document.querySelectorAll(".customize-btn");
  for (let i = 0; i < allBtns.length; i++) {
    allBtns[i].classList.toggle("is-active", show);
  }
  if (btn) btn.classList.toggle("is-active", show);
  syncViewSwitcherVisibility();
  placeViewSwitcherUnderCategory();
}

function makeMoveBtn(text, disabled, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn-outline move-btn";
  b.textContent = text;
  b.disabled = disabled;
  b.addEventListener("click", onClick);
  return b;
}

function renderCategory(title, categoryItems, showCustomize) {
  if (!categoryItems.length) return;
  if (typeof showCustomize === "undefined") showCustomize = true;

  const headRow = document.createElement("div");
  headRow.className = "category-head";

  const heading = document.createElement("h3");
  heading.textContent = title + " (" + categoryItems.length + ")";
  headRow.appendChild(heading);

  if (showCustomize) {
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
    headRow.appendChild(customizeBtn);
  }
  list.appendChild(headRow);

  categoryItems.forEach(function(item, index) {
    const globalIndex = items.indexOf(item);
    const isDesktop = currentView === "desktop";

    const row = document.createElement("div");
    row.className = "item shoot-card";

    const img = document.createElement("img");
    img.className = "item-thumb";
    img.src = item.cover_url;
    img.alt = item.title;
    img.loading = "lazy";

    const body = document.createElement("div");
    body.className = "item-body";

    const name = document.createElement("strong");
    name.className = "shoot-title";
    name.textContent = (index + 1) + ". " + item.title;

    const meta = document.createElement("div");
    meta.className = "shoot-meta";

    const count = document.createElement("span");
    count.className = "shoot-count";
    count.textContent = (item.images || []).length + " фото";

    const dotSep = document.createElement("span");
    dotSep.className = "shoot-sep";
    dotSep.textContent = "•";

    const status = document.createElement("span");
    status.className = "shoot-status" + (item.status === "draft" ? " is-draft" : "");
    status.textContent = item.status === "draft" ? "Чернетка" : "Опубліковано";

    meta.appendChild(count);
    meta.appendChild(dotSep);
    meta.appendChild(status);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    // Телефон (1 колонка): тільки ↑ ↓
    // Компʼютер (3 колонки): ↑ ↓ ← →, ↑/↓ = на цілий ряд (3), ←/→ = на 1 вбік
    const upBtn = makeMoveBtn("↑", isDesktop ? index < 3 : index === 0, function() {
      movePhotoshoot(globalIndex, isDesktop ? -3 : -1, item.category);
    });
    const downBtn = makeMoveBtn("↓", isDesktop ? index + 3 >= categoryItems.length : index === categoryItems.length - 1, function() {
      movePhotoshoot(globalIndex, isDesktop ? 3 : 1, item.category);
    });
    actions.appendChild(upBtn);
    actions.appendChild(downBtn);

    if (isDesktop) {
      const leftBtn = makeMoveBtn("←", index === 0, function() {
        movePhotoshoot(globalIndex, -1, item.category);
      });
      const rightBtn = makeMoveBtn("→", index === categoryItems.length - 1, function() {
        movePhotoshoot(globalIndex, 1, item.category);
      });
      actions.appendChild(leftBtn);
      actions.appendChild(rightBtn);
    }

    const editLink = document.createElement("a");
    editLink.href = "admin-upload.html?id=" + item.id;
    editLink.className = "btn-outline btn-edit";
    editLink.textContent = "Редагувати";

    const previewLink = document.createElement("a");
    // from=admin: мітка, що зайшли з адмінки — сайт покаже кнопку «Повернутися в адмінку»
    previewLink.href = "series.html?id=" + item.id + "&from=admin";
    previewLink.target = "_blank";
    previewLink.rel = "noopener";
    previewLink.className = "btn-outline btn-preview";
    previewLink.textContent = "Перегляд";

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-delete";
    deleteBtn.textContent = "Видалити";
    deleteBtn.addEventListener("click", function() { deletePhotoshoot(item); });

    actions.appendChild(editLink);
    actions.appendChild(previewLink);
    actions.appendChild(deleteBtn);

    body.appendChild(name);
    body.appendChild(meta);
    body.appendChild(actions);

    row.appendChild(img);
    row.appendChild(body);
    list.appendChild(row);
  });
}

// --- ПОРТФОЛІО: картки категорій ---
function renderPortfolio() {
  const headRow = document.createElement("div");
  headRow.className = "category-head";

  const heading = document.createElement("h3");
  heading.textContent = "Портфоліо (" + categories.length + ")";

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

  categories.forEach(function(cat, index) {
    const isDesktop = currentView === "desktop";
    const shootsCount = items.filter(function(i) { return i.category === cat.slug; }).length;

    const row = document.createElement("div");
    row.className = "item shoot-card category-card";

    const img = document.createElement("img");
    img.className = "item-thumb";
    img.src = cat.cover_url || "";
    img.alt = cat.title;
    img.loading = "lazy";

    const body = document.createElement("div");
    body.className = "item-body";

    const name = document.createElement("strong");
    name.className = "shoot-title";
    name.textContent = (index + 1) + ". " + cat.title;

    const meta = document.createElement("div");
    meta.className = "shoot-meta";

    const count = document.createElement("span");
    count.className = "shoot-count";
    count.textContent = shootsCount + " зйомок";

    meta.appendChild(count);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const upBtn = makeMoveBtn("↑", isDesktop ? index < 3 : index === 0, function() {
      moveCategory(index, isDesktop ? -3 : -1);
    });
    const downBtn = makeMoveBtn("↓", isDesktop ? index + 3 >= categories.length : index === categories.length - 1, function() {
      moveCategory(index, isDesktop ? 3 : 1);
    });
    actions.appendChild(upBtn);
    actions.appendChild(downBtn);

    if (isDesktop) {
      const leftBtn = makeMoveBtn("←", index === 0, function() { moveCategory(index, -1); });
      const rightBtn = makeMoveBtn("→", index === categories.length - 1, function() { moveCategory(index, 1); });
      actions.appendChild(leftBtn);
      actions.appendChild(rightBtn);
    }

    // ЗМІНА 3: кнопки Портфоліо тепер ведуть на окрему сторінку.
    // Старі функції editCategory / changeCategoryCover / addCategory лишаються нижче в файлі, не видалені.
    const editLink = document.createElement("a");
    editLink.href = cat.is_fallback
      ? "admin-category.html?slug=" + encodeURIComponent(cat.slug) + "&title=" + encodeURIComponent(cat.title)
      : "admin-category.html?id=" + cat.id;
    editLink.className = "btn-outline btn-edit";
    editLink.textContent = "Редагувати";

    // НОВЕ: Перегляд категорії на сайті — як Перегляд у зйомок
    const previewLink = document.createElement("a");
    // from=admin: мітка, що зайшли з адмінки — сайт покаже кнопку «Повернутися в адмінку»
    previewLink.href = "category.html?slug=" + encodeURIComponent(cat.slug) + "&from=admin";
    previewLink.target = "_blank";
    previewLink.rel = "noopener";
    previewLink.className = "btn-outline btn-preview";
    previewLink.textContent = "Перегляд";

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-delete";
    deleteBtn.textContent = "Видалити";
    deleteBtn.addEventListener("click", function() { deleteCategory(cat); });

    actions.appendChild(editLink);
    actions.appendChild(previewLink);
    actions.appendChild(deleteBtn);

    body.appendChild(name);
    body.appendChild(meta);
    body.appendChild(actions);

    row.appendChild(img);
    row.appendChild(body);
    list.appendChild(row);
  });

  // + Додати категорію — веде на окрему сторінку
  const addRow = document.createElement("div");
  addRow.className = "item shoot-card add-category-card";
  const addInner = document.createElement("a");
  addInner.href = "admin-category.html";
  addInner.className = "btn-outline";
  addInner.textContent = "+ Додати категорію";
  addRow.appendChild(addInner);
  list.appendChild(addRow);
}

// НОВЕ: + Додати зйомку знизу списку зйомок — така сама картка, як + Додати категорію в Портфоліо
function renderAddShootCard() {
  const addRow = document.createElement("div");
  addRow.className = "item shoot-card add-category-card add-shoot-card";
  const addInner = document.createElement("a");
  addInner.href = "admin-upload.html";
  addInner.className = "btn-outline";
  addInner.textContent = "+ Додати зйомку";
  addRow.appendChild(addInner);
  list.appendChild(addRow);
}

function moveCategory(index, step) {
  const target = index + step;
  if (target < 0 || target >= categories.length) return;
  const tmp = categories[index];
  categories[index] = categories[target];
  categories[target] = tmp;
  hasUnsavedCategoryOrder = true;
  showSaveBar("unsaved");
  renderList();
}

// Старі функції категорій — ЛИШАЄМО ЯК БУЛИ, не видаляємо, щоб нічого не поламати.
// Зараз вони не викликаються з кнопок Портфоліо, бо кнопки ведуть на admin-category.html.
async function editCategory(cat) {
  const newTitle = prompt("Нова назва категорії:", cat.title);
  if (newTitle === null) return;
  const title = newTitle.trim();
  if (!title) return;
  try {
    const realCat = await ensureRealCategory(cat);
    const res = await supabaseClient.from(CATEGORIES_TABLE).update({ title: title }).eq("id", realCat.id);
    if (res.error) throw res.error;
    realCat.title = title;
    rebuildFilterOptions();
    renderList();
  } catch (err) {
    alert("Не вдалося: " + (err.message || err));
  }
}

async function changeCategoryCover(cat) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.addEventListener("change", async function() {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      const realCat = await ensureRealCategory(cat);
      // ВИПРАВЛЕНО: ім'я файлу тільки латиницею — мотоцикли -> motocikli, DSCF7180.JPG -> dscf7180.jpg
      const fileName = "category-" + safeSlug(realCat.slug) + "-" + Date.now() + "-" + safeFileName(file.name);
      const up = await supabaseClient.storage.from(BUCKET).upload(fileName, file);
      if (up.error) throw up.error;
      const pub = supabaseClient.storage.from(BUCKET).getPublicUrl(fileName);
      const url = pub.data.publicUrl;
      const res = await supabaseClient.from(CATEGORIES_TABLE).update({ cover_url: url }).eq("id", realCat.id);
      if (res.error) throw res.error;
      realCat.cover_url = url;
      rebuildFilterOptions();
      renderList();
    } catch (err) {
      alert("Не вдалося: " + (err.message || err));
    }
  });
  input.click();
}

async function deleteCategory(cat) {
  if (cat.is_fallback) {
    alert("Ця категорія ще не збережена в базі — вона зібрана зі зйомок. Щоб прибрати її з Портфоліо, видали або перенеси всі зйомки цієї категорії.");
    return;
  }
  const ok = confirm("Видалити категорію «" + cat.title + "»? Зйомки всередині НЕ видаляться.");
  if (!ok) return;
  const res = await supabaseClient.from(CATEGORIES_TABLE).delete().eq("id", cat.id);
  if (res.error) { alert("Не вдалося: " + res.error.message); return; }
  categories = categories.filter(function(c) { return c.id !== cat.id; });
  rebuildFilterOptions();
  renderList();
}

async function addCategory() {
  const title = prompt("Назва нової категорії:");
  if (!title || !title.trim()) return;
  // ВИПРАВЛЕНО: slug теж тільки латиницею — Мотоцикли -> motocikli, Песики -> pesiki
  // Назва title лишається українською, міняється тільки slug для Storage і URL
  const slug = safeSlug(title.trim());
  const res = await supabaseClient.from(CATEGORIES_TABLE).insert([{ slug: slug, title: title.trim(), cover_url: "", sort_order: categories.length + 1 }]).select().single();
  if (res.error) { alert("Не вдалося: " + res.error.message); return; }
  categories.push(res.data);
  rebuildFilterOptions();
  renderList();
}

function renderList() {
  if (!list) return;
  const wasShowOrder = list.classList.contains("show-order");
  if (viewSwitcher && viewSwitcher.parentNode === list && list.parentNode) {
    list.parentNode.insertBefore(viewSwitcher, list);
  }
  list.innerHTML = "";
  if (wasShowOrder) list.classList.add("show-order");
  applyView(currentView);
  syncViewSwitcherVisibility();

  if (currentFilter === "portfolio") {
    if (!categories.length) {
      list.textContent = "Поки що немає категорій.";
    } else {
      renderPortfolio();
    }
    placeViewSwitcherUnderCategory();
    return;
  }

  if (!items || items.length === 0) {
    list.textContent = "Поки що немає фотосесій.";
    renderAddShootCard();
    return;
  }

  if (currentFilter === "all") {
    // Кожна категорія — своєю групою, в порядку Портфоліо, а не все в Індивідуальні
    const slugsInOrder = [];
    categories.forEach(function(c) { if (!slugsInOrder.includes(c.slug)) slugsInOrder.push(c.slug); });
    items.forEach(function(i) { if (i.category && !slugsInOrder.includes(i.category)) slugsInOrder.push(i.category); });
    // ФІКС: кнопка «Налаштувати вигляд» — на першій НЕПОРОЖНІЙ категорії,
    // а не на першій в списку. Якщо перша категорія порожня, кнопка не пропадає.
    let customizeShown = false;
    slugsInOrder.forEach(function(slug) {
      const group = items.filter(function(i) { return i.category === slug; });
      if (group.length) {
        renderCategory(categoryLabel(slug), group, !customizeShown);
        customizeShown = true;
      }
    });
  } else {
    // ФІКС: будь-яка категорія з фільтру, а не тільки lovestory / individual
    const group = items.filter(function(i) { return i.category === currentFilter; });
    if (!group.length) list.textContent = "Поки що немає зйомок в цій категорії.";
    else renderCategory(categoryLabel(currentFilter), group);
  }
  // НОВЕ: знизу списку зйомок — + Додати зйомку, як + Додати категорію в Портфоліо
  renderAddShootCard();
  placeViewSwitcherUnderCategory();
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
  if (!hasUnsavedOrder && !hasUnsavedCategoryOrder) return;

  const saveBtn = saveBar ? saveBar.querySelector("button") : null;
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = "Зберігаю...";
  }

  try {
    if (hasUnsavedOrder) {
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
    }

    if (hasUnsavedCategoryOrder) {
      for (let i = 0; i < categories.length; i++) {
        const realCat = await ensureRealCategory(categories[i]);
        const res = await supabaseClient.from(CATEGORIES_TABLE).update({ sort_order: i + 1 }).eq("id", realCat.id);
        if (res.error) throw res.error;
      }
    }

    hasUnsavedOrder = false;
    hasUnsavedCategoryOrder = false;
    showSaveBar("success");
    renderList();
    setTimeout(function() {
      if (!hasUnsavedOrder && !hasUnsavedCategoryOrder) showSaveBar("hide");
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
  hasUnsavedCategoryOrder = false;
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