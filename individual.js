const db = publicDb;
const listEl = document.getElementById("series-list");
const emptyEl = document.getElementById("series-empty");

async function loadSeries() {
  const { data, error } = await db
    .from("photoshoots")
    .select("*")
    .eq("category", "individual")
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

    const title = document.createElement("h2");
    title.className = "portfolio-card-title";
    title.textContent = item.title;

    const subtitle = document.createElement("p");
    subtitle.className = "portfolio-subtitle";
    subtitle.textContent = "Клік, щоб побачити більше";

    wrapper.appendChild(img);
    card.append(wrapper, title, subtitle);
    a.appendChild(card);
    listEl.appendChild(a);
  });
}

loadSeries();