const TABLE = "photoshoots";
const BUCKET = "photos";
const list = document.getElementById("list");
const refreshBtn = document.getElementById("refresh-btn");

let items = [];
let hasUnsavedOrder = false;
let currentFilter = "all"; // all | lovestory | individual

// --- Прибираємо зверху Всі серії + Оновити, вони не потрібні ---
if (refreshBtn) {
  refreshBtn.style.display = "none";
}
document.querySelectorAll("h1, h2, h3").forEach((el) => {
  if (el.textContent.trim() === "Всі серії") {
    const wrap = el.closest("div");
    if (wrap && refreshBtn && wrap.contains(refreshBtn)) {
      wrap.style.display = "none";
    } else {
      el.style.display = "none";
    }
  }
});

// --- Прибираємо верхню навігацію, ставимо нижню ---
const topNav = document.getElementById("admin-nav");
if (topNav) topNav.style.display = "none";

// Нижня панель — як в додатках
let bottomNav = document.getElementById("bottom-nav");
if (!bottomNav) {
  bottomNav = document.createElement("div");
  bottomNav.id = "bottom-nav";
  bottomNav.style.position = "fixed";
  bottomNav.style.left = "0";
  bottomNav.style.right = "0";
  bottomNav.style.bottom = "0";
  bottomNav.style.zIndex = "100";
  bottomNav.style.display = "flex";
  bottomNav.style.justifyContent = "space-around";
  bottomNav.style.alignItems = "center";
  bottomNav.style.background = "#fff";
  bottomNav.style.borderTop = "1px solid #e5e0d5";
  bottomNav.style.padding = "10px 0 calc(10px + env(safe-area-inset-bottom))";
  bottomNav.style.boxShadow = "0 -2px 12px rgba(0,0,0,0.06)";

  const makeNavItem = (href, icon, label, active) => {
    const a = document.createElement("a");
    a.href = href;
    a.style.display = "flex";
    a.style.flexDirection = "column";
    a.style.alignItems = "center";
    a.style.gap = "4px";
    a.style.textDecoration = "none";
    a.style.fontSize = "13px";
    a.style.color = active ? "#8f9a5a" : "#3a3a3a";
    a.style.fontWeight = active ? "700" : "400";
    a.style.flex = "1";
    const iconEl = document.createElement("span");
    iconEl.textContent = icon;
    iconEl.style.fontSize = "22px";
    const labelEl = document.createElement("span");
    labelEl.textContent = label;
    a.append(iconEl, labelEl);
    return a;
  };

  bottomNav.append(
    makeNavItem("admin.html", "🏠", "Панель", false),
    makeNavItem("admin-gallery.html", "🖼️", "Галерея", true),
    makeNavItem("admin-analytics.html", "📊", "Аналітика", false),
    makeNavItem("admin-settings.html", "⚙️", "Налаштування", false)
  );

  document.body.appendChild(bottomNav);
  // Щоб нижня панель не перекривала список
  document.body.style.paddingBottom = "90px";
}

// Кнопка + Додати нову зйомку — внизу галереї, над нижньою панеллю
let addBtnWrap = document.getElementById("add-shoot-wrap");
if (!addBtnWrap) {
  addBtnWrap = document.createElement("div");
  addBtnWrap.id = "add-shoot-wrap";
  addBtnWrap.style.margin = "24px 0 8px";

  const addBtn = document.createElement("a");
  addBtn.href = "admin-upload.html";
  addBtn.textContent = "+ Додати нову зйомку";
  addBtn.style.display = "block";
  addBtn.style.textAlign = "center";
  addBtn.style.textDecoration = "none";
  addBtn.style.background = "#8f9a5a";
  addBtn.style.color = "#fff";
  addBtn.style.fontSize = "18px";
  addBtn.style.fontWeight = "700";
  addBtn.style.padding = "16px";
  addBtn.style.borderRadius = "12px";

  addBtnWrap.appendChild(addBtn);
  if (list && list.parentNode) {
    list.parentNode.insertBefore(addBtnWrap, list.nextSibling);
  }
}

// Новий верх — Мої зйомки, щоб не було пустої білої плями
let galleryTop = document.getElementById("gallery-top");
if (!galleryTop) {
  galleryTop = document.createElement("div");
  galleryTop.id = "gallery-top";
  galleryTop.style.margin = "4px 0 18px";

  const galleryTitle = document.createElement("div");
  galleryTitle.textContent = "Мої зйомки";
  galleryTitle.style.fontSize = "22px";
  galleryTitle.style.fontWeight = "700";
  galleryTitle.style.lineHeight = "1.2";
  galleryTitle.style.color = "#2b2b2b";

  const gallerySub = document.createElement("div");
  gallerySub.textContent = "Тут ти міняєш порядок, редагуєш і видаляєш серії";
  gallerySub.style.fontSize = "14px";
  gallerySub.style.opacity = "0.65";
  gallerySub.style.marginTop = "6px";

  galleryTop.append(galleryTitle, gallerySub);

  if (list && list.parentNode) {
    list.parentNode.insertBefore(galleryTop, list);
  }
}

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
  filterLabel.style.fontSize = "15px";
  filterLabel.style.fontWeight = "600";
  filterLabel.style.color = "#2b2b2b";
  filterLabel.style.opacity = "1";

  const filterSelect = document.createElement("select");
  filterSelect.id = "category-filter";
  filterSelect.style.padding = "12px";
  filterSelect.style.borderRadius = "8px";
  filterSelect.style.border = "1px solid #d8d3c5";
  filterSelect.style.fontSize = "15px";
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

  if (list && list.parentNode) {
    if (galleryTop && galleryTop.nextSibling) {
      list.parentNode.insertBefore(filterBar, galleryTop.nextSibling);
    } else {
      list.parentNode.insertBefore(filterBar, list);
    }
  }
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

// Плашка зверху: жовта — є незбережені зміни, зелена — успішно збережено
let saveBar = document.getElementById("save-order-bar");
if (!saveBar) {
  saveBar = document.createElement("div");
  saveBar.id = "save-order-bar";
  saveBar.style.display = "none";
  saveBar.style.margin = "12px 0";
  saveBar.style.padding = "12px";
  saveBar.style.borderRadius = "12px";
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
  hasUnsavedOrder = false;
  showSaveBar("hide");
  renderList();
}

function renderCategory(title, categoryItems) {
  if (!categoryItems.length) return;

  const heading = document.createElement("h3");
  heading.textContent = `${title} (${categoryItems.length})`;
  heading.style.margin = "24px 0 8px";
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
    upBtn.title = "Вгору — тільки в цій категорії, треба натиснути Зберегти";
    upBtn.disabled = index === 0;
    upBtn.addEventListener("click", () => movePhotoshoot(globalIndex, -1, item.category));

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn-outline";
    downBtn.textContent = "↓";
    downBtn.title = "Вниз — тільки в цій категорії, треба натиснути Зберегти";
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

  // Кнопка + Додати завжди внизу списку, навіть після перерендеру
  const addWrap = document.getElementById("add-shoot-wrap");
  if (addWrap && list && list.parentNode) {
    list.parentNode.insertBefore(addWrap, list.nextSibling);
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

(async () => {
  const session = await requireAdmin();
  if (session) await loadPhotoshoots();
})();