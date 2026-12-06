const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export async function requestAuth(endpoint, body, signal) {
  const response = await fetch(apiBase + '/auth/' + endpoint, {
    credentials: 'include',
    signal,
    ...(body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });

  if (response.status === 204) return null;

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    throw new Error(payload?.message || 'No se pudo contactar con el servicio de acceso.');
  }
  return payload.user;
}
