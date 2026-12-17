// category.js — універсальна сторінка категорії: category.html?category=slug

const listEl = document.getElementById("series-list");
const emptyEl = document.getElementById("series-empty");
const titleEl = document.getElementById("category-title");

const params = new URLSearchParams(window.location.search);
// ВИПРАВЛЕНО: з сайту приходить category=..., з адмінки «Перегляд» приходить slug=...
// Розуміємо обидва варіанти, інакше з адмінки категорія не завантажувалась
const slug = params.get("category") || params.get("slug") || "";
// НОВЕ: якщо зайшли з адмінки, передаємо мітку далі в зйомку
const fromAdmin = params.get("from") === "admin";

// ВИПРАВЛЕНО: не беремо publicDb напряму на першому рядку,
// бо файл може запуститись раніше за public-supabase.js і впасти.
// Беремо тільки клієнт, в якого реально є .from()
function getDb() {
  const candidates = [
    window.publicDb,
    window.supabaseClient,
    window.publicSupabase,
    window.db,
  ];
  for (const c of candidates) {
    if (c && typeof c.from === "function") return c;
  }
  return null;
}

// ВИПРАВЛЕНО: приводимо все до одного вигляду,
// щоб love-story = lovestory = Love Story, а individual = індивідуальні
function norm(v) {
  return String(v || "").toLowerCase().replace(/[\s_-]+/g, "");
}

function isSameCategory(a, b) {
  const na = norm(a);
  const nb = norm(b);
  if (na === nb) return true;
  // українські варіанти індивідуальних
  if (na.startsWith("індивідуальн") && nb.startsWith("індивідуальн")) return true;
  if ((na === "individual" || na === "individualni") && nb.startsWith("індивідуальн")) return true;
  if ((nb === "individual" || nb === "individualni") && na.startsWith("індивідуальн")) return true;
  return false;
}

function fallbackTitle(s) {
  if (norm(s) === "lovestory") return "Love Story";
  if (norm(s) === "individual" || norm(s).startsWith("індивідуальн")) return "Індивідуальна зйомка";
  return s;
}

async function loadCategory() {
  if (!slug) {
    if (titleEl) titleEl.textContent = "Категорію не вказано";
    if (listEl) listEl.textContent = "";
    return;
  }

  if (!listEl) return;

  try {
    const db = getDb();
    if (!db) {
      listEl.textContent = "Не вдалося підключитися до бази.";
      return;
    }

    // 1. Назва категорії — з таблиці categories, щоб редагування в адмінці підтягувалось сюди
    let title = fallbackTitle(slug);
    try {
      const catRes = await db.from("categories").select("*").maybeSingle ? null : null;
      // Беремо всі категорії і шукаємо м'яко, а не .eq("slug", slug)
      const allCats = await db.from("categories").select("slug, title");
      const found = (allCats.data || []).find((c) => isSameCategory(c.slug, slug));
      if (found && found.title) title = found.title;
    } catch (e) {}

    if (titleEl) titleEl.textContent = title;
    document.title = "daria.narrative — " + title;

    // 2. Зйомки тільки цієї категорії — беремо всі published і фільтруємо м'яко
    const { data, error } = await db
      .from("photoshoots")
      .select("*")
      .eq("status", "published")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      listEl.textContent = "Не вдалося завантажити: " + error.message;
      return;
    }

    const filtered = (data || []).filter((s) => isSameCategory(s.category, slug));

    listEl.innerHTML = "";
    if (emptyEl) emptyEl.classList.add("hidden");
    if (!filtered.length) {
      if (emptyEl) emptyEl.classList.remove("hidden");
      return;
    }

    filtered.forEach((item) => {
      const cover = item.cover_url || (Array.isArray(item.images) && item.images[0]) || "";

      const a = document.createElement("a");
      // НОВЕ: from=admin передаємо далі, щоб кнопка повернення лишилась і в зйомці
      a.href = `series.html?id=${item.id}` + (fromAdmin ? "&from=admin" : "");
      a.className = "portfolio-link";

      const card = document.createElement("div");
      card.className = "portfolio-card";

      const wrapper = document.createElement("div");
      wrapper.className = "portfolio-image-wrapper";

      const img = document.createElement("img");
      img.src = cover;
      img.alt = item.title || "";
      img.loading = "lazy";
      img.onerror = () => { img.style.display = "none"; };

      const cardTitle = document.createElement("h2");
      cardTitle.className = "portfolio-card-title";
      cardTitle.textContent = item.title || "";

      const subtitle = document.createElement("p");
      subtitle.className = "portfolio-subtitle";
      subtitle.textContent = "Клік, щоб побачити більше";

      wrapper.appendChild(img);
      card.append(wrapper, cardTitle, subtitle);
      a.appendChild(card);
      listEl.appendChild(a);
    });
  } catch (err) {
    if (listEl) listEl.textContent = "Не вдалося завантажити: " + (err && err.message ? err.message : err);
  }
}

loadCategory();