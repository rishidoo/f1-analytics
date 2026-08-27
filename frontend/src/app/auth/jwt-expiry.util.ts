// Decodes a JWT's payload to read its `exp` claim — a client-side
// convenience check only ("does this look expired to me right now"), not a
// security boundary. We never verify the signature here; the backend does
// that independently on every request, and a tampered-but-unexpired token
// would simply get rejected there with a 401. This just lets the frontend
// proactively clear a stale session at startup instead of waiting for that
// first round trip to fail.
export function isJwtExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  // If we can't read an exp claim at all, treat the token as unusable
  // rather than assuming it's still valid.
  if (!payload || typeof payload.exp !== 'number') {
    return true;
  }
  return Date.now() >= payload.exp * 1000;
}

function decodeJwtPayload(token: string): { exp?: number } | null {
  const segment = token.split('.')[1];
  if (!segment) {
    return null;
  }
  try {
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}
