const db = publicDb;
const listEl = document.getElementById("series-list");
const emptyEl = document.getElementById("series-empty");
const titleEl = document.getElementById("category-title");

const params = new URLSearchParams(window.location.search);
const slug = params.get("category") || "";

async function loadCategory() {
  if (!slug) {
    if (titleEl) titleEl.textContent = "Категорію не вказано";
    if (listEl) listEl.textContent = "";
    return;
  }

  // 1. Назва категорії — з таблиці categories, щоб редагування в адмінці підтягувалось сюди
  let title = slug;
  try {
    const catRes = await db.from("categories").select("title").eq("slug", slug).maybeSingle();
    if (catRes.data && catRes.data.title) title = catRes.data.title;
    else if (slug === "lovestory") title = "Love Story";
    else if (slug === "individual") title = "Індивідуальна зйомка";
  } catch (e) {}

  if (titleEl) titleEl.textContent = title;
  document.title = "daria.narrative — " + title;

  // 2. Зйомки тільки цієї категорії
  const { data, error } = await db
    .from("photoshoots")
    .select("*")
    .eq("category", slug)
    .eq("status", "published")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    listEl.textContent = "Не вдалося завантажити: " + error.message;
    return;
  }

  listEl.innerHTML = "";
  emptyEl.classList.add("hidden");
  if (!data || data.length === 0) {
    emptyEl.classList.remove("hidden");
    return;
  }

  data.forEach((item) => {
    const a = document.createElement("a");
    a.href = `series.html?id=${item.id}`;
    a.className = "portfolio-link";

    const card = document.createElement("div");
    card.className = "portfolio-card";

    const wrapper = document.createElement("div");
    wrapper.className = "portfolio-image-wrapper";

    const img = document.createElement("img");
    img.src = item.cover_url;
    img.alt = item.title;
    img.loading = "lazy";

    const cardTitle = document.createElement("h2");
    cardTitle.className = "portfolio-card-title";
    cardTitle.textContent = item.title;

    const subtitle = document.createElement("p");
    subtitle.className = "portfolio-subtitle";
    subtitle.textContent = "Клік, щоб побачити більше";

    wrapper.appendChild(img);
    card.append(wrapper, cardTitle, subtitle);
    a.appendChild(card);
    listEl.appendChild(a);
  });
}

loadCategory();