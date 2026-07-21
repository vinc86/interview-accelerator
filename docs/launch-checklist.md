# Launch Checklist: Entitlement Migration (EPIC-14)

Every callsite of `getDevEntitlements()` must be replaced with Supabase entitlement
checks before production launch. The current dev-auth module fails closed in
production (returns no entitlements), which is correct as a safety net but not
the intended UX.

## Callsites to migrate

| File | Line | Context |
|------|------|---------|
| `src/app/labs/page.tsx` | 3, 64 | Import + usage in labs page |
| `src/app/warroom/page.tsx` | 3, 13 | Import + usage in warroom lobby |
| `src/app/warroom/[id]/page.tsx` | 4, 21, 41 | Import + multiple usages in incident page |
| `src/app/warroom/[id]/actions.ts` | 4, 8 | Import + usage in server action |
| `src/app/dashboard/page.tsx` | 5, 19 | Import + usage in dashboard |
| `src/lib/dev-auth.ts` | 17 | Definition (remove after migration) |

## Migration steps for each callsite

1. Replace `getDevEntitlements()` with Supabase entitlement check (EPIC-14)
2. Ensure check runs server-side (content loader, server component, or server action)
3. Never gate by hiding UI alone — server must enforce

## Pre-launch verification

- [x] `grep -r "getDevEntitlements" src/` returns zero results (only definition in dev-auth.ts)
- [ ] Build completes in production mode: `npm run build`
- [ ] View-source on any incident page shows no full content without valid entitlement
- [ ] Warroom lobby correctly shows lock states for unpurchased content
- [ ] Solution endpoint returns 401/403 without valid entitlement (not just empty data)
