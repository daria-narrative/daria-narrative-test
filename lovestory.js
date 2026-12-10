const grid = document.getElementById("lovestory-grid");
async function loadLovestory() {
  const { data, error } = await publicDb.from("photoshoots").select("*").eq("category", "lovestory").eq("status", "published").order("created_at", { ascending: false });
  if (error) { grid.innerHTML = "<p style='text-align:center;'>Не вдалося завантажити фотосесії.</p>"; return; }
  grid.innerHTML = "";
  if (!data || data.length === 0) { grid.innerHTML = "<p style='text-align:center;'>Поки що немає фотосесій.</p>"; return; }
  data.forEach((item) => {
    const link = document.createElement("a"); link.href = `series.html?id=${item.id}`; link.className = "portfolio-link";
    const card = document.createElement("div"); card.className = "portfolio-card";
    const wrapper = document.createElement("div"); wrapper.className = "portfolio-image-wrapper";
    const img = document.createElement("img"); img.src = item.cover_url; img.alt = item.title; img.loading = "lazy";
    const title = document.createElement("h2"); title.className = "portfolio-card-title"; title.textContent = item.title;
    const sub = document.createElement("p"); sub.className = "portfolio-subtitle"; sub.textContent = "Клік, щоб побачити більше";
    wrapper.appendChild(img); card.append(wrapper, title, sub); link.appendChild(card); grid.appendChild(link);
  });
}
loadLovestory();