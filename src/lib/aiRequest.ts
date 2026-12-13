import { auth } from '../firebase';

/**
 * Returns headers for authenticated AI API calls.
 * The ID token is refreshed by Firebase when needed and is never persisted by this helper.
 */
export async function getAuthenticatedAIHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('AUTH_REQUIRED');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}
