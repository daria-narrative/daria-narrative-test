document.addEventListener("DOMContentLoaded", () => {
  const nav = document.getElementById("admin-nav");
  if (!nav) return;

  nav.innerHTML = `
    <a href="admin.html">Панель</a>
    <a href="admin-gallery.html">Галерея</a>
    <a href="admin-upload.html">Завантажити</a>
    <a href="admin-analytics.html">Аналітика</a>
    <a href="admin-settings.html">Налаштування</a>
    <button onclick="adminLogout()">Вийти</button>
  `;
});