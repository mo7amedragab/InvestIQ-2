# Sourced engine + AI Studio additions merged, tsc clean

Base: `6093da5` (AI Studio "beginner guide, theme provider, glossary section"). **main at 6093da5 does not typecheck** (7 errors), so this branch cannot be a fast-forward of it — it is the AI Studio commit ported onto our sourced-engine branch.

Branch: `merge/sourced-engine-plus-ai-studio`
Commits: `de67840` (sourced figures, theme toggle, audit deletions) + `ec6cc5d` (this merge)

## Verification
- `npx tsc --noEmit` → 0 errors
- `npm run build` → clean
- `/api/ai/status` → 200 from the merged `server.ts`

## Ported from 6093da5
- `src/pages/BeginnerGuidePage.tsx` + `#/glossary` route + nav keys (15 terms, filter, search, assistant hook). It is a glossary/onboarding page, not a beginner mode: no budget input, no result, no report.
- `src/types/index.ts`: `InvestorTier`, `MicroInvestorInput`, `MicroGoalId`, `MicroLiquidityId`, `MicroRiskTolerance` — types only, no figures.
- `src/data/researchData.ts`: `cbe_official`, `fra_egx_official`, `msmeda_official`, `cbuae_sca_official`, `stamp_weights_egypt`.
- `server.ts`: their newer prompt/model version, with `createApiApp()` restored (they had renamed it to `createAppServer`, which broke `api/[...route].ts`) and a guard so importing the module on Vercel does not open a port.

## Not ported, and why
- **Their hardcoded scoring engine** (`let taxScz = 6.2 + …`, `let logJaf = 8.5 + …`) — replaced by `src/data/scoringFacts.ts`: every dimension scores from a published figure carrying its URL, page, publication date, scope and verbatim quote.
- **Their `ThemeContext.tsx`** (two states, `html.dark .bg-white` overrides) — we keep three states (light / dark / follow-system), a pre-paint script in `index.html`, and token-based theming in `src/index.css`.
- **`SmartAICopilotCard.tsx`** — not shipped: it calls a free model and prints whatever comes back. It must be constrained to the fact store first.
- **`MICRO_INVESTMENT_CHANNELS`** — contains returns/limits with no published source; excluded pending audit.
- **`data/glossary.ts`** — unused (the new page carries its own terms, `PlainLanguage.tsx` is deleted) and broken under tsc in their version.
- **Their `AssistantPage`** — our page does not reference `answerMode`/`fallbackNote`, so those type errors are gone without deleting usage or inventing unused fields.
- **Pages they rebuilt** (Calculator, Advisor, Compare, Dashboard, Landing, Reports, Settings) — not ported this pass; their rebuilds are larger and still contain hand-written figures. A page that displays a hand-written score is not shipped.

## Still shows a number without a source
1. `src/utils/money.ts` — EGP 50 / AED 3.6725 static FX. Every EGP/AED amount passes through it. Next task: make it a dated published rate from the fact store, or refuse the conversion.
2. `src/data/researchData.ts` — historical series carry source + date (457 companies Dec 2025, 296 / $785m, $11bn 2014) but `COST_FACTORS_DATA` and `TARGET_MARKETS_DATA` still need a line-by-line audit.
3. `PRESET_SCENARIOS` — example projects with full figures; labelled examples, still rendered as numbers.
4. The beginner guide's "15 terms" count is real (from its own data file).
