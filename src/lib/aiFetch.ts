import { auth } from '../firebase';

/**
 * Sends an existing AI API request with the Firebase ID token.
 * Waits for Firebase to restore a persisted session before deciding that
 * the visitor is signed out. Existing URLs, payloads and response contracts
 * remain unchanged.
 */
export async function aiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  await auth.authStateReady();
  let user = auth.currentUser;
  if (!user) {
    throw new Error('AUTH_REQUIRED');
  }

  let idToken = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${idToken}`);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }

  let response = await fetch(input, { ...init, headers });
  // Refresh once if the token expired between retrieval and API verification.
  if (response.status === 401) {
    user = auth.currentUser;
    if (user) {
      idToken = await user.getIdToken(true);
      headers.set('Authorization', `Bearer ${idToken}`);
      response = await fetch(input, { ...init, headers });
    }
  }
  return response;
}
