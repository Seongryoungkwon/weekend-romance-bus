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

- Keep pre-booking tour sharing in a dedicated sheet component, independent of referral and reward flows, so sharing never requires customer identity.
- Load public tour data before the detail route head is rendered so crawlers receive tour-specific metadata without client interaction.
- Create reservations with marketing consent through an atomic service-role-only wrapper of the existing seat-reservation RPC; keep the legacy signature available to preserve deployed callers and use database time for consent evidence.
- Validate optional marketing consent with the shared boolean schema so omitted input cannot become an opt-in.
- Gate customer rewards and invite summaries with the shared server-side reservation/contact verifier; normalize phone numbers and mask public reward DTOs while preserving admin-only detail.
- Enforce reward-code ownership inside the database application function; shareable referral-link codes remain a separate flow.
- Guide/driver rosters are served only through per-tour random link tokens (tour_guide_links, service-role only) that expire the day after departure; why: field staff need access without the admin code.
- Seat assignment lives in reservation_seats (service-role only, unique per tour+seat); booking goes through create_reservation_with_seats, which prices seat surcharges in the database, and a status trigger frees seats on any cancellation; why: price and double-booking must be enforced server-side for every cancel path.
- Tour reviews live in tour_reviews (one per reservation, public SELECT only on non-identifying columns); they are written only by a server function that verifies reservation number + phone and that the trip date has passed; why: reviews must come from real travelers without exposing reservation links.
- Seat surcharges/discounts (front, single, rear) and child pricing are priced in the database (seat_surcharge_for, create_reservation_full); src/lib/price-breakdown.ts mirrors them for display only; why: totals must not be client-controlled.
- The booking deadline is enforced in the base create_reservation DB function (all wrappers pass through it) and mirrored for display by src/lib/booking-window.ts using Korea-time dates; why: stale share links must not allow booking past tours.
- Past tours are moved to finished by finish_past_tours (service-role only), run by the managed daily schedule hitting /api/public/jobs/finish-past-tours and again before reward codes are issued; why: reward issuance depends on finished status even if the schedule misses.
- Tour detail content (photo gallery, summary, theme, region, tour_stops, included/excluded, dismissal) is saved per title through the service-role-only admin_save_tour_content DB function in one transaction, skipping finished/cancelled rounds; cover_image is always gallery[1] there; why: rounds of one product are separate tour rows and must not drift apart.
- Tour and boarding photos go to the tour-images bucket only via requireAdmin-protected signed upload URLs (src/lib/tour-content.functions.ts) after browser re-encoding in src/lib/image-resize.ts; never add storage write policies or an original-file upload path; why: canvas re-encoding strips EXIF location and keeps anonymous users out of the bucket.
- Missing cover images fall back through coverOrDefault in src/lib/tour-content.ts (applied in the tours.ts normalizer); why: one place decides the default image.
- Every admin server function uses only `.middleware([requireAdmin])` from src/lib/admin-auth.ts (verified Supabase JWT + confirmed email in the service-role-only admin_users table, checked in admin-auth.server.ts); no shared access code, and never enable email auto-confirm; why: admin rights must follow a signed-in identity, and the allow-list trusts confirmed emails. Guide roster links stay token-based.
- confirmPayment returns only a masked reservation DTO (toPayerDetail); the booking device keeps name/phone in sessionStorage (src/lib/booking-contact.ts) for the completion screen; why: a reservation number plus a payment is not identity proof.
- Reward codes are tied to their source reservation: a cancel trigger on reservations expires unused codes and strips them from unpaid bookings, and apply_reward_code rechecks the source is still paid; why: refunds must not leave usable discounts.
- Referral link codes come from generate_referral_code (pgcrypto, 12 random chars); record_referral skips invitee phones already referred or matching the referrer as booker or traveler; why: guessable codes and repeat claims mint discounts.
- Open chat URLs live only in tour_chat_links (service-role only; a tours trigger moves any value written to the deprecated tours.open_chat_url there); server functions return them via openChatUrlForReservation only for paid, non-cancelled reservations after number+phone or paymentKey verification; why: tours rows are publicly readable.
- Business identity/contact values come only from src/lib/business-info.ts (its helpers hide an empty phone and show a missing mail-order number as pending); why: one edit updates footer, legal pages and contact blocks.
- Bookings go through create_reservation_with_consents (service-role only): it rejects missing required consents and stamps both consent times with DB time; why: consent evidence must not depend on the client.
- Legal pages and the booking consent box render rules from src/lib/refund-policy.ts and src/lib/required-consent.ts; why: legal text and enforced rules must not drift.
- Sitemap: static paths come from required staticData.sitemap; tour IDs via session-free paginated query, 503 on failure, no lastmod; why: complete discovery without private routes.
- Public/customer read handlers never run expiry or reward-issuance RPCs: filter expired holds with src/lib/seat-hold.ts; rewards are issued at payment approval and by the daily job; why: reads must not trigger global writes.
- Rewards and invite links belong to a paid reservation (owner_reservation_number / referral_links.reservation_number), never a phone; why: a typed phone proves nothing.
- Whole-tour cancellation goes through cancelWholeTour (src/lib/tour-cancel.server.ts): it sets the tour to cancelled first, then refunds each booking, and is safe to re-run for leftovers; why: no new booking may slip in and one failed refund must not strand the rest.
- Leaving, removing, handing over and closing a travel group go through travel_membership_action (0039, service-role only); it refuses while an upcoming or refunding booking exists, and bookings deliberately outlive the membership row; why: refunds and passport stamps belong to the traveller, not the group.
- Group members cancel from the room via cancelMyTrip, which only looks up their own booking and calls cancelReservation; why: one refund path.
- The payment method of new bookings comes from payment_settings (0041, service-role only, edited in the admin console), and each booking keeps the method it was created with; the account number is never written in code because this repository is public; why: switching methods must not change bookings already made.
- Bank-transfer bookings are confirmed only by confirm_bank_deposit after an admin checks the bank account; the customer's "입금했어요" only records the name and extends the hold once; why: a claim of payment is not payment.
- Every single-booking cancellation goes through cancelOneReservation (src/lib/reservation-cancel.server.ts); a trigger marks paid bank bookings refund_transfer='needed' until an admin records the transfer; why: no automatic refund exists for bank transfers and none may be forgotten.
- requireAdmin also requires an aal2 (authenticator app) session, and admin payment actions are written to admin_action_logs; why: the console exposes customer data and moves money.
