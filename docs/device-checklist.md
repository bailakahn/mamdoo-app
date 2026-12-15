# Phone checklist: what to test, in order

Everything below is coded but **not yet seen on a phone**. Tick each line, or write what is wrong next to it (a screenshot helps).

The order follows real use starting from your own data, with no carpool trip yet: a driver signs up and publishes trips, a rider books, a trip is driven, then what only exists after a trip (ratings, earnings). Each section starts with **You need**.

**On every screen with a text field:** check it with the keyboard open and closed. The main button sits at the bottom of the screen, and just above the keyboard when it is open.

**Dark mode:** once a section works in light mode, switch dark mode on (Compte → Mode sombre) and look at the same screens again. All text readable, no dark text on a dark background, no bright pastel boxes.

**If a screen errors or looks broken:** tell me before calling it a bug. Your local database is missing the last 10 migrations, which can cause failures on its own.

---

## 0. Before you start

- In the admin, **Accès covoiturage**: approve the phone numbers you will use (one rider, one or two drivers). A number not approved lands on the waitlist screen.
- Run `yarn migrate` in `mamdoo-provider` first (new migration `20261113000000-interests-on-waitlist`): every interest form entry now has a waitlist row on **Accès covoiturage**.
- In the admin, **Intérêt covoiturage**:
  - [ ] The list has an **Accès** column (Accès ouvert / Liste d'attente / Retiré / Aucun) that matches the **Accès covoiturage** page; the detail panel shows the same as "Accès covoiturage".
  - [ ] Tick one or more entries → **Ouvrir l'accès au covoiturage**: the message says how many were added and how many interests were marked « Inscrit dans l'app »; the list updates without a reload (Accès = Accès ouvert, Statut = Inscrit dans l'app).
  - [ ] On **Accès covoiturage**, approve by typing the number of someone who filled the form: their interest also becomes « Inscrit dans l'app ».
  - [ ] Fill the form on the website with a new number: it appears on **Accès covoiturage** as "Liste d'attente". Fill it again with an already approved number: it stays approved.
- Only the **red corridor (Sonfonia — Kaloum)** is open for carpool in your local settings: publish and search on that one.

---

## 0b. Rider and ride-driver sign-in (new screens, 2026-11-13)

Same look and steps as the carpool driver sign-in. Do it in the **rider app** and again in the **ride-hailing driver app**.

- [ ] Number screen: "Bienvenue sur Mamdoo" (rider) / "Mamdoo Chauffeur" (driver), "+224" field, "Continuer" at the bottom, ✕ → app choice screen.
- [ ] **Existing account:** PIN screen (number in a card with "Changer"), no SMS. The right PIN signs in; the 4th digit submits by itself. Wrong PIN: "Numéro ou code PIN incorrect." After 5 wrong PINs: the 15-minute message.
- [ ] "Code PIN oublié ?" → SMS → "Code PIN oublié" code screen → "Nouveau code PIN" (two fields) → signed in. For a driver: the new PIN also works in the carpool driver app.
- [ ] **New number (rider):** "Créer votre compte" (step 2 of 3): number card, first name, last name, PIN with an eye, "Facultatif" referral code. "Créer mon compte" stays above the keyboard → code screen (step 3 of 3) → home.
- [ ] **New number (driver):** one scrolling screen with "Vous", "Votre véhicule" (vehicle type as chips, make and model, plate), "Où vous travaillez" (commune chips, quartier, base) and the referral code → code screen → the documents upload screens as before.
- [ ] **Ride driver documents refused:** after sending documents the driver is on "en attente", which now has a **"Vos documents"** card (Validé / En cours de vérification / Refusé). In the admin → driver's page → Documents, refuse one with a reason: within 30 s (or on the notification) the card shows a red banner, "Refusé", the reason and "Envoyer un nouveau document" (camera or gallery). After sending, the row goes back to "En cours de vérification" and the admin shows it "À vérifier" again.
- [ ] ✕ or back on "Créer votre compte" after typing asks "Quitter ?".
- [ ] Light and dark mode; an SE-size screen with the keyboard open on "Créer votre compte".
- [ ] If this phone had an old, never-confirmed sign-up stored, the app opens on the number screen; signing up again with that number works.

---

**Se déconnecter (all three apps, 2026-11-13)**
- [ ] Rider: home menu and Compte. Ride driver: home menu, Compte, the "en attente" screen and the documents screen. Carpool driver: Compte and the waitlist screen. Each one is **red** and asks "Se déconnecter — Vous pourrez revenir avec votre numéro et votre code PIN." with "Annuler" / "Se déconnecter". "Annuler" keeps you signed in.

---

**Waiting screens update by themselves (2026-11-13)** (phone on the screen, admin on the computer)
- [ ] Carpool driver waitlist: approve the number in the admin, keep the phone on the screen without touching it: within 30 s (immediately if the notification arrives) "Bonne nouvelle !" appears, then "Commencer" opens the home. Under the "Votre accès" card: "Vérifié à l'instant · Tirez vers le bas pour actualiser"; pulling down shows the spinner in the theme colour.
- [ ] Same with the rider app on the carpool waitlist.
- [ ] Ride driver on "en attente": activate the driver in the admin → "Votre compte est approuvé !" → "Commencer" opens the ride home. Pull-to-refresh works.
- [ ] Carpool driver home with documents sent: approve the driver/car in the admin → the notification arrives and the "Vérifié" step ticks itself. "Mes voitures" and "Documents" update the same way.
- [ ] Reject a ride driver document in the admin: the driver gets "Un de vos documents a été refusé. Contactez Mamdoo…".
- [ ] Wallet and "Mon code": pull-to-refresh works.
- [ ] Put the app in the background for a minute on a waiting screen: no network activity (provider request log shows nothing from that phone), then on return it checks once.
- [ ] Admin: leave Accès covoiturage open and tap "Me prévenir" on a phone: the row appears within 30 s without touching the computer.

---

## 1. Driver sign-in (one iPhone): two cases

**You need:** two approved numbers, one that already has a ride-hailing driver account (case A) and one that has no driver account at all (case B). Open the app → app choice screen → "Je propose des places en covoiturage".

**Case A: a number with a ride-hailing driver account**
- [ ] Number screen: title at the top, "+224" field, "Continuer" at the bottom (above the keyboard when it is open). The ✕ at the top right goes back to the app choice screen.
- [ ] After "Continuer": the **PIN screen**, no SMS. The ride app PIN signs you **straight in** (no "Quelques informations" step): your existing name is kept.
- [ ] Compte → "Genre : Non renseigné" (this account was never asked). Tapping it lets you choose.
- [ ] Close and reopen the app on the code screen: the back arrow still works.
- [ ] The ride-hailing driver app still works with the same number and PIN.

**Case B: a new number**
- [ ] Number screen as above, then the **code screen**: 4 boxes; the 4th digit sends the code by itself. A wrong code shows the error and empties the boxes. "Renvoyer le code" counts down 30 s, then works. The back arrow and "Changer de numéro" go back to the number.
- [ ] After the code, "Quelques informations": first name, last name (hint: riders only see the initial), **Genre** (Femme / Homme / Préfère ne pas dire, required), code PIN with an eye to show it, referral code (optional). "Continuer" stays visible above the keyboard and is greyed until everything required is filled in.
- [ ] The ✕ on this step, after typing something, asks "Quitter ?".
- [ ] Then the carpool home with the set-up checklist.

---

- [ ] Signed in as a driver **not** approved: "Changer d'application" at the top right; the "Votre accès" card shows step 1 ticked with your name and +224 number, step 2 "Rejoindre la liste d'attente", step 3 greyed. Footer: "Me prévenir" then "Se déconnecter". Tap "Me prévenir": step 2 becomes ticked, step 3 becomes the current one, the button disappears. "Se déconnecter" asks for confirmation, then opens the app choice screen. Check light and dark mode, and an SE-size screen.
- [ ] Still on that screen, approve the number in the admin, leave the app for 30 s+, come back: the driver home opens without restarting.


**PIN sign-in (changed 2026-11-13)**
- [ ] A driver who already has a PIN (a ride driver, or a carpool driver who finished sign-up): type the number → the **PIN screen** opens (number shown in a card with "Changer"), **no SMS** arrives. The right PIN signs in.
- [ ] Wrong PIN: "Numéro ou code PIN incorrect." and the field empties. After 5 wrong PINs: the 15-minute message; the right PIN is refused during that time.
- [ ] "Code PIN oublié ?" → SMS → code screen titled "Code PIN oublié" → "Nouveau code PIN" (two fields, mismatch warning) → "Enregistrer et me connecter" signs in. Then sign in to the **ride driver app** with the new PIN: it works there too.
- [ ] A brand new number: SMS code screen shows "Entrez le code envoyé par SMS au +224 …", then the profile step, as before.
- [ ] Sign out from the carpool driver app, sign back in: PIN, no SMS.

## 2. Carpool driver set-up (the case B driver, or case A if not yet set up)

**You need:** the driver from section 1, the admin open.

- [ ] Home: the set-up checklist; only the next step is tappable.
- [ ] Rejoindre: points listed, "Rejoindre le covoiturage" at the bottom, ✕ at the top right.
- [ ] Car: fields in the order Marque, Modèle, Couleur, Plaque, Année; the keyboard's "next" moves to the next field; "Enregistrer ma voiture" above the keyboard; a wrong year shows a message under the field. ✕ after typing asks "Quitter ?".
- [ ] After saving the car you land on **Documents** directly.
- [ ] Documents: tapping a row offers "Prendre une photo" or "Choisir dans la galerie"; after sending, the row shows a thumbnail and "Envoyé · toucher pour remplacer". "Envoyer" at the bottom, with "Il manque N document(s)" above it until done. After sending: a yellow "Mamdoo vérifie vos documents" note.
- [ ] **Refused document (do this before verifying):** in the admin, **Covoiturage** page, the car shows one line per document (Carte grise, Assurance, Photo du véhicule) with "À vérifier", "Refuser" and "Approuver". Refuse the Carte grise without a reason: not possible. With a reason (e.g. "Photo floue"): the driver gets a notification, and on the phone (without touching it, or pull down):
  - [ ] Documents: a red banner "Un document doit être renvoyé…", the Carte grise row has a red border, "Refusé", the reason in quotes and "Touchez pour envoyer un nouveau fichier". "Envoyer" is greyed and "Il manque 1 document" shows.
  - [ ] Home checklist: the Documents step is active again with "Un document a été refusé : touchez pour voir le motif…".
  - [ ] Send a new photo for that row: the red state disappears, the row shows "Envoyé", and in the admin the line is back to "À vérifier".
- [ ] **Profile photo / licence refused:** admin → driver's page → **Documents** tab → refuse the licence (recto) with a reason. Same red state on that row in the app; sending a new photo clears it.
- [ ] **"Redemander"** a document in the admin (driver page → Documents): the file disappears, the row in the app says "Nouveau document demandé" with the reason.
- [ ] **Refused car:** in the admin, "Refuser" the car → a reason is required; the dialog says the driver's account stays as it is. In the app → Compte → Mes voitures: the car shows "Refusée", the reason in a red box and "Voir les documents" (opens Documents for that car). The driver's account is **not** suspended.
- [ ] Approve each document, then verify the driver and the car. Back in the app: green "Vos documents sont vérifiés", rows show "Validé", and the checklist moves on to "Publier un trajet".
- [ ] Compte → Mes informations, **before** verification: first and last name editable, "Enregistrer mon nom" at the bottom (greyed until something changes). **After** verification: name shown with a lock and "Contacter Mamdoo".

---

## 3. Driver publishes trips

**You need:** a verified driver. Publish on the red corridor:
- one regular trip departing in **about 1 h 30** from now, every day (for the live trip later);
- one departing early tomorrow morning;
- if the driver is a woman, one more with "Passagères uniquement" on.

- [ ] Trajets tab: no back arrow. With no regular trip yet, a sentence explains what one is and the button reads "Publier mon premier trajet".
- [ ] Publier un trajet (6 steps): ✕ at the top right on every step; from step 2 on it asks "Quitter ? Ce trajet ne sera pas enregistré."
- [ ] On the schedule step and the price step, the main button is fixed at the bottom.
- [ ] As a **woman** driver: the "Passagères uniquement" switch is there. As a **man**: it is not there.
- [ ] A driver with no gender (case A): turning the switch on asks "Êtes-vous une femme ?". "Oui" turns it on; "Non" leaves it off.
- [ ] After publishing: Trajets shows "Prochains trajets" with the real dated trips ("Aucune réservation · 3 places libres") and "Mes trajets réguliers" below. "Publier un autre trajet" is fixed at the bottom, above the tab bar.
- [ ] Prices read "25 000 GNF" (space, not dot).

---

## 4. Rider: first look, then booking

**You need:** one iPhone logged in as a rider (your own rider account; login itself is not under test), and the trips from section 3.

**Carpool home, before booking** (Covoiturage)
- [ ] A loader shows while it loads; no empty flash.
- [ ] No "N trajets à noter" line (you have nothing to rate yet).
- [ ] "Trouver une place" is fixed at the bottom of the screen.
- [ ] At the top, the "Course | Covoiturage" switch with **Covoiturage** selected. Tapping "Course" goes back to the ride home, where **Course** is selected.
- [ ] From the ride home, open Covoiturage, then leave it with the phone's back gesture (swipe): the ride home shows **Course** selected, never Covoiturage over ride content.

**Finding a seat**
- [ ] Each of the 4 steps (corridor, direction, stops, trips) has a ✕ at the top right that goes straight back to the carpool home.
- [ ] Stops: after choosing where you board, the back arrow goes back to "Où montez-vous ?".
- [ ] Stops, map view: tapping a pin shows its name and "touchez pour choisir"; only tapping that bubble chooses the stop.
- [ ] Stops, list view: while typing in the search, the last results can be scrolled above the keyboard.

**Trip list**
- [ ] No gap under the row of days.
- [ ] No "Prix conseillé" badge anywhere.
- [ ] Each card is tappable as a whole (no "Réserver" button on every card). It shows time, price, your stop time, the driver's trip, the car, "Prénom N." (initial only), "Nouveau conducteur" (no ratings yet), seats left ("3 places restantes"), and "Choisir ›".
- [ ] "Par heure | Moins cher" appears when there are 2 or more trips.
- [ ] Rider account set to **Femme** (Compte → Profil → Genre): a "Femmes uniquement" chip appears. As a man or with no gender: no chip.
- [ ] "Enregistrer comme trajet habituel" is at the bottom of the list.

**Booking**: book tomorrow's trip first.
- [ ] In the confirmation, "Oui, réserver ma place" shows a spinner until it's done, then opens "Votre trajet".
- [ ] "Votre trajet": driver and car readable (also in dark mode), driver shown as "Prénom N.". Opening it does **not** ask for "Toujours" location (the trip is tomorrow).
- [ ] "Signaler un problème": before the trip, only "Je ne me suis pas senti en sécurité" is offered (already selected). "Envoyer" is at the bottom and stays above the keyboard.
- [ ] "Annuler ma réservation" asks before cancelling.
- [ ] Back on the carpool home: your seat shows "Demain" (never a date like "2026-11-14"), the time, the route and "Prénom N.".
- [ ] Driver side: the trip shows "1 passager" in Trajets and on the home "Prochain trajet" card.

**Rider Compte**
- [ ] Mon code de parrainage: back arrow right under the status bar, content from the top, "Partager" at the bottom. With airplane mode on, a message and "Réessayer".
- [ ] Contacts d'urgence: standard header; each contact has name, "+224" number and relationship; a number that isn't 9 digits says "Le numéro doit avoir 9 chiffres."; "Enregistrer" at the bottom, above the keyboard; after saving, "Vos contacts d'urgence sont enregistrés." then back.
- [ ] "Changer d'application" (side menu and Compte) opens the app choice screen, not the driver app. Coming back, you are still logged in.
- [ ] Covoiturage → "Comment ça marche": the text under each slide title is readable, also in dark mode.

---

## 5. Carpool driver: daily screens (one iPhone)

**You need:** the verified driver, trips published, the rider's booking from section 4.

- [ ] Home: "Prochain trajet" card (day, time, route, "1 passager · 2 places libres"); tapping opens the trip.
- [ ] "N trajets demain" is a calm card (not alarming yellow). "Gagné ces 7 derniers jours" shows 0 GNF for now.
- [ ] "Vous devez à Mamdoo" does not show yet (nothing owed).
- [ ] Vos trajets de demain (from the home card): each card shows the day; the dot is red (red corridor). "Changer les places" can be closed with "Ne rien changer".
- [ ] Trip day for the trip in about 1 h 30 with no passenger yet: no "Démarrer"; "Personne n'a réservé ce trajet", ends by itself with no penalty.
- [ ] The same trip once the rider has booked it, more than 1 hour before departure: "Démarrer" greyed with "Vous pourrez démarrer aujourd'hui à partir de HH:MM".
- [ ] "Démarrer" / "Terminer le trajet" are fixed at the bottom, in the app's primary colour (not green), large. The back arrow returns to where you opened the trip from.
- [ ] Gains tab: no back arrow; "7 derniers jours | 30 derniers jours"; "Gagné pour vous" 0 GNF; "Trajets terminés" says your finished trips will show here. With airplane mode on: a message and "Réessayer".
- [ ] Compte: "Changer de numéro" (the SMS goes to the **new** phone; a number used by another account says so; afterwards the new number works for login in carpool and in the ride driver app with the same PIN). "Changer de code PIN" (wrong current PIN → error under the field; different new PINs → error; afterwards the ride driver app accepts only the new PIN). "Contacter Mamdoo" opens the dialler. "Se déconnecter" asks first. My cars from Compte: back goes to Compte. "Faire aussi des courses": vehicle types as chips. "Changer d'application" opens the app choice screen.

---

## 6. Live trip (two iPhones: phone 1 rider, phone 2 carpool driver)

**You need:** the rider books today's trip (the one in about 1 h 30). Start within the last hour before departure.

- [ ] **Booking:** the driver's trip shows the passenger without refreshing, and the driver gets a push.
- [ ] **Rider tracking window:** "Votre trajet" asks for "Toujours" location only within 30 minutes of pickup.
- [ ] **Start:** the driver starts; the rider gets a push and "Votre trajet" changes to "on the way".
- [ ] **Live map:** the car moves on the rider's map; the arrival time updates. The "Carte en direct" switch: ON shows the map with a line about data and battery; OFF hides it and says the time updates at each stop. The choice is remembered.
- [ ] **At the stop:** the driver arrives; the rider taps "Confirmer que je suis à l'arrêt" (fixed at the bottom); both screens update.
- [ ] **Calls:** the rider's "Appeler le conducteur" and the driver's round phone button next to the rider both open the dialler with the right number.
- [ ] **Finish blocked:** while the rider is neither on board nor marked absent, "Terminer le trajet" is greyed with "1 passager n'est ni à bord ni marqué absent…".
- [ ] **Finish:** the driver marks the rider on board, then finishes. The driver sees the summary (green tick, "Noter mes passagers" at the bottom). The rider gets a push.
- [ ] **SOS:** from the rider during the trip; the sheet is readable in both themes.
- [ ] **Privacy:** neither side ever sees the other's full last name.
- [ ] **Location:** during the trip both phones show the location arrow; after "Terminer" it goes away on both.

---

## 7. After the live trip

**You need:** the finished trip from section 6.

- [ ] Rider carpool home: the yellow "1 trajet à noter" line appears. Rating: stars, then the comment field, then "Envoyer" fixed at the bottom with "Passer" under it; "Envoyer" stays visible with the keyboard open. With airplane mode on: "Note non envoyée" and you stay on the same person. Once done: "Rien à noter" with "Terminé", and the yellow line is gone.
- [ ] Driver "Noter mes passagers": same rating screen.
- [ ] Driver Gains: "Gagné pour vous" shows the fare minus commission; "Trajets terminés" lists the trip; "Vous devez à Mamdoo" shows the commission (also on the home).
- [ ] Rider "Signaler un problème" on the finished trip: "Le conducteur était très en retard" and "Je n'ai pas fait ce trajet" are now offered.
- [ ] **Second run for the other endings** (book again on another trip): the driver marks the rider absent after the grace time (the rider can then contest with "J'étais bien à l'arrêt"); the driver cancels (the rider is told and gets "Chercher un autre trajet" at the bottom); the rider cancels; Mamdoo cancels from the admin (both sides told, nobody penalised).

---

## 8. Ride-hailing screens whose buttons changed

These buttons used to lose their styles; they now get the ones the code always asked for. Check nothing looks wrong.

- [ ] Ride driver home → go offline: the confirm button is **red**; "Annuler" has a light grey outline and rounded corners.
- [ ] Ride driver during a ride: "Appeler" and "Itinéraire" have a primary-colour outline; both buttons in the cancel dialog are rounded and outlined.
- [ ] Ride driver, account pending or suspended: "Nous contacter" (red when suspended) and "Se déconnecter" (light red outline).
- [ ] Ride driver sign-up documents: "Prendre une photo" (licence) and "Annuler" in the upload sheet have outlines; "Refuser" on the location notice has a light red outline.
- [ ] Rider and ride driver, Compte → Profil: edit buttons and bottom actions outlined and rounded.
- [ ] Rider, cancel-ride dialog during a ride: "Non" has a primary-colour outline.
- [ ] Ride driver: side menu and login screen show "Changer d'application", which opens the app choice screen.
- [ ] Nothing in those screens is too big, overlapping or misaligned.

---

## 9. Background location and battery (your iPhone)

iOS shows background location as the location arrow in the status bar (and in Réglages → Confidentialité → Service de localisation → Mamdoo).

- [ ] Open the app once with this version, in any mode: the arrow from the old leaked task goes away (within a minute).
- [ ] Ride driver: **online** shows the arrow (blue pill when the app is in the background); **offline** removes it; logging out or "Changer d'application" removes it.
- [ ] Rider: search a ride, then cancel: no location arrow after leaving the search.
- [ ] Over the next days: iOS no longer asks whether to keep allowing background location.

---

## Android only (I check these on the emulator)

- Android back button: stops step and the 6-step trip form go back one step at a time.
- Keyboard behaviour on Android for every form above.
- The rider home when the phone has no GPS position yet (finding A1).
