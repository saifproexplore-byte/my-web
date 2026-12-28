# Security Specification & Payload-First TDD (`GlobalPick`)

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied (`allow read, write: if false;`).
2. **Verified Admin Gate**: Only a signed-in Google user with `email_verified == true` and `email == 'saifproexplore@gmail.com'` (or an existing document in `/admins/{request.auth.uid}`) can create, update, or delete `/products/{productId}` or access `/meta/{metaId}`.
3. **Bootstrapped Super-Admin**: Only `saifproexplore@gmail.com` with `email_verified == true` can create, update, or delete `/admins/{adminId}` records, preventing self-assigned privilege escalation.
4. **Public Read Isolation**: Unauthenticated storefront shoppers can only `list` `/products` where `resource.data.isActive == true`, and can `get` individual active products. Inactive drafts are strictly hidden from non-admins.
5. **PII Isolation**: Email addresses live exclusively in `/admins/{adminId}`, never in `/products`. Only the admin owner or bootstrapped admin can `get` an admin record; only admins can `list` `/admins`.
6. **Immutability & Timestamps**: `ownerUid` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
7. **Strict URL & Size Bounds**: `affiliateUrl` must match `^https?://.+` (`<= 600` chars). `imageUrl` (if present) must match `^(https?://|/src/assets/).+` (`<= 500` chars). `highlights` list is strictly bounded to `<= 10` items.
8. **Path ID Hardening**: All single-document operations (`get`, `create`, `update`, `delete`) verify `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars).

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield `PERMISSION_DENIED`)
1. **Unverified Admin Email Spoof**: Token with `email: "saifproexplore@gmail.com"`, `email_verified: false` creating `/products/p1`.
2. **Non-Admin Product Create**: Verified user `other@gmail.com` creating `/products/p1`.
3. **Self-Assigned Admin Escalation**: Regular user writing `{ email: "attacker@gmail.com", role: "admin", createdAt: request.time }` to `/admins/attackerUid`.
4. **Shadow / Ghost Field Injection**: Admin creating `/products/p1` with extra unexpected key `isVerified: true`.
5. **JavaScript URL XSS Payload**: Admin creating `/products/p1` with `affiliateUrl: "javascript:alert(1)"`.
6. **Invalid Store Enum**: Admin creating `/products/p1` with `store: "UnknownShop"`.
7. **Unbounded Highlights Array**: Admin creating `/products/p1` with 15 strings in `highlights`.
8. **Client-Spoofed Timestamp**: Admin creating `/products/p1` with `createdAt` set to a past date instead of `request.time`.
9. **Immutable Field Overwrite**: Admin updating `/products/p1` with a modified `ownerUid` or `createdAt`.
10. **Blanket Inactive Product Listing**: Unauthenticated shopper running `list` on `/products` without `where('isActive', '==', true)`.
11. **ID Poisoning**: Admin writing to `/products/` with an ID containing spaces/slashes or > 128 characters.
12. **PII Leak Attempt**: Signed-in non-admin trying to `get` or `list` `/admins/saifUid`.
