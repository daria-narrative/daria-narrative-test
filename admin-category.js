// admin-category.js — окрема сторінка Додати / Редагувати категорію
const CATEGORIES_TABLE = "categories";
const BUCKET = "photos";

const form = document.getElementById("category-form");
const pageTitle = document.getElementById("page-title");
const pageSub = document.getElementById("page-sub");
const titleInput = document.getElementById("cat-title");
const orderInput = document.getElementById("cat-order");
const coverInput = document.getElementById("cat-cover");
const coverPreview = document.getElementById("cover-preview");
const coverPreviewImg = document.getElementById("cover-preview-img");
const coverPreviewEmpty = document.getElementById("cover-preview-empty");
const coverPreviewTitle = document.getElementById("cover-preview-title");
const removeCoverBtn = document.getElementById("remove-cover-btn");
const saveBtn = document.getElementById("save-btn");
const deleteBtn = document.getElementById("delete-btn");
const formError = document.getElementById("form-error");

const params = new URLSearchParams(window.location.search);
const editId = params.get("id");
const fallbackSlug = params.get("slug");
const fallbackTitle = params.get("title");

// Стан сторінки
let currentCat = null; // категорія з бази, якщо редагуємо
let coverUrl = ""; // поточний cover_url з бази
let newCoverFile = null; // новий файл, вибраний, але ще не завантажений
let removeCover = false; // користувач натиснув «Прибрати фото»

// --- Та сама транслітерація, що в admin-gallery.js ---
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

function showError(msg) {
  if (!formError) return;
  if (!msg) {
    formError.hidden = true;
    formError.textContent = "";
    return;
  }
  formError.hidden = false;
  formError.textContent = msg;
}

function updatePreview() {
  const title = titleInput && titleInput.value.trim() ? titleInput.value.trim() : "Назва категорії";
  if (coverPreviewTitle) coverPreviewTitle.textContent = title;

  // Якщо вибрано новий файл — показуємо його, якщо ні — поточне фото з бази
  if (newCoverFile && coverPreviewImg) {
    const url = URL.createObjectURL(newCoverFile);
    coverPreviewImg.src = url;
    coverPreviewImg.hidden = false;
    if (coverPreviewEmpty) coverPreviewEmpty.hidden = true;
    if (removeCoverBtn) removeCoverBtn.hidden = false;
    return;
  }
  if (coverUrl && !removeCover) {
    if (coverPreviewImg) {
      coverPreviewImg.src = coverUrl;
      coverPreviewImg.hidden = false;
    }
    if (coverPreviewEmpty) coverPreviewEmpty.hidden = true;
    if (removeCoverBtn) removeCoverBtn.hidden = false;
  } else {
    if (coverPreviewImg) {
      coverPreviewImg.src = "";
      coverPreviewImg.hidden = true;
    }
    if (coverPreviewEmpty) coverPreviewEmpty.hidden = false;
    if (removeCoverBtn) removeCoverBtn.hidden = true;
  }
}

if (titleInput) {
  titleInput.addEventListener("input", updatePreview);
}

if (coverInput) {
  coverInput.addEventListener("change", function() {
    const file = coverInput.files && coverInput.files[0];
    if (!file) return;
    newCoverFile = file;
    removeCover = false;
    showError("");
    updatePreview();
  });
}

if (removeCoverBtn) {
  removeCoverBtn.addEventListener("click", function() {
    newCoverFile = null;
    coverUrl = "";
    removeCover = true;
    if (coverInput) coverInput.value = "";
    updatePreview();
  });
}

// --- Завантаження категорії для редагування ---
async function loadForEdit() {
  // 1) Редагування по id — звичайна категорія з бази
  if (editId) {
    if (pageTitle) pageTitle.textContent = "Редагувати категорію";
    if (pageSub) pageSub.textContent = "Зміни назву, фото або порядок плитки в Портфоліо.";
    if (deleteBtn) deleteBtn.hidden = false;

    const res = await supabaseClient.from(CATEGORIES_TABLE).select("*").eq("id", editId).maybeSingle();
    if (res.error) throw res.error;
    if (!res.data) {
      showError("Категорію не знайдено. Вона могла бути видалена.");
      if (saveBtn) saveBtn.disabled = true;
      return;
    }
    currentCat = res.data;
    coverUrl = currentCat.cover_url || "";
    if (titleInput) titleInput.value = currentCat.title || "";
    if (orderInput) orderInput.value = currentCat.sort_order || 1;
    updatePreview();
    return;
  }

  // 2) Fallback-категорія зі зйомок — її ще нема в базі
  if (fallbackSlug) {
    if (pageTitle) pageTitle.textContent = "Редагувати категорію";
    if (pageSub) pageSub.textContent = "Ця категорія зібрана зі зйомок. Після «Зберегти» вона збережеться в базу.";
    if (deleteBtn) deleteBtn.hidden = true;
    // Пробуємо знайти її в базі — раптом вона вже зʼявилась
    const existing = await supabaseClient.from(CATEGORIES_TABLE).select("*").eq("slug", fallbackSlug).maybeSingle();
    if (existing.data) {
      currentCat = existing.data;
      coverUrl = currentCat.cover_url || "";
      if (titleInput) titleInput.value = currentCat.title || "";
      if (orderInput) orderInput.value = currentCat.sort_order || 1;
      if (deleteBtn) deleteBtn.hidden = false;
    } else {
      if (titleInput) titleInput.value = fallbackTitle || fallbackSlug;
      if (orderInput) orderInput.value = 1;
    }
    updatePreview();
    return;
  }

  // 3) Нова категорія
  if (pageTitle) pageTitle.textContent = "Нова категорія";
  if (pageSub) pageSub.textContent = "Додай нову плитку в Портфоліо на сайті.";
  if (deleteBtn) deleteBtn.hidden = true;
  // Порядок за замовчуванням — в кінець
  try {
    const res = await supabaseClient.from(CATEGORIES_TABLE).select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    if (res.data && typeof res.data.sort_order === "number" && orderInput) {
      orderInput.value = res.data.sort_order + 1;
    }
  } catch (e) {}
  updatePreview();
}

// --- Зберегти ---
async function saveCategory(e) {
  if (e) e.preventDefault();
  showError("");

  if (typeof supabaseClient === "undefined" || !supabaseClient) {
    showError("Немає підключення до бази (supabaseClient). Перевір порядок скриптів в HTML.");
    return;
  }

  const title = titleInput ? titleInput.value.trim() : "";
  if (!title) {
    showError("Вкажи назву категорії.");
    if (titleInput) titleInput.focus();
    return;
  }
  let order = parseInt(orderInput ? orderInput.value : "1", 10);
  if (isNaN(order) || order < 1) order = 1;

  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = "Зберігаю...";
  }

  try {
    // 1) Якщо вибрано нове фото — завантажуємо в Storage тільки зараз
    let finalCoverUrl = coverUrl;
    if (newCoverFile) {
      const slugForFile = currentCat ? currentCat.slug : safeSlug(title);
      const fileName = "category-" + safeSlug(slugForFile) + "-" + Date.now() + "-" + safeFileName(newCoverFile.name);
      const up = await supabaseClient.storage.from(BUCKET).upload(fileName, newCoverFile);
      if (up.error) throw up.error;
      const pub = supabaseClient.storage.from(BUCKET).getPublicUrl(fileName);
      finalCoverUrl = pub.data.publicUrl;
    } else if (removeCover) {
      finalCoverUrl = "";
    }

    // 2) Редагування існуючої
    if (currentCat && currentCat.id) {
      const res = await supabaseClient.from(CATEGORIES_TABLE).update({
        title: title,
        cover_url: finalCoverUrl,
        sort_order: order
      }).eq("id", currentCat.id);
      if (res.error) throw res.error;
    }
    // 3) Fallback — створюємо в базі вперше
    else if (fallbackSlug) {
      const res = await supabaseClient.from(CATEGORIES_TABLE).insert([{
        slug: safeSlug(fallbackSlug),
        title: title,
        cover_url: finalCoverUrl,
        sort_order: order
      }]).select().single();
      if (res.error) throw res.error;
    }
    // 4) Нова категорія
    else {
      const slug = safeSlug(title);
      const res = await supabaseClient.from(CATEGORIES_TABLE).insert([{
        slug: slug,
        title: title,
        cover_url: finalCoverUrl,
        sort_order: order
      }]).select().single();
      if (res.error) throw res.error;
    }

    // Повертаємось в Портфоліо в галереї
    window.location.href = "admin-gallery.html?filter=portfolio";
  } catch (err) {
    showError("Не вдалося зберегти: " + (err.message || err));
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = "Зберегти";
    }
  }
}

if (form) form.addEventListener("submit", saveCategory);

// --- Видалити (тільки при редагуванні) ---
if (deleteBtn) {
  deleteBtn.addEventListener("click", async function() {
    if (!currentCat || !currentCat.id) return;
    const ok = confirm("Видалити категорію «" + (titleInput ? titleInput.value.trim() : currentCat.title) + "»? Зйомки всередині НЕ видаляться.");
    if (!ok) return;
    try {
      const res = await supabaseClient.from(CATEGORIES_TABLE).delete().eq("id", currentCat.id);
      if (res.error) throw res.error;
      window.location.href = "admin-gallery.html?filter=portfolio";
    } catch (err) {
      showError("Не вдалося видалити: " + (err.message || err));
    }
  });
}

// --- Старт ---
(async function() {
  try {
    if (typeof requireAdmin === "function") {
      await Promise.race([
        requireAdmin(),
        new Promise(function(resolve) { setTimeout(function() { resolve("TIMEOUT"); }, 5000); })
      ]);
    }
    await loadForEdit();
  } catch (err) {
    showError("Помилка: " + (err.message || err));
  }
})();