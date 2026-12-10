// Публічний клієнт для тестової копії — тільки читання published.
const PUBLIC_SUPABASE_URL = "https://swnkcmzzyadddfxvtqvg.supabase.co";
const PUBLIC_SUPABASE_KEY = "sb_publishable_bAXJ1bW5OVohARZqSjAr3A_zqGOmhaG";

const publicDb = window.supabase.createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_KEY);