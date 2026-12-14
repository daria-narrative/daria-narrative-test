// Публічний клієнт для тестової копії — тільки читання published.
const PUBLIC_SUPABASE_URL = "https://swnkcmzzyadddfxvtqvg.supabase.co";
const PUBLIC_SUPABASE_KEY = "sb_publishable_bAXJ1bW5OVohARZqSjAr3A_zqGOmhaG";

const publicDb = window.supabase.createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_KEY);

// ВИПРАВЛЕНО: const сам по собі не стає window.publicDb,
// тому прив'язуємо клієнта до window вручну — під усіма іменами,
// які шукає series.js
window.publicDb = publicDb;
window.supabaseClient = publicDb;
window.publicSupabase = publicDb;
window.db = publicDb;