const TABLE = "photoshoots";
const BUCKET = "photos";
const list = document.getElementById("list");
const refreshBtn = document.getElementById("refresh-btn");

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
  list.textContent = "Завантаження…";
  const { data, error } = await supabaseClient
    .from(TABLE)
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    list.textContent = "Не вдалося завантажити: " + error.message;
    return;
  }

  list.innerHTML = "";
  if (!data || data.length === 0) {
    list.textContent = "Поки що немає фотосесій.";
    return;
  }

  data.forEach((item, index) => {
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

    // Кнопки порядку — ↑ ↓
    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn-outline";
    upBtn.textContent = "↑";
    upBtn.title = "Вгору — зробити раніше";
    upBtn.disabled = index === 0;
    upBtn.addEventListener("click", () => movePhotoshoot(data, index, -1));

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn-outline";
    downBtn.textContent = "↓";
    downBtn.title = "Вниз — зробити пізніше";
    downBtn.disabled = index === data.length - 1;
    downBtn.addEventListener("click", () => movePhotoshoot(data, index, 1));

    const editLink = document.createElement("a");
    editLink.href = `admin-upload.html?id=${item.id}`;
    editLink.className = "btn-outline";
    editLink.textContent = "Редагувати";
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-danger";
    deleteBtn.textContent = "Видалити";
    deleteBtn.addEventListener("click", () => deletePhotoshoot(item));
    actions.append(upBtn, downBtn, editLink, deleteBtn);
    row.append(left, actions);
    list.appendChild(row);
  });
}

async function movePhotoshoot(data, index, step) {
  const current = data[index];
  const neighbour = data[index + step];
  if (!current || !neighbour) return;

  const currentOrder = current.sort_order ?? index + 1;
  const neighbourOrder = neighbour.sort_order ?? index + step + 1;

  const { error: e1 } = await supabaseClient
    .from(TABLE)
    .update({ sort_order: neighbourOrder })
    .eq("id", current.id);
  if (e1) {
    alert("Не вдалося змінити порядок: " + e1.message);
    return;
  }

  const { error: e2 } = await supabaseClient
    .from(TABLE)
    .update({ sort_order: currentOrder })
    .eq("id", neighbour.id);
  if (e2) {
    alert("Не вдалося змінити порядок: " + e2.message);
    return;
  }

  await loadPhotoshoots();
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