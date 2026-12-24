# Paid organizer rollout

Migration 0002 adds service-only billing records and functions. The preview uses the preview scope and fees-preview.json. Production uses the production scope and fees.json. No existing workspace receives a subscription automatically.

## Custom checkout

1. Bind a server action to requireTenant(slug). Use the returned tenant ID and call startOrder in lib/billing.ts with the selected plan, promo code and displayed total. This recalculates the price and stores an immutable quote before contacting the gateway.
2. Send the returned order ID and whole BDT total to the gateway. Use its documented currency units. Only enable checkout in components/dashboard/plan-picker.tsx when payment initiation and verification are both implemented.
3. In a server-only notification handler, authenticate the gateway notification and confirm the merchant, successful settlement, environment, currency, payment reference, order ID and amount with the provider. Never accept a browser redirect as proof. Call settleVerifiedOrder only after verification. Matching duplicate confirmations are idempotent. A different total or a reused payment reference must fail.
4. Test rejected payments, retries and concurrent tournament creation. Run supabase/checks/subscriptions.sql in a test database. Monthly and yearly plans extend from the later of confirmation and existing expiry. Single credits are spent on successful tournament creation, including drafts, and survive as access for that tournament only.

## Cutover

Publish production fees and review existing organizer entitlements before launch. With no paid plan, organizers see the demo only. Existing public competitions remain visible. Switch the production app and apply enable_paid_creation.sql together. Until then, the legacy site and the shared database's previous authenticated insert path remain available. The cutover removes that direct insert path. Verify legacy clients cannot insert and paid creation works through the server action.
