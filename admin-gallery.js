const TABLE = "photoshoots";
const BUCKET = "photos";
const list = document.getElementById("list");
const refreshBtn = document.getElementById("refresh-btn");

let items = [];
let hasUnsavedOrder = false;
let currentFilter = "all"; // all | lovestory | individual

// --- Кнопки перегляду сайту зверху ---
let previewBar = document.getElementById("preview-site-bar");
if (!previewBar) {
  previewBar = document.createElement("div");
  previewBar.id = "preview-site-bar";
  previewBar.style.display = "flex";
  previewBar.style.gap = "8px";
  previewBar.style.flexWrap = "wrap";
  previewBar.style.margin = "12px 0";

  const lovestoryLink = document.createElement("a");
  lovestoryLink.href = "lovestory.html";
  lovestoryLink.target = "_blank";
  lovestoryLink.rel = "noopener";
  lovestoryLink.textContent = "Дивитись Love Story на сайті ↗";
  lovestoryLink.className = "btn-outline";

  const individualLink = document.createElement("a");
  individualLink.href = "individual.html";
  individualLink.target = "_blank";
  individualLink.rel = "noopener";
  individualLink.textContent = "Дивитись Індивідуальні на сайті ↗";
  individualLink.className = "btn-outline";

  previewBar.append(lovestoryLink, individualLink);
  if (list && list.parentNode) {
    list.parentNode.insertBefore(previewBar, list);
  }
}

// --- Фільтр: Всі / Love Story / Індивідуальні ---
let filterBar = document.getElementById("filter-bar");
if (!filterBar) {
  filterBar = document.createElement("div");
  filterBar.id = "filter-bar";
  filterBar.style.display = "flex";
  filterBar.style.gap = "8px";
  filterBar.style.flexWrap = "wrap";
  filterBar.style.margin = "12px 0";

  const makeFilterBtn = (filter, label) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.dataset.filter = filter;
    btn.className = "btn-outline";
    const active = filter === currentFilter;
    btn.style.fontWeight = active ? "700" : "400";
    btn.style.background = active ? "#8f9a5a" : "";
    btn.style.color = active ? "#fff" : "";
    btn.style.borderColor = active ? "#8f9a5a" : "";
    btn.addEventListener("click", () => setFilter(filter));
    return btn;
  };

  filterBar.append(
    makeFilterBtn("all", "Всі серії"),
    makeFilterBtn("lovestory", "Love Story"),
    makeFilterBtn("individual", "Індивідуальні")
  );

  if (list && list.parentNode) {
    list.parentNode.insertBefore(filterBar, list);
  }
}

function setFilter(filter) {
  if (hasUnsavedOrder) {
    const ok = confirm("У тебе є незбережені зміни порядку. Перейти до іншого фільтру і втратити їх?");
    if (!ok) return;
    hasUnsavedOrder = false;
    showSaveBar("hide");
  }
  currentFilter = filter;
  if (filterBar) {
    filterBar.querySelectorAll("button").forEach((btn) => {
      const active = btn.dataset.filter === currentFilter;
      btn.style.fontWeight = active ? "700" : "400";
      btn.style.background = active ? "#8f9a5a" : "";
      btn.style.color = active ? "#fff" : "";
      btn.style.borderColor = active ? "#8f9a5a" : "";
    });
  }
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
    if (textEl) textEl.textContent = "Порядок успішно збережено ✅ На сайті тепер такий самий порядок. Натисни Дивитись на сайті, щоб перевірити.";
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

function renderCategory(title, categoryItems, pageUrl) {
  if (!categoryItems.length) return;

  const headingRow = document.createElement("div");
  headingRow.style.display = "flex";
  headingRow.style.justifyContent = "space-between";
  headingRow.style.alignItems = "center";
  headingRow.style.gap = "12px";
  headingRow.style.margin = "24px 0 8px";

  const heading = document.createElement("h3");
  heading.textContent = `${title} (${categoryItems.length})`;
  heading.style.margin = "0";

  const viewLink = document.createElement("a");
  viewLink.href = pageUrl;
  viewLink.target = "_blank";
  viewLink.rel = "noopener";
  viewLink.textContent = "Дивитись на сайті ↗";
  viewLink.className = "btn-outline";

  headingRow.append(heading, viewLink);
  list.appendChild(headingRow);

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

    // Кнопки порядку — ТІЛЬКИ на екрані, в базу не пишуть, треба Зберегти
    // Рухають тільки всередині своєї категорії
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
    renderCategory("Love Story", lovestoryItems, "lovestory.html");
    renderCategory("Індивідуальні", individualItems, "individual.html");
  } else if (currentFilter === "lovestory") {
    if (!lovestoryItems.length) list.textContent = "Поки що немає Love Story.";
    else renderCategory("Love Story", lovestoryItems, "lovestory.html");
  } else if (currentFilter === "individual") {
    if (!individualItems.length) list.textContent = "Поки що немає Індивідуальних.";
    else renderCategory("Індивідуальні", individualItems, "individual.html");
  }
}

// ТЕПЕР: міняє тільки локально, в масиві, НЕ в базі, і тільки всередині категорії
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

// ТІЛЬКИ ТУТ пишемо в базу — після кнопки Зберегти, окремо по категоріях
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
    // Зелене повідомлення висить 5 секунд, щоб ти точно побачив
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

refreshBtn.addEventListener("click", loadPhotoshoots);

(async () => {
  const session = await requireAdmin();
  if (session) await loadPhotoshoots();
})();