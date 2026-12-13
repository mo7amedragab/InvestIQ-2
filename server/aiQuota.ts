import { createSign, createVerify, createPublicKey } from 'node:crypto';
import type { RequestHandler } from 'express';

const FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID || 'gen-lang-client-0517622461';
const FIRESTORE_DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID ||
  'ai-studio-remixremixinvest-666e9589-7303-4f17-9f03-77186ee50318';
const FIREBASE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const EGYPT_TIME_ZONE = 'Africa/Cairo';
const FREE_DAILY_LIMIT = 20;
const PREMIUM_DAILY_LIMIT = 100;

type FirebaseClaims = {
  sub?: string;
  aud?: string;
  iss?: string;
  exp?: number;
  iat?: number;
  email?: string;
  email_verified?: boolean;
  premium?: boolean;
};

type ServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
};

type Jwk = {
  kid?: string;
  [key: string]: unknown;
};

let jwksCache: { expiresAt: number; keys: Jwk[] } | null = null;
let googleAccessToken: { value: string; expiresAt: number } | null = null;

function base64Url(value: string | Buffer): string {
  return Buffer.from(value).toString('base64url');
}

function egyptDayKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: EGYPT_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function nextEgyptMidnight(now = new Date()): string {
  const today = egyptDayKey(now);
  const [year, month, day] = today.split('-').map(Number);
  const nextDay = new Date(Date.UTC(year, month - 1, day + 1, 12));
  const target = `${nextDay.getUTCFullYear()}-${String(nextDay.getUTCMonth() + 1).padStart(2, '0')}-${String(nextDay.getUTCDate()).padStart(2, '0')}`;

  let low = now.getTime();
  let high = low + 36 * 60 * 60 * 1000;
  while (high - low > 1000) {
    const middle = Math.floor((low + high) / 2);
    if (egyptDayKey(new Date(middle)) >= target) high = middle;
    else low = middle;
  }
  return new Date(high).toISOString();
}

async function getFirebaseJwks(): Promise<Jwk[]> {
  if (jwksCache && jwksCache.expiresAt > Date.now()) return jwksCache.keys;
  const response = await fetch(FIREBASE_JWKS_URL);
  if (!response.ok) throw new Error('Unable to retrieve Firebase signing keys.');
  const payload = (await response.json()) as { keys?: Jwk[] };
  if (!Array.isArray(payload.keys)) throw new Error('Invalid Firebase signing key response.');
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAge = Number(cacheControl.match(/max-age=(\d+)/)?.[1] || 3600);
  jwksCache = { keys: payload.keys, expiresAt: Date.now() + Math.max(60, maxAge) * 1000 };
  return payload.keys;
}

async function verifyFirebaseIdToken(token: string): Promise<FirebaseClaims> {
  const segments = token.split('.');
  if (segments.length !== 3) throw new Error('Invalid bearer token.');
  const [encodedHeader, encodedPayload, encodedSignature] = segments;
  const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  const claims = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as FirebaseClaims;
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Unsupported Firebase token.');
  const keys = await getFirebaseJwks();
  const jwk = keys.find((key) => key.kid === header.kid);
  if (!jwk) throw new Error('Unknown Firebase signing key.');

  const verifier = createVerify('RSA-SHA256');
  verifier.update(`${encodedHeader}.${encodedPayload}`);
  verifier.end();
  const validSignature = verifier.verify(
    createPublicKey({ key: jwk as JsonWebKey, format: 'jwk' }),
    Buffer.from(encodedSignature, 'base64url')
  );
  const now = Math.floor(Date.now() / 1000);
  if (
    !validSignature ||
    claims.aud !== FIREBASE_PROJECT_ID ||
    claims.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
    typeof claims.sub !== 'string' ||
    claims.sub.length === 0 ||
    typeof claims.exp !== 'number' ||
    claims.exp <= now ||
    typeof claims.iat !== 'number' ||
    claims.iat > now + 60
  ) {
    throw new Error('Firebase token validation failed.');
  }
  return claims;
}

function readServiceAccount(): ServiceAccount {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured.');
  const account = JSON.parse(raw) as ServiceAccount;
  if (
    account.project_id !== FIREBASE_PROJECT_ID ||
    !account.client_email ||
    !account.private_key
  ) {
    throw new Error('Firebase service account configuration is invalid.');
  }
  return account;
}

async function getGoogleAccessToken(account: ServiceAccount): Promise<string> {
  if (googleAccessToken && googleAccessToken.expiresAt > Date.now() + 60_000) {
    return googleAccessToken.value;
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64Url(
    JSON.stringify({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: GOOGLE_TOKEN_URL,
      iat: now,
      exp: now + 3600,
    })
  );
  const unsigned = `${header}.${payload}`;
  const signer = createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const assertion = `${unsigned}.${signer.sign(account.private_key, 'base64url')}`;

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  const result = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!response.ok || !result.access_token) {
    throw new Error('Unable to obtain Firestore service access.');
  }
  googleAccessToken = {
    value: result.access_token,
    expiresAt: Date.now() + Number(result.expires_in || 3600) * 1000,
  };
  return googleAccessToken.value;
}

function firestoreBaseUrl(): string {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_PROJECT_ID
  )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents`;
}

async function firestoreJson(
  url: string,
  accessToken: string,
  method: 'GET' | 'POST',
  body?: unknown
): Promise<{ status: number; data: Record<string, unknown> }> {
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: response.status, data };
}

function firestoreString(document: Record<string, unknown> | null, field: string): string {
  const fields = (document?.fields || {}) as Record<string, { stringValue?: string }>;
  return String(fields[field]?.stringValue || '');
}

function firestoreInteger(document: Record<string, unknown> | null, field: string): number {
  const fields = (document?.fields || {}) as Record<string, { integerValue?: string | number }>;
  return Number(fields[field]?.integerValue || 0);
}

async function reserveDailyMessage(uid: string, premiumClaim: boolean): Promise<{
  allowed: boolean;
  limit: number;
  used: number;
  resetsAt: string;
}> {
  const account = readServiceAccount();
  const accessToken = await getGoogleAccessToken(account);
  // Premium entitlement is server-owned. A client profile or localStorage flag
  // is never trusted. Firebase custom claims may grant premium; otherwise the
  // server checks the admin-managed premiumUsers/{uid} document.
  let premium = premiumClaim;
  if (!premium) {
    const entitlement = await firestoreJson(
      `${firestoreBaseUrl()}/premiumUsers/${encodeURIComponent(uid)}`,
      accessToken,
      'GET'
    );
    if (entitlement.status === 200) {
      const fields = (entitlement.data.fields || {}) as Record<string, { booleanValue?: boolean; stringValue?: string }>;
      premium = fields.active?.booleanValue === true && fields.status?.stringValue === 'active';
    } else if (entitlement.status !== 404) {
      throw new Error('Unable to verify premium entitlement.');
    }
  }
  const limit = premium ? PREMIUM_DAILY_LIMIT : FREE_DAILY_LIMIT;
  const dayKey = egyptDayKey();
  const documentName = `projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/aiUsage/${uid}`;
  const baseUrl = firestoreBaseUrl();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const begin = await firestoreJson(`${baseUrl}:beginTransaction`, accessToken, 'POST', {
      options: { readWrite: {} },
    });
    const transaction = begin.data.transaction;
    if (begin.status < 200 || begin.status >= 300 || typeof transaction !== 'string') {
      throw new Error('Unable to begin AI quota transaction.');
    }

    const read = await firestoreJson(
      `${baseUrl}/aiUsage/${encodeURIComponent(uid)}?transaction=${encodeURIComponent(transaction)}`,
      accessToken,
      'GET'
    );
    let existing: Record<string, unknown> | null = null;
    if (read.status >= 200 && read.status < 300) {
      existing = read.data;
    } else if (read.status !== 404) {
      throw new Error('Unable to read AI quota usage.');
    }

    const previousDay = firestoreString(existing, 'dayKey');
    const usedBefore = previousDay === dayKey ? firestoreInteger(existing, 'count') : 0;
    if (usedBefore >= limit) {
      // Close the read-only transaction explicitly; no quota write is committed.
      await firestoreJson(`${baseUrl}:rollback`, accessToken, 'POST', { transaction });
      return { allowed: false, limit, used: usedBefore, resetsAt: nextEgyptMidnight() };
    }

    const write = {
      update: {
        name: documentName,
        fields: {
          dayKey: { stringValue: dayKey },
          count: { integerValue: String(usedBefore + 1) },
          plan: { stringValue: premium ? 'premium' : 'free' },
          updatedAt: { timestampValue: new Date().toISOString() },
        },
      },
      updateMask: { fieldPaths: ['dayKey', 'count', 'plan', 'updatedAt'] },
      currentDocument: existing?.updateTime
        ? { updateTime: existing.updateTime }
        : { exists: false },
    };
    const committed = await firestoreJson(`${baseUrl}:commit`, accessToken, 'POST', {
      transaction,
      writes: [write],
    });
    if (committed.status >= 200 && committed.status < 300) {
      return {
        allowed: true,
        limit,
        used: usedBefore + 1,
        resetsAt: nextEgyptMidnight(),
      };
    }

    const error = committed.data.error as { status?: string; message?: string } | undefined;
    if (error?.status === 'ABORTED' || committed.status === 409) continue;
    throw new Error('Unable to save AI quota usage.');
  }

  throw new Error('AI quota transaction contention limit reached.');
}

export const aiQuotaMiddleware: RequestHandler = async (req, res, next) => {
  const lang = req.body?.lang === 'en' ? 'en' : 'ar';
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({
      error: 'AUTH_REQUIRED',
      message: lang === 'ar' ? 'سجّل الدخول لتستخدم المساعد الذكي.' : 'Sign in to use the AI assistant.',
    });
    return;
  }

  let claims: FirebaseClaims;
  try {
    claims = await verifyFirebaseIdToken(token);
  } catch {
    res.status(401).json({
      error: 'INVALID_AUTH_TOKEN',
      message: lang === 'ar' ? 'جلسة الدخول غير صالحة. سجّل الدخول مرة تانية.' : 'Your sign-in session is invalid. Please sign in again.',
    });
    return;
  }

  if (claims.email_verified !== true) {
    res.status(403).json({
      error: 'EMAIL_VERIFICATION_REQUIRED',
      message: lang === 'ar' ? 'فعّل بريدك الإلكتروني الأول علشان تستخدم المساعد الذكي.' : 'Verify your email before using the AI assistant.',
    });
    return;
  }

  try {
    const usage = await reserveDailyMessage(claims.sub as string, claims.premium === true);
    if (!usage.allowed) {
      res.status(429).json({
        error: 'AI_DAILY_QUOTA_EXCEEDED',
        message:
          lang === 'ar'
            ? `وصلت للحد اليومي (${usage.limit} رسالة). رصيدك هيتجدد الساعة 12 منتصف الليل بتوقيت مصر.`
            : `You have reached your daily limit of ${usage.limit} messages. Your quota resets at midnight Egypt time.`,
        quota: {
          limit: usage.limit,
          used: usage.used,
          remaining: 0,
          resetsAt: usage.resetsAt,
          timeZone: EGYPT_TIME_ZONE,
        },
      });
      return;
    }
    res.setHeader('X-AI-Quota-Limit', String(usage.limit));
    res.setHeader('X-AI-Quota-Remaining', String(Math.max(0, usage.limit - usage.used)));
    res.setHeader('X-AI-Quota-Reset', usage.resetsAt);
    next();
  } catch {
    res.status(503).json({
      error: 'AI_QUOTA_SERVICE_UNAVAILABLE',
      message:
        lang === 'ar'
          ? 'خدمة حماية الاستخدام غير جاهزة حاليًا. لم يتم إرسال طلبك إلى الذكاء الاصطناعي؛ حاول لاحقًا.'
          : 'AI usage protection is not configured or temporarily unavailable. Your request was not sent to the AI service.',
    });
  }
};
