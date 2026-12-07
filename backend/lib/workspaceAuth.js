// This is an operator allowlist, not a multi-tenant authorization model.
export async function authorizeWorkspace(token, allowedIds, getUser) {
  if (typeof token !== 'string' || !token || token.length > 8192) return 401;
  const allowed = new Set(String(allowedIds || '').split(',').map(id => id.trim()).filter(Boolean));
  if (!allowed.size) return 503;
  try {
    const { data, error } = await getUser(token);
    if (error || !data?.user?.id) return 401;
    return allowed.has(data.user.id) ? 200 : 403;
  } catch {
    return 503;
  }
}

// Keep third-party callbacks functional; their signature validation is separate.
export function isPublicApiRequest(method, path) {
  return (method === 'GET' && path === '/channels/webhook/whatsapp') ||
    (method === 'POST' && /^\/channels\/webhook\/(whatsapp|telegram|discord|slack)\/?$/.test(path)) ||
    (method === 'GET' && /^\/features\/track\/(open|click)\/[^/]+\/?$/.test(path));
}
