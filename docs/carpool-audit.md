# Carpool audit against the approved rules

> **Status 2026-11-11 (after fix batches 1 and 2, nothing checked on a phone yet):** every P1 and P2 below is now addressed in code, except the items listed under "Still open". What to check on a phone is in `mamdoo-app/docs/device-checklist.md`.
>
> **Correction:** X8 overstated the silent failures. Saving a car or a trip, confirming seats, cancelling and uploading documents already showed an error alert through the shared `call()` helper. Only the two rating screens were truly silent; they are fixed.
>
> **Still open:** nothing from this audit. Batch 4 (2026-11-12) did the last items: trip events no longer reveal other people's ids to riders, Emergency contacts uses the shared layout (and no longer fails silently), the save-data button is a labelled "Carte en direct" switch, and the onboarding status colours follow the theme. Illustration art (corridor lines, number plate, white on coloured buttons) keeps fixed colours on purpose.

Date: 2026-11-11. Scope: every carpool screen, rider and driver (28 screens plus the shared parts they use), and the provider endpoints behind them.

**How this was checked:** by reading the code only. Nothing here has been seen on a phone. Findings about layout and looks are what the code will produce. Some of them need a device to confirm how bad they really are, and those are marked *(device)*.

Severity:
- **P1**: wrong, broken, unsafe, or shows users something they must not see.
- **P2**: breaks a UI/UX rule the user will notice.
- **P3**: polish or consistency.

---

## 1. Problems across all of carpool

| # | Sev | Problem | Where |
|---|---|---|---|
| X1 | P1 | **No ✕ to leave any multi-step flow.** `StepHeader` has no close button at all. It affects the rider booking (4 steps), the driver trip setup (6 steps), the driver set-up (join → car → documents), rating and problem reporting. | `StepHeader` and every flow |
| X2 | P1 | **No screen has its main button fixed at the bottom.** On every carpool screen the main button sits inside the scrolling content, often mid-screen, and on long screens it is hidden below the fold. | all screens with a main action |
| X3 | P1 | **Forms ignore the keyboard on Android.** Five screens with inputs have no keyboard handling at all (Signup, VerifyCode, CompleteProfile, AddRideVehicle, Referral). Four more handle it on iOS only (`behavior` is `undefined` on Android): CarForm, RateRiders, RateTrip, ReportProblem. *(device)* | listed screens |
| X4 | P1 | **Dark mode is broken in places.** Text is hard-coded dark grey (`#374151`, `#6B7280`) on rider screens, so it turns dark-on-dark: the driver name, car and route on the booked trip, the rider home cards, and the hints. Amber, pink and green boxes keep their light colours on a dark background. 25 carpool files contain hex colours. *(device)* | rider home, BookedTrip, TripList, driver Home, Confirm, Earnings, TripSummary, onboarding |
| X5 | P1 | **Full last names cross between rider and driver**, against your "first name + initial" decision. They appear in search results, the booked trip, the rider home, the driver's passenger list, rating screens and the share message. The provider sends them too. | app + provider (see §4) |
| X6 | P2 | **Some tab screens have a back arrow.** Mes trajets and Gains are tab screens but show a back arrow that jumps to Accueil. MyCars, Confirm, RateRiders and the trip-day screen also always jump to Accueil, even when opened from the Compte tab. | Templates, Earnings, MyCars, Confirm, DayOf, RateRiders |
| X7 | P2 | **Several equal-weight main buttons on one screen**, so nothing tells the user what to do. Examples: one "Réserver" button per trip card, "À bord" per rider plus "Arrivé" plus "Terminer" on the trip day, and the driver home's 2 buttons that repeat the tabs. | TripList, DayOf, Home |
| X8 | P2 | **Failures are silent.** If the request fails, the user is told nothing when saving a car, saving a trip, uploading a document, submitting a rating (the screen moves on as if it worked), confirming seats, or cancelling a trip. | CarForm, TemplateForm, Documents, RateTrip, RateRiders, Confirm |
| X9 | P2 | **Three scenes call the API directly** instead of going through a hook (existing app rule): RateTrip, ReportProblem, AddRideVehicle. | — |
| X10 | P2 | **Text that's hard to read.** Body text in `#9CA3AF` on a light background (onboarding slides, login-style hints) is below readable contrast. Section labels are 12px uppercase grey. | onboarding, home, BookedTrip |
| X11 | P3 | **Copy-pasted helpers.** `formatPrice` and `formatTime` are copied into 5 or more screens. The trip card, chip and badge styles are re-invented on each screen, so spacing, radius (10/12/14/16) and sizes all drift. | — |
| X12 | P3 | **Price format: the rule and the code disagree.** The app writes "25.000 GNF" everywhere, but the rules say "25 000 GNF". **Your call:** which one? | — |
| X13 | P3 | **Plurals are written as "(s)"**: "%{count} trajet(s) demain", 7 such strings on the driver side. It reads as cheap. | `lang/partner/fr` |

---

## 2. Rider screens

**Carpool home** (`client/carpool/index.js`)
- P2: the "Notez votre trajet" yellow banner is **always shown**, even when there is nothing to rate.
- P2: days other than today are shown as raw dates ("2026-11-12") instead of "Jeu. 12 nov.".
- P2: no loading state. Bookings pop in late, after the call-to-action is already shown.
- P2: the dashed "Trouver une place" box looks like a placeholder. The screen is a list of boxes with no hierarchy ("too basic").
- P1: full driver last name (X5). Dark-mode text (X4).

**Step 1: corridor** (`PickCorridor.js`)
- P1: no ✕ (X1).
- P3: the empty state ("no corridors") gives no next action.
- P3: corridor colours are hard-coded. They are acceptable as fixed map colours, but should move into the theme.

**Step 2: direction** (`PickDirection.js`)
- P1: no ✕. Otherwise fine.

**Step 3: stops** (`PickStops.js`)
- P1: no ✕.
- P2: in map view, tapping a pin **selects it at once and moves on**. The rider cannot tap a pin just to read its name.
- P2: with the keyboard open, the last search results sit under the keyboard. *(device)*
- P3: progress stays on "3 of 4" for both the boarding and the exit stop.

**Step 4: trip list** (`TripList.js`)
- **P1: the "Prix conseillé" badge is still shown (issue 4).** The provider also still sends `recommendedPriceGnf`, and `getTrip` sends `priceRatio` (§4).
- P1: the driver's reliability score is shown to riders as "★ 87 %". It looks like a star rating but is an internal reliability measure, which the rules forbid riders seeing. **Your call:** show a real star rating instead, or nothing?
- P2: the "Femmes uniquement" filter is shown to **men** too. The provider filters correctly, so men who tap it just get an empty list.
- P2: four rows of controls (days, "save as usual route", women-only, sort) take about 200px before the first trip appears on a small phone.
- P2: a "Réserver" main button on every card (X7).
- P2: after "Confirmer" the modal closes at once. There is no loading state on the button, and no error shown if the booking fails. *(to confirm with the hook)*
- P2 *(device)*: the gap under the date chips (issue 6). `flexGrow: 0` is in the code but has never been checked.

**Booked trip** (`BookedTrip.js`)
- P1: dark-mode text (X4). Full driver name (X5).
- P2: the action that matters most ("Je suis à l'arrêt", or "Trouver un autre trajet" after a cancellation) is buried mid-scroll among up to 8 buttons. Nothing is fixed at the bottom.
- P2: the "confirm arrival" button passes a style array, so it loses its border and radius (known `Button` defect).
- P3: the "save data" toggle is a text button under the map, and it is unclear what it does.

**Rate trip** (`RateTrip.js`)
- P2: if submitting fails, the rating is lost and the screen moves on as if it had worked.
- P2: the button sits mid-content. Keyboard on iOS only (X3).

**Report a problem** (`ReportProblem.js`)
- P2: all four reasons are offered whatever happened. For example, "contest a no-show" appears when the rider was never marked no-show.
- P2: the button sits mid-content. Keyboard on iOS only. "OK" is hard-coded instead of translated.

**Rider onboarding** (`CarpoolOnboarding`)
- Layout is fine: it follows the ride-hailing pattern with a fixed bottom button.
- P2: body text in `#9CA3AF` is too light (X10). The animated scenes use fixed colours. *(device)*

**Referral** ("Mon code de parrainage", shared `ReferralScreen.js`)
- **P1: issue 5, root cause found.** The screen wraps itself in `SafeAreaView edges={["top"]}`, and `StepHeader` adds the top inset again. The back button is pushed down by the height of the status bar.
- P1: if loading fails, the screen shows a single centred error line with no retry. That is probably the "centred top to bottom" you saw. *(device)*
- P2: the code field has no keyboard handling.

**Emergency contacts** (shared)
- P3: it has its own one-off header instead of the shared one.

---

## 3. Driver screens

**Sign-up** (`Signup.js`): **issue 1**
- P1: the button floats under the field near the top, with no keyboard handling.
- P1: **no way out.** There is no back button and no "change app" link, so someone who tapped "carpool driver" by mistake is stuck. The same is true of VerifyCode and CompleteProfile.
- P2: the layout is a centred icon, a title and one Paper field. It doesn't match the login screens of the rest of the app (no "+224" prefix, no matching input style).

**Verify code** (`VerifyCode.js`)
- P1: same button and keyboard problems.
- P2: when the app reopens on this screen, the back arrow does nothing (there is no screen before it). There is also no way to change a wrong phone number.
- P3: it uses a plain input, while the app has an `OtpInput` atom.

**Complete profile** (`CompleteProfile.js`)
- P1: 4 inputs, no keyboard handling, button mid-content, no way out.
- P2: the PIN has no show/hide toggle and nothing explains what it is for. Nothing says the referral code is optional.

**Waitlist** (`Waitlist.js`)
- P3: the whole screen is centred vertically. It is a status page, so this is borderline.

**Driver home** (`Home.js`)
- **P1: once set up, the home is just a title and 2 buttons that repeat the tabs.** It shows no next trip, no riders booked and no day ahead ("too basic").
- P2: the routine "X trajet(s) demain" notice uses an alarming amber warning style.
- P3: the "done" ticks and blocked colours are hard-coded.

**Enrol** (`Enroll.js`)
- P2: the button sits mid-content. No ✕ for the set-up flow.

**Car form** (`CarForm.js`)
- P2: it asks for the model **before** the make. Make and colour are free text with no choices.
- P2: a failed save is silent. After saving it goes back to Accueil instead of continuing to Documents during set-up.
- P2: the "your car will be checked again" note appears **under** the save button, after the decision.
- P2: keyboard handled on iOS only. Button mid-content.

**Add ride vehicle** (`AddRideVehicle.js`)
- P2: no keyboard handling. On iOS the native picker shows as a large wheel inline. It calls the API from the scene.

**My cars** (`MyCars.js`)
- P2: the back arrow always goes to Accueil, even when opened from Compte (X6).

**Documents** (`Documents.js`)
- P2: a failed upload is silent.
- P2: camera only, no gallery. There is no preview of what was uploaded.
- P2: after submitting there is no status: pending, approved, or rejected with a reason.
- P2: the button sits mid-content.

**My trips** (`Templates.js`): Trajets tab
- **P1: the Trajets tab only lists recurring schedules.** A driver cannot see their actual trips for the coming days, or who booked them. Only today's trip (home) and the next 36 hours (Confirm) are visible.
- P2: a tab screen with a back arrow. With no schedules, there is just an "Ajouter" button with no explanation.

**Trip form** (`TemplateForm.js`): 6 steps
- P1: no ✕.
- P2: a failed save is silent.
- P2: to change one thing (for example the price) the driver must walk all 6 steps again.
- P2: "Femmes uniquement" can be switched on by any driver, and the provider doesn't check the driver's gender. **Your call:** must the driver be a woman?

**Tomorrow's trips** (`Confirm.js`)
- P2: tapping a seat number saves immediately. Once "change seats" is opened there is no way to close it without picking a number.
- P2: the cards show only the time, not the day.
- P3: the corridor dot uses the primary colour instead of the corridor's colour.

**Trip day** (`DayOf.js`)
- **P1: issue 3 confirmed in both places.** The screen offers "Démarrer" with 0 riders ("0 passagers vous attendent"), and the provider's `startTrip` has no check for bookings.
- **P1: the driver cannot call a rider.** Riders can call the driver, but the passenger list has no call button, even though the provider already sends the rider's number. That goes against your decision that they can call each other.
- P1: the provider's `completeTrip` closes the trip while riders who never boarded and were never marked no-show stay "booked". Their booking is left hanging.
- P2: "Terminer le trajet" sits at the very bottom, below the route overview (and the simulator on test builds).
- P2 *(device)*: issue 7. The button is in the primary colour in the code, but this has never been checked on a phone.
- P2: the back arrow is labelled "Fermer" and always goes to Accueil. Several main buttons compete (X7).

**Trip summary / Rate riders**
- P2: hard-coded colours. RateRiders has the same silent-failure and keyboard problems as RateTrip.

**Earnings** (`Earnings.js`): Gains tab
- P1: the tab is called "Gains" but shows **only what the driver owes Mamdoo**. There are no earnings per trip, week or month.
- P2: a tab screen with a back arrow.

**Account** (`Account.js`)
- P2: logout has no confirmation. The driver cannot edit their name or phone number, or change their PIN, and there is no contact for support.

---

## 4. Provider: what users receive

| # | Sev | Problem | Where |
|---|---|---|---|
| S1 | **P1** | **`getTrip` has no ownership check.** Any logged-in carpool user (any rider, or any driver who isn't the owner) can request any `tripId` and receive the driver's **phone number**, full name, car and plate, the whole stop list, and internal fields. It should require a booking on that trip or ownership. | `carpool/getTrip` |
| S2 | P1 | Riders receive `recommendedPriceGnf` (search) and `priceRatio` (getTrip), which reveal whether the driver changed Mamdoo's price. The raw trip also includes `cancellationReason`, `templateId` and internal timestamps. | `searchTrips`, `getTrip` |
| S3 | P1 | Riders receive the driver's reliability data, and the driver's full `lastName` in search. That is before booking, so to anyone searching. | `searchTrips` |
| S4 | P1 | Full last names are sent between rider and driver: the driver's to riders, and riders' to the driver in the passenger list and ratings. | `getBookings`, `getTrip`, `lib/carpool/ratings.js` |
| S5 | P2 | The driver's phone number is still sent on **past** bookings, after the trip has ended. | `getBookings` (`scope=past`) |
| S6 | P1 | `startTrip` accepts a trip with no bookings (issue 3). | `carpool/startTrip` |
| S7 | P1 | `completeTrip` leaves "booked" riders hanging (see trip day above). | `carpool/completeTrip` |

---

## 5. Your four issues: status

| Issue | Status after audit |
|---|---|
| 1 Sign-up screen | Confirmed in code. It is worse than reported: there is also no way out, and the same problems are on VerifyCode and CompleteProfile. |
| 2 No ✕ in flows | Confirmed. The shared header has no ✕, so it affects every flow. |
| 3 Start with no riders | Confirmed in the app and the provider. |
| 4 "Prix conseillé" | Confirmed on screen. The provider also leaks the price ratio (S2). |
| 5 Referral layout | Root cause found: double top inset, plus a dead-end error state. |
| 6 Gap under dates | Fix is in the code, still **not checked on a device**. |
| 7 "Terminer" colour | Fix is in the code, still **not checked on a device**. |

## 6. Decisions needed from you

1. Price format: "25.000 GNF" (current) or "25 000 GNF" (rules)?
2. What riders see about a driver's quality: a star rating, the reliability %, or nothing?
3. "Femmes uniquement" trips: must the driver be a woman?
4. Trajets tab (driver): add a list of actual upcoming trips with riders. I recommend yes, as part of the fixes.
5. Gains tab (driver): show real earnings (cash collected per trip and per week) as well as the balance owed. I recommend yes.
