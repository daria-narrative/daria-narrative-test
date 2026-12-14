const db = publicDb;
const listEl = document.getElementById("category-list");
const emptyEl = document.getElementById("category-empty");

// Куди веде картка категорії
function categoryLink(slug) {
  if (slug === "lovestory") return "lovestory.html";
  if (slug === "individual") return "individual.html";
  return `category.html?category=${encodeURIComponent(slug)}`;
}

async function loadCategories() {
  if (!listEl) return;

  // 1. Категорії з таблиці categories — це головне джерело назв і фото
  const { data: cats, error: catsError } = await db
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  // 2. Обкладинки зйомок — запасне фото, якщо в категорії ще нема свого
  const { data: shoots } = await db
    .from("photoshoots")
    .select("category, cover_url")
    .eq("status", "published")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  const coverByCategory = {};
  (shoots || []).forEach((s) => {
    if (s.category && s.cover_url && !coverByCategory[s.category]) {
      coverByCategory[s.category] = s.cover_url;
    }
  });

  let categories = [];
  if (!catsError && cats && cats.length > 0) {
    categories = cats;
  } else {
    // Fallback: якщо таблиці categories ще нема — збираємо категорії зі зйомок
    const seen = {};
    (shoots || []).forEach((s) => {
      if (s.category && !seen[s.category]) {
        seen[s.category] = true;
        categories.push({
          slug: s.category,
          title: s.category === "lovestory" ? "Love Story" : s.category === "individual" ? "Індивідуальна зйомка" : s.category,
          cover_url: coverByCategory[s.category] || "",
        });
      }
    });
  }

  if (!categories.length) {
    listEl.innerHTML = "";
    if (emptyEl) emptyEl.classList.remove("hidden");
    return;
  }

  listEl.innerHTML = "";
  if (emptyEl) emptyEl.classList.add("hidden");

  categories.forEach((cat) => {
    const cover = cat.cover_url || coverByCategory[cat.slug] || "";

    const a = document.createElement("a");
    a.href = categoryLink(cat.slug);
    a.className = "portfolio-link";

    const card = document.createElement("div");
    card.className = "portfolio-card";

    const wrapper = document.createElement("div");
    wrapper.className = "portfolio-image-wrapper";

    const img = document.createElement("img");
    img.src = cover;
    img.alt = cat.title;
    img.loading = "lazy";

    const title = document.createElement("h2");
    title.className = "portfolio-card-title";
    title.textContent = cat.title;

    const subtitle = document.createElement("p");
    subtitle.className = "portfolio-subtitle";
    subtitle.textContent = "Переглянути серії";

    wrapper.appendChild(img);
    card.append(wrapper, title, subtitle);
    a.appendChild(card);
    listEl.appendChild(a);
  });
}

// Меню / скрол вгору — лишаємо як було, якщо portfolio.js це робив
document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.getElementById("menuToggle");
  const navOverlay = document.getElementById("navOverlay");
  const closeMenu = document.getElementById("closeMenu");
  const scrollTop = document.getElementById("scrollTop");

  if (menuToggle && navOverlay) {
    menuToggle.addEventListener("click", () => navOverlay.classList.add("open"));
  }
  if (closeMenu && navOverlay) {
    closeMenu.addEventListener("click", () => navOverlay.classList.remove("open"));
  }
  if (scrollTop) {
    scrollTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }
});

loadCategories();