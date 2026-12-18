// Reads the session Amplify keeps in localStorage. Shared by the Angular services and the
// standalone waiting room page, which does not run Amplify.

/** Prefix of the signed-in user's keys (`CognitoIdentityServiceProvider.{clientId}.{user}`), or null. */
export function amplifyKeyPrefix(clientId: string | null | undefined): string | null {
  if (!clientId) return null;
  const prefix = `CognitoIdentityServiceProvider.${clientId}`;
  const lastUser = localStorage.getItem(`${prefix}.LastAuthUser`);
  if (!lastUser || lastUser === 'username') return null;
  return `${prefix}.${lastUser}`;
}

/** JWT payload, or null when unreadable (no signature check needed). */
export function tokenPayload(token: string): Record<string, unknown> | null {
  try {
    return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
  } catch {
    return null;
  }
}

/** Amplify's clockDrift: server minus device ms, the same sign as a server-time offset. Null when unset. */
export function clockDriftMs(keyPrefix: string | null): number | null {
  const stored = keyPrefix ? localStorage.getItem(`${keyPrefix}.clockDrift`) : null;
  if (stored === null) return null;
  const drift = Number(stored);
  return isFinite(drift) ? drift : null;
}
