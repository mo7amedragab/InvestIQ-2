# ZERRONM AI Daily Quota Protection

## Enforced policy

- Free verified Firebase accounts: **20 AI requests per Egypt calendar day**.
- Premium verified Firebase accounts: **100 AI requests per Egypt calendar day**.
- The daily window is calculated with the IANA time zone `Africa/Cairo`; it resets at local midnight, including Egypt daylight-saving changes.
- All five existing `POST /api/ai/*` routes are protected. Their paths, request bodies, and successful response shapes are unchanged.
- `GET /api/ai/status` and `GET /api/health` remain public and do not call Gemini.

## Required Vercel environment variables

Configure these as server-side environment variables for every environment that should serve protected AI requests:

- `FIREBASE_SERVICE_ACCOUNT_JSON`: the complete JSON service-account credential for the same Firebase project. The service account needs permission to read/write Firestore documents and create OAuth access tokens (for example, the Firestore service-agent / Datastore User permissions appropriate to the project).
- `FIREBASE_PROJECT_ID`: `gen-lang-client-0517622461` (optional; this is the current project default in code).
- `FIRESTORE_DATABASE_ID`: `ai-studio-remixremixinvest-666e9589-7303-4f17-9f03-77186ee50318` (optional; this is the current database default in code).

Never put the service-account JSON in the repository, frontend variables, or a client-side config file. The existing `GEMINI_API_KEY` remains server-side as before.

If the service-account secret is absent or invalid, protected AI requests fail closed with HTTP 503 and are not forwarded to Gemini. The health/status endpoints remain available.

## Granting Premium access

Premium is never inferred from `localStorage`, `investorTier`, or a user-editable profile field.

A trusted administrator may grant Premium in the Firebase Console by creating a document in the configured Firestore database:

Collection: `premiumUsers`

Document ID: the exact Firebase Authentication UID.

Fields:
- `active`: boolean `true`
- `status`: string `"active"`

To revoke Premium, set `active` to `false` or `status` to a value other than `"active"`. Alternatively, a trusted backend may issue the Firebase custom claim `premium: true`; the server accepts that signed claim too.

Client Firestore rules should not permit ordinary users to create or modify `premiumUsers`. The current default-deny rules already deny client writes unless a more specific match is added.

## Usage records

The server writes only aggregate counters to `aiUsage/{uid}`:
- `dayKey`: Egypt-local date (`YYYY-MM-DD`)
- `count`: requests reserved for that date
- `plan`: `free` or `premium`
- `updatedAt`: server timestamp

Quota increments use Firestore transactions, so concurrent requests cannot overspend the same daily allowance. The quota is reserved before the AI handler runs; therefore a request that reaches a protected route consumes one message even if Gemini later returns an upstream error. No prompt or conversation text is stored in the quota record.

Responses include `X-AI-Quota-Limit`, `X-AI-Quota-Remaining`, and `X-AI-Quota-Reset` headers when a request is accepted. When exhausted, the API returns HTTP 429 with `error: "AI_DAILY_QUOTA_EXCEEDED"` and a `quota` object.

## Rollout checklist

1. Set the Vercel environment variables above.
2. Ensure the Firebase project and database IDs match the deployed app.
3. Create one test Premium entitlement document for a controlled test account.
4. Deploy a preview and verify free (20), premium (100), midnight reset calculation, and rejection after exhaustion.
5. Only then promote the preview to production.

The code change does not itself configure Vercel secrets or deploy the project.
