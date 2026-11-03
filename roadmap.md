# Vinayak Paints — Upgrade Roadmap

## Phase 1 — Owner login & password reset
- [x] Admin login/recovery email moved to chetangupta212008@gmail.com (same account)
- [x] Reset links point to the live site's /reset-password
- [x] New password saved server-side from a fresh reset link
- [x] Private /owner-panel login; Owner card removed from welcome screen
- [ ] Fix reset links expiring (duplicate requests / page handling) — test end-to-end
- [ ] Remember Me + session survives refresh; logout ends access — test
- [ ] Three-factor login tests (phone/email/password each wrong = denied)
- [ ] Owner confirms a real reset email arrives and the new password works (needs owner's inbox)
- [ ] Custom email domain for higher reset-email limits (needs owner's domain)

## Next phases (one at a time, tested before the next)
- [ ] AI Paint Advisor: room size + surface + paint type -> litres + product suggestions (AI)
- [ ] Searchable Colour Catalogue with real shade data + product details (owner-managed)
- [ ] Colour Catalogue PDF upload/preview/download
- [ ] Colour Finder (owner-managed shade data)
- [ ] Virtual Wall Colour Preview (manual wall selection + auto assist)
- [ ] Product Comparison (2–3 products, no prices)
- [ ] Brands & Categories pages
- [ ] Painter Corner
- [ ] Work Gallery + Before & After slider
- [ ] Customer Reviews with moderation
- [ ] Enquiry status / notes / follow-up
- [ ] Admin dashboard stats (real data only)
- [ ] Activity history
- [ ] Website content editor (draft & publish, click-to-edit)
- [ ] Backup & restore
