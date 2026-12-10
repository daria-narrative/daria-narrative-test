// Якщо не залогінений — на головну адмінку з формою входу
async function requireAdmin() {
  const { data } = await supabaseClient.auth.getSession();
  if (!data.session) {
    window.location.href = "admin.html";
    return null;
  }
  return data.session;
}

// Вихід
async function adminLogout() {
  await supabaseClient.auth.signOut();
  window.location.href = "admin.html";
}