// Vite variables are public; never permit a service-role credential here.
export function publicSupabaseConfig(url, key) {
  const endpoint = typeof url === 'string' ? url.trim() : '';
  const credential = typeof key === 'string' ? key.trim() : '';
  let parsed;
  try { parsed = new URL(endpoint); } catch { throw new Error('Configure VITE_SUPABASE_URL'); }
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(parsed.hostname))) {
    throw new Error('Supabase URL must use HTTPS except for local development');
  }
  if (credential.startsWith('sb_publishable_') && credential.length > 'sb_publishable_'.length) return { url: endpoint, key: credential };
  try {
    const segments = credential.split('.');
    if (segments.length !== 3) throw Error('invalid key');
    const payload = JSON.parse(atob(segments[1].replace(/-/g,'+').replace(/_/g,'/')));
    if (payload.role === 'anon') return { url: endpoint, key: credential };
  } catch { /* Invalid or privileged key. */ }
  throw new Error('Configure a public Supabase anon or publishable key; never use service-role credentials in the browser');
}
