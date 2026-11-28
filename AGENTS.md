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
