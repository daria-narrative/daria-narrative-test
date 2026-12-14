const TABLE = "photoshoots";
const BUCKET = "photos";
const list = document.getElementById("list");
const refreshBtn = document.getElementById("refresh-btn");

let items = [];
let hasUnsavedOrder = false;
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
  // Шукаємо той category-head, де натиснули кнопку, і ставимо перемикач одразу під ним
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

const addBtn = document.createElement("a");
addBtn.href = "admin-upload.html";
addBtn.className = "gallery-add-btn";
addBtn.textContent = "+ Додати зйомку";

galleryTop.appendChild(leftCol);
galleryTop.appendChild(addBtn);
if (list && list.parentNode) list.parentNode.insertBefore(galleryTop, list);

// --- Фільтр ---
let filterBar = document.getElementById("filter-bar");
if (!filterBar) {
  filterBar = document.createElement("div");
  filterBar.id = "filter-bar";

  const filterLabel = document.createElement("label");
  filterLabel.textContent = "Оберіть категорію зйомки";
  filterLabel.htmlFor = "category-filter";

  const filterSelect = document.createElement("select");
  filterSelect.id = "category-filter";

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
  // ВАЖЛИВО: перемикач лежить всередині #list, тому перед очисткою виносимо його назовні, щоб не видалити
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
    hasUnsavedOrder = false;
    showSaveBar("hide");
    renderList();
  } catch (err) {
    list.textContent = "Не вдалося завантажити: " + (err.message || err);
  }
}
window.loadPhotoshoots = loadPhotoshoots;

// --- Налаштувати вигляд = показати / сховати стрілки порядку + перемикач Телефон / Компʼютер ПІД ЦІЄЮ КАТЕГОРІЄЮ ---
function toggleCustomizeView(btn) {
  if (!list) return;
  const show = list.classList.toggle("show-order");
  const allBtns = document.querySelectorAll(".customize-btn");
  for (let i = 0; i < allBtns.length; i++) {
    allBtns[i].classList.toggle("is-active", show);
  }
  if (btn) btn.classList.toggle("is-active", show);
  // Запамʼятовуємо, під якою категорією натиснули
  if (show && btn && btn.closest) {
    const head = btn.closest(".category-head");
    const h = head ? head.querySelector("h3") : null;
    if (h) {
      activeCustomizeCategory = h.textContent.replace(/\s\(\d+\)\s*$/, "");
    }
  } else if (!show) {
    activeCustomizeCategory = null;
  }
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

function renderCategory(title, categoryItems) {
  if (!categoryItems.length) return;

  const headRow = document.createElement("div");
  headRow.className = "category-head";

  const heading = document.createElement("h3");
  heading.textContent = title + " (" + categoryItems.length + ")";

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
    const isDesktop = currentView === "desktop";

    // Картка як на 2-му фото: БЕЗ ...
    const row = document.createElement("div");
    row.className = "item shoot-card";

    const img = document.createElement("img");
    img.className = "item-thumb";
    img.src = item.cover_url;
    img.alt = item.title;
    img.loading = "lazy";

    const body = document.createElement("div");
    body.className = "item-body";

    // Назва — в 1 рядок, без ...
    const name = document.createElement("strong");
    name.className = "shoot-title";
    name.textContent = (index + 1) + ". " + item.title;

    // Мета: кількість фото + пігулка статусу — в 1 рядок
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

    // Кнопки — логіка та сама, іконки в CSS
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
    previewLink.href = "series.html?id=" + item.id;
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

function renderList() {
  if (!list) return;
  const wasShowOrder = list.classList.contains("show-order");
  // ВАЖЛИВО: перед innerHTML="" виносимо перемикач назовні, щоб не видалити його
  if (viewSwitcher && viewSwitcher.parentNode === list && list.parentNode) {
    list.parentNode.insertBefore(viewSwitcher, list);
  }
  list.innerHTML = "";
  if (wasShowOrder) list.classList.add("show-order");
  applyView(currentView);
  syncViewSwitcherVisibility();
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
  // Після перерендеру повертаємо перемикач під ту саму категорію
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