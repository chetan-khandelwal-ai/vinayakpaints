<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Project rules
- Products have no price column anywhere (DB, APIs, UI); every product shows only an "Enquire for Price" WhatsApp button — the owner requires prices never be public.
- Public pages live under the `_site` pathless layout and read data via public server functions in `src/lib/catalog.functions.ts` (publishable key, read-only) so SSR/SEO works.
- Admin writes go through the browser client and are enforced by RLS using `public.is_owner()`, which requires an admin role AND a row in `owner_sessions` for the JWT `session_id` — so only sessions that passed both OTP steps can write.
- Owner login = Twilio Verify SMS OTP (server fn issues a one-time hashed nonce) + Cloud Auth email OTP, then `bindOwnerSession` links them; public signup is disabled and the authorized phone/email are fixed server-side in `owner-auth.functions.ts`.
- Storage bucket `product-images` is private (public buckets are blocked); images are served through `/api/public/img/$` and stored in DB as storage keys, resolved by `imageUrl()`.
