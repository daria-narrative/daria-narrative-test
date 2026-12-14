const loadingEl = document.getElementById("series-loading");
const errorEl = document.getElementById("series-error");
const feedEl = document.getElementById("photo-feed");

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const btnClose = document.getElementById("lightboxClose");
const btnPrev = document.getElementById("lightboxPrev");
const btnNext = document.getElementById("lightboxNext");

let images = [];
let currentIndex = 0;

// ВИПРАВЛЕНО: window.supabase — це БІБЛІОТЕКА, в неї немає .from().
// Беремо тільки той об'єкт, в якого .from — реально функція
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

function hideLoading() {
  if (loadingEl) loadingEl.style.display = "none";
}

function showError(text) {
  hideLoading();
  if (errorEl) {
    if (text) errorEl.textContent = text;
    // ВИПРАВЛЕНО: знімаємо hidden, бо в CSS там !important і помилку не було видно
    errorEl.classList.remove("hidden");
    errorEl.style.display = "block";
  }
  if (feedEl) feedEl.innerHTML = "";
}

function openLightbox(index) {
  if (!images.length || !lightbox || !lightboxImg) return;
  currentIndex = index;
  lightboxImg.src = images[currentIndex];
  lightbox.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  if (!lightbox) return;
  lightbox.classList.remove("active");
  document.body.style.overflow = "";
}

function showNext(step) {
  if (!images.length || !lightboxImg) return;
  currentIndex = (currentIndex + step + images.length) % images.length;
  lightboxImg.src = images[currentIndex];
}

if (btnClose) btnClose.addEventListener("click", closeLightbox);
if (btnPrev) btnPrev.addEventListener("click", (e) => { e.stopPropagation(); showNext(-1); });
if (btnNext) btnNext.addEventListener("click", (e) => { e.stopPropagation(); showNext(1); });
if (lightbox) lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener("keydown", (e) => {
  if (!lightbox || !lightbox.classList.contains("active")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") showNext(-1);
  if (e.key === "ArrowRight") showNext(1);
});

async function loadSeries() {
  try {
    if (errorEl) errorEl.style.display = "none";

    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
      showError("Зйомку не знайдено: немає id в посиланні.");
      return;
    }

    const db = getDb();
    if (!db) {
      showError("Не вдалося підключитися до бази. В public-supabase.js клієнт не створений.");
      return;
    }

    // 1. Спочатку пробуємо опубліковану, як і було
    let res = await db
      .from("photoshoots")
      .select("*")
      .eq("id", id)
      .eq("status", "published")
      .maybeSingle();

    // 2. Якщо не знайшли як published — пробуємо без фільтру статусу.
    // Це рятує Перегляд чернетки з адмінки і випадок, коли id в базі число, а в посиланні рядок
    if ((!res || res.error || !res.data) && !isNaN(Number(id))) {
      const res2 = await db
        .from("photoshoots")
        .select("*")
        .eq("id", Number(id))
        .maybeSingle();
      if (res2 && !res2.error && res2.data) res = res2;
    }
    if (!res || !res.data) {
      const res3 = await db
        .from("photoshoots")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (res3 && !res3.error && res3.data) res = res3;
    }

    if (!res || res.error || !res.data) {
      showError("Зйомку не знайдено або вона ще не опублікована.");
      return;
    }

    const data = res.data;
    document.title = `daria.narrative — ${data.title}`;

    // Тільки фото з галереї. Обкладинка більше не додається сюди автоматично —
    // вона лишається тільки на картці серії в lovestory.html / individual.html
    images = [];
    if (Array.isArray(data.images)) images.push(...data.images);

    if (feedEl) {
      feedEl.innerHTML = "";
      images.forEach((url, index) => {
        if (!url) return;
        const item = document.createElement("div");
        item.className = "photo-item";

        const img = document.createElement("img");
        img.src = url;
        img.alt = `${data.title} — фото ${index + 1}`;
        img.loading = "lazy";
        img.addEventListener("click", () => openLightbox(index));

        item.appendChild(img);
        feedEl.appendChild(item);
      });
      if (!images.length) {
        feedEl.innerHTML = "<p>У цій зйомці поки немає фото.</p>";
      }
    }

    // Галерея завантажилася — ховаємо "Завантаження..."
    hideLoading();
    if (errorEl) errorEl.style.display = "none";
  } catch (err) {
    // Будь-яка помилка більше не лишає вічне "Завантаження..."
    showError("Не вдалося завантажити: " + (err && err.message ? err.message : err));
  }
}

loadSeries();