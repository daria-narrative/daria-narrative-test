// individual.js — Індивідуальні зйомки, динамічно з Supabase

const listEl = document.getElementById("series-list");
const emptyEl = document.getElementById("series-empty");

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

// Категорія в базі може бути записана по-різному:
// individual, individualni, індивідуальні, Індивідуальна зйомка
function isIndividualCategory(v) {
  const norm = String(v || "").toLowerCase().replace(/[\s_-]+/g, "");
  if (norm === "individual" || norm === "individualni") return true;
  // українські варіанти: індивідуальні, індивідуальна, індивідуальназйомка...
  if (norm.startsWith("індивідуальн")) return true;
  return false;
}

async function loadSeries() {
  if (!listEl) return;

  try {
    const db = getDb();
    if (!db) {
      listEl.textContent = "Не вдалося підключитися до бази.";
      return;
    }

    // ВИПРАВЛЕНО: беремо всі опубліковані, а фільтруємо в коді,
    // щоб не втратити зйомки через різне написання категорії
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

    const filtered = (data || []).filter((s) => isIndividualCategory(s.category));

    listEl.innerHTML = "";
    if (emptyEl) emptyEl.classList.add("hidden");
    if (!filtered.length) {
      if (emptyEl) emptyEl.classList.remove("hidden");
      return;
    }

    filtered.forEach((item) => {
      const cover = item.cover_url || (Array.isArray(item.images) && item.images[0]) || "";

      const a = document.createElement("a");
      a.href = `series.html?id=${item.id}`;
      a.className = "portfolio-link";

      const card = document.createElement("div");
      card.className = "portfolio-card";

      const wrapper = document.createElement("div");
      wrapper.className = "portfolio-image-wrapper";

      const img = document.createElement("img");
      img.src = cover;
      img.alt = item.title || "";
      img.loading = "lazy";
      // Щоб не було битої іконки, якщо обкладинки нема
      img.onerror = () => { img.style.display = "none"; };

      const title = document.createElement("h2");
      title.className = "portfolio-card-title";
      title.textContent = item.title || "";

      const subtitle = document.createElement("p");
      subtitle.className = "portfolio-subtitle";
      subtitle.textContent = "Клік, щоб побачити більше";

      wrapper.appendChild(img);
      card.append(wrapper, title, subtitle);
      a.appendChild(card);
      listEl.appendChild(a);
    });
  } catch (err) {
    listEl.textContent = "Не вдалося завантажити: " + (err && err.message ? err.message : err);
  }
}

loadSeries();