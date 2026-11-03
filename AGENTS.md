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
- Admin writes go through the browser client and are enforced by RLS using `public.is_owner()`, which requires an admin role AND a row in `owner_sessions` for the JWT `session_id` — so only sessions created by the server-side owner login can write.
- Owner login lives only at the private `/owner-panel` route (not linked from public pages; the URL is not a security control). Owner login = phone + email + password checked in `ownerPasswordLogin` (server fn; Cloud Auth stores the hashed password), which then binds the session in `owner_sessions`; a direct password sign-in without the server check gets no admin rights. Public signup is disabled; the authorized phone/email live in `owner-auth-rules.ts` and are re-checked server-side. Password recovery goes through `requestOwnerPasswordReset` (always the same reply, sends only to the owner email) and `/reset-password`, which saves the new password via `completeOwnerPasswordReset` (server fn; requires a JWT amr=recovery under 1 hour old) — the browser `updateUser` path is blocked by the require-current-password auth setting. Changing the owner email in `owner-auth-rules.ts` moves the existing admin account (by role) to it instead of creating a new one.
- Storage bucket `product-images` is private with no anon read policy (only owner sessions can read/list); images are served through `/api/public/img/$` (server-side read, restricted to upload-shaped keys in known folders) and stored in DB as storage keys, resolved by `imageUrl()`.
- Password-reset `redirectTo` comes from the `safeResetOrigin` allowlist in `owner-auth-rules.ts`, never from raw client input — prevents reset links pointing at foreign sites. Every allowlisted origin must also be in the auth Redirect URLs, or links silently land on the home page; non-allowlisted origins (incl. localhost) fall back to the live site, and the root auth listener forwards a stray PASSWORD_RECOVERY event to /reset-password.
