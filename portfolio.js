// portfolio.js — Портфоліо, категорії динамічно з Supabase

const listEl = document.getElementById("category-list");
const emptyEl = document.getElementById("category-empty");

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

// ВИПРАВЛЕНО: всі категорії ведуть на одну універсальну сторінку.
// Більше ніяких lovestory.html / individual.html — через них і було
// «натискаю на зимову, а відкриває Індивідуальні»
function categoryLink(slug) {
  return `category.html?category=${encodeURIComponent(slug || "")}`;
}

function prettyTitle(cat) {
  if (cat.title) return cat.title;
  if (cat.slug === "lovestory" || cat.slug === "love-story") return "Love Story";
  if (cat.slug === "individual") return "Індивідуальна зйомка";
  return cat.slug || "";
}

async function loadCategories() {
  if (!listEl) return;

  try {
    const db = getDb();
    if (!db) {
      listEl.innerHTML = "<p>Не вдалося підключитися до бази.</p>";
      if (emptyEl) emptyEl.classList.remove("hidden");
      return;
    }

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
            title: s.category === "lovestory" || s.category === "love-story" ? "Love Story" : s.category === "individual" ? "Індивідуальна зйомка" : s.category,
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
      const title = prettyTitle(cat);

      const a = document.createElement("a");
      a.href = categoryLink(cat.slug);
      a.className = "portfolio-link";

      const card = document.createElement("div");
      card.className = "portfolio-card";

      const wrapper = document.createElement("div");
      wrapper.className = "portfolio-image-wrapper";

      const img = document.createElement("img");
      img.src = cover;
      img.alt = title;
      img.loading = "lazy";
      // Щоб не було битої іконки, як було в «Мотоцикли» — ховаємо img, якщо фото нема
      img.onerror = () => { img.style.display = "none"; };

      const titleEl = document.createElement("h2");
      titleEl.className = "portfolio-card-title";
      titleEl.textContent = title;

      const subtitle = document.createElement("p");
      subtitle.className = "portfolio-subtitle";
      subtitle.textContent = "Переглянути серії";

      wrapper.appendChild(img);
      card.append(wrapper, titleEl, subtitle);
      a.appendChild(card);
      listEl.appendChild(a);
    });
  } catch (err) {
    if (listEl) listEl.innerHTML = "<p>Не вдалося завантажити: " + (err && err.message ? err.message : err) + "</p>";
  }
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