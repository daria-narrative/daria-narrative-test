const db = supabaseClient;

const loadingEl = document.getElementById("series-loading");
const contentEl = document.getElementById("series-content");
const errorEl = document.getElementById("series-error");
const titleEl = document.getElementById("series-title");
const categoryEl = document.getElementById("series-category");
const galleryEl = document.getElementById("series-gallery");
const backLink = document.getElementById("back-link");

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const btnClose = document.getElementById("lightbox-close");
const btnPrev = document.getElementById("lightbox-prev");
const btnNext = document.getElementById("lightbox-next");

let images = [];
let currentIndex = 0;

function categoryLabel(category) {
  return category === "lovestory" ? "Love Story" : "Індивідуальна зйомка";
}

function backUrl(category) {
  return category === "individual" ? "individual.html" : "lovestory.html";
}

function openLightbox(index) {
  currentIndex = index;
  lightboxImg.src = images[currentIndex];
  lightbox.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  lightbox.classList.add("hidden");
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
  if (lightbox.classList.contains("hidden")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") showNext(-1);
  if (e.key === "ArrowRight") showNext(1);
});

async function loadSeries() {
  const id = new URLSearchParams(window.location.search).get("id");
  if (!id) {
    loadingEl.classList.add("hidden");
    errorEl.classList.remove("hidden");
    return;
  }

  const { data, error } = await db
    .from("photoshoots")
    .select("*")
    .eq("id", id)
    .eq("status", "published")
    .single();

  if (error || !data) {
    loadingEl.classList.add("hidden");
    errorEl.classList.remove("hidden");
    return;
  }

  document.title = `${data.title} — daria.narrative`;
  titleEl.textContent = data.title;
  categoryEl.textContent = categoryLabel(data.category);
  backLink.href = backUrl(data.category);
  backLink.textContent = `← Назад до ${categoryLabel(data.category)}`;

  images = [];
  if (data.cover_url) images.push(data.cover_url);
  if (Array.isArray(data.images)) images.push(...data.images);

  galleryEl.innerHTML = "";
  images.forEach((url, index) => {
    const img = document.createElement("img");
    img.src = url;
    img.alt = `${data.title} — фото ${index + 1}`;
    img.loading = "lazy";
    img.addEventListener("click", () => openLightbox(index));
    galleryEl.appendChild(img);
  });

  loadingEl.classList.add("hidden");
  contentEl.classList.remove("hidden");
}

loadSeries();