const db = publicDb;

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

function openLightbox(index) {
  currentIndex = index;
  lightboxImg.src = images[currentIndex];
  lightbox.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  lightbox.classList.remove("active");
  document.body.style.overflow = "";
}

function showNext(step) {
  if (!images.length) return;
  currentIndex = (currentIndex + step + images.length) % images.length;
  lightboxImg.src = images[currentIndex];
}

btnClose.addEventListener("click", closeLightbox);
btnPrev.addEventListener("click", (e) => { e.stopPropagation(); showNext(-1); });
btnNext.addEventListener("click", (e) => { e.stopPropagation(); showNext(1); });
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener("keydown", (e) => {
  if (!lightbox.classList.contains("active")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") showNext(-1);
  if (e.key === "ArrowRight") showNext(1);
});

async function loadSeries() {
  // На старті ховаємо помилку одразу, щоб вона не мигала
  errorEl.style.display = "none";

  const id = new URLSearchParams(window.location.search).get("id");
  if (!id) {
    loadingEl.style.display = "none";
    errorEl.style.display = "block";
    return;
  }

  const { data, error } = await db
    .from("photoshoots")
    .select("*")
    .eq("id", id)
    .eq("status", "published")
    .single();

  if (error || !data) {
    loadingEl.style.display = "none";
    errorEl.style.display = "block";
    return;
  }

  document.title = `daria.narrative — ${data.title}`;

  // Тільки фото з галереї. Обкладинка більше не додається сюди автоматично —
  // вона лишається тільки на картці серії в lovestory.html / individual.html
  images = [];
  if (Array.isArray(data.images)) images.push(...data.images);

  feedEl.innerHTML = "";
  images.forEach((url, index) => {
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

  // Галерея завантажилася — ховаємо "Завантаження..."
  loadingEl.style.display = "none";
  errorEl.style.display = "none";
}

loadSeries();