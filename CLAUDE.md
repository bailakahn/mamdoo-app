# CLAUDE.md — mamdoo-app

## Project Overview

React Native + Expo ride-sharing app (Uber-like). Single codebase, two roles: **client** (passenger) and **partner** (driver). See [docs/architecture.md](docs/architecture.md) for full details.

---

## Tech Stack Quick Reference

- React Native 0.81 + Expo 54, React 19
- React Navigation v6 (native-stack, bottom-tabs)
- Custom Redux-like store: `useReducer` + Context (no Redux library)
- react-native-paper for UI components
- socket.io-client for real-time events
- i18n-js + expo-localization (EN/FR)
- Path aliases: `_hooks`, `_scenes`, `_components`, `_atoms`, `_molecules`, `_organisms`, `_navigations`, `_styles`, `_store`, `_utils`, `_api`, `_assets`

---

## Code Style

### Imports

Always use path aliases, never relative paths deeper than one level:

```js
// Good
import { useUser } from '_hooks';
import Button from '_atoms/Button';
import { colors } from '_styles';

// Bad
import { useUser } from '../../hooks';
import Button from '../../../components/atoms/Button';
```

### Component structure

Keep components focused: one concern per file. Separate UI from logic.

```js
// Scene: consumes hooks, renders UI only
const HomeScene = () => {
  const { user } = useUser();
  const { step, newRide, searchRide } = useRide();
  // ...JSX only, no business logic here
};

// Hook: owns business logic and API calls
const useRide = () => {
  const { state, dispatch } = useStore();
  const searchRide = async (pickup, dropoff) => { /* ... */ };
  return { step, newRide, searchRide };
};
```

### Naming conventions

| Thing | Convention | Example |
|---|---|---|
| Components | PascalCase | `RideRequest.js` |
| Hooks | camelCase with `use` prefix | `useRide.js` |
| Constants | SCREAMING_SNAKE_CASE | `RIDE_ACCEPTED` |
| Store action types | SCREAMING_SNAKE_CASE | `SET_RIDE` |
| Files | PascalCase for components, camelCase for hooks/utils | — |
| Folders | camelCase | `scenes/client/home/` |

### Styling

Use styles from `_styles` — never inline raw numbers:

```js
// Good
import { Spacing, Typography } from '_styles';
const { colors } = useTheme();
const styles = StyleSheet.create({
  container: { padding: Spacing.layout.screenPaddingFlow },
  title: Typography.text.screenTitle,
});
<View style={[styles.container, { backgroundColor: colors.background }]} />

// Bad
const styles = StyleSheet.create({ container: { padding: 16, backgroundColor: '#fff' } });
```

Colours come from `useTheme().colors` (built from `src/styles/colors.js` light/dark), so dark mode works. See "UI/UX rules" below.

---

## State Management

### Adding to the store

1. Add action type to `src/store/types.js`
2. Add to `initialState.js`
3. Handle in the appropriate reducer (`main.js`, `auth.js`, or `ride.js`)
4. Add action creator in `src/store/actions/`
5. Expose via the relevant hook (don't access `dispatch` directly from scenes)

### Persistence

Auth state (user/partner tokens) is persisted to AsyncStorage in the `auth` reducer. Theme is persisted in `useTheme`. Do not persist ephemeral ride state.

---

## Hooks Rules

- One hook per domain: `useUser`, `useRide`, `usePartner`, `useLocation`, etc.
- Hooks own API calls and dispatch — scenes never call `fetch` or `dispatch` directly.
- Partner-specific hooks live in `src/hooks/partner/`.
- Hooks return stable references (use `useCallback`/`useMemo` where relevant to avoid re-renders).

---

## Navigation

- Never navigate imperatively with `ref` from inside a hook unless using `RootNavigation.js`.
- Pass navigation props down from screens, or use `useNavigation()` from React Navigation.
- New screens go into the correct stack under `src/navigations/client/stacks/` or `src/navigations/partner/stacks/`.
- After adding a screen, register it in the appropriate `index.js` navigator.

---

## Internationalization

All user-facing strings must use the `t()` or `t2()` functions from `_utils/lang`:

```js
import { t } from '_utils/lang';

// In component
<Text>{t('home.searchPlaceholder')}</Text>
```

Translation keys go in:
- `src/utils/lang/client/en/index.js` and `fr/index.js`
- `src/utils/lang/partner/en/index.js` and `fr/index.js`

Never hardcode English strings in JSX.

---

## API Calls

All HTTP calls go through `src/api/index.js` (`useApi` hook). Never call `fetch` directly:

```js
const { getRequest } = useApi();
const data = await getRequest({ method: 'POST', endpoint: '/rides/newRequest', params: body });
```

For proxy calls, use `useProxy` (client) or `usePartnerProxy` (partner).

---

## Component Hierarchy

Follow the Atomic Design layers — don't skip levels:

```
atoms      → single-purpose primitives (Button, TextInput, Image)
molecules  → combinations of atoms (Modal, Rating, Info)
organisms  → full feature blocks (BottomSheet, ErrorBoundary, OfflineNotice)
scenes     → full screens, consume organisms + hooks
```

Never import a scene into another scene. Never import an organism into an atom.

---

## Environment & Config

- Env variables are prefixed with `EXPO_PUBLIC_` (Expo requirement for client-side exposure).
- App identifiers, Google Maps keys, and push cert environments are set via `app.config.js` based on `EXPO_PUBLIC_ENV_NAME`.
- Never hardcode production URLs or API keys in source files.

---

## Platform — iOS & Android

This app ships on both iOS and Android. Every change must work on both.

- **Safe area**: always use `useSafeAreaInsets()` or `SafeAreaView` from `react-native-safe-area-context`. Never hardcode status bar or nav bar heights.
- **Shadows**: iOS uses `shadowColor / shadowOpacity / shadowRadius / shadowOffset`; Android uses `elevation`. Apply both when adding shadows.
- **Navigation gestures**: `gestureEnabled: false` is set on driver screens intentionally — don't remove it without checking Android back-gesture behaviour.
- **StatusBar**: use `expo-status-bar`'s `<StatusBar />` already in `App.js`. Don't add a second one.

## Client vs Partner UI

The app has two separate UIs in one codebase: **client** (passenger) and **partner** (driver).

- Before deleting any component, screen, hook, style, or translation key — verify it is not used by the other side (`grep -r "Name" src/`).
- When modifying a shared atom/molecule/organism — check that the change looks correct in both the client and partner context.
- Translation keys are fully separate: `utils/lang/client/` and `utils/lang/partner/`. There are no shared translation keys.

## What to Avoid

- Do not introduce Redux, MobX, Zustand, or any other state library — use the existing custom store.
- Do not use class components — use functional components + hooks.
- Do not add inline styles with raw pixel values — use `_styles` constants.
- Do not add new navigation libraries — stay with React Navigation v6.
- Do not hardcode strings in JSX — always use `t()`.
- Do not call APIs directly from scenes — always through a hook.
- Do not add `console.log` statements to committed code.
- Do not add comments explaining what code does — write self-explanatory code. Only add a comment when explaining a non-obvious constraint or workaround.

---

## UI/UX rules

These rules exist because carpool screens were once called "ready" without a phone check and were not. Hold every screen you touch to them.

### Premium, never cheap (owner's standing rule)
- Nothing that looks cheap ever reaches the owner. Design the whole screen (header → hero → structured content → fixed footer); when adding something to an existing screen, rethink the screen instead of bolting a box onto it.
- Actions are real buttons (`Button` + `footerButtonProps`) or header pills, never bare text links. Sign out and other destructive actions: an outlined button in `colors.error`, in the footer.
- Information is shown in designed components (cards with shadow and elevation, section labels, step/progress lines, icon + title + hint rows), never a plain bordered box with small text.
- Before reporting, compare the screen with the best screens in the app and with Uber or Bolt. If it would look out of place there, it is not finished.

### Screen layout and safe areas
- Every screen has a header at the top, inside the safe area: the title, a back arrow on the left when there is a previous screen, and a ✕ on the right inside a multi-step flow. Use `StepHeader` for flows and the shared screen header for other screens. Never build a one-off header.
- Content starts at the top, under the header. Never centre a whole screen vertically (`justifyContent: "center"` on the root, or `Classes.container`, which does exactly that). The only exceptions are full-screen loading, empty and error states.
- Never add padding on top of the safe-area insets that pushes the back button down the screen.
- No large unexplained empty areas. A horizontal `ScrollView` used as a chip row gets `flexGrow: 0`, or it stretches and leaves a gap.
- Any screen whose content can be taller than a small phone (iPhone SE / 5.5" Android) scrolls.

### Primary button: fixed at the bottom, above the keyboard
- A screen's main action is one full-width button fixed at the bottom of the screen. It never sits in the middle of the content and never scrolls away.
- Keyboard closed: the button sits at the bottom, above the home indicator (`insets.bottom + layout.footerGapKeyboardClosed`, at least `layout.footerMinBottom`).
- Keyboard open: the button sits just above the keyboard (`layout.footerGapKeyboardOpen`), and the content above it scrolls.
- Reference implementation: `src/scenes/client/auth/login/index.js`. It uses `SafeAreaView edges={["top"]}`, then `KeyboardAvoidingView behavior="padding"`, then a flex `ScrollView` with `keyboardShouldPersistTaps="handled"`, then a footer `View` that tracks whether the keyboard is shown. Once the shared `FormScreen` / `BottomAction` component exists, use it instead of copying this.
- Check every screen with an input in **both** states, keyboard open and keyboard closed.

### Multi-step flows
- Every step of a multi-step flow (rider booking, driver sign-up and onboarding, car form, template form, rating, problem report, and so on) has:
  - a ✕ at the top right that leaves the **whole** flow and returns to where it was opened (for example the carpool home);
  - a back arrow at the top left that goes to the previous step. The Android hardware back button does the same.
- If the user has typed something real (a form, a description), ✕ first asks "Quitter ? Vos informations ne seront pas enregistrées." Simple selections (a corridor, a stop, a date) are discarded without asking.
- Show progress (`StepHeader` dots) when there are 3 or more steps.

### Buttons
- Use the `Button` atom. The primary action is `mode="contained"` in the theme **primary** colour. One primary button per screen.
- Never colour a button green or any non-theme colour. `colors.success` is only for success states: badges, ticks, confirmations.
- Destructive actions (cancel a trip, delete a car) use `colors.error`, are never the screen's main button, and ask for confirmation.
- A button shows `loading` while its request runs and cannot be pressed twice.
- Minimum tap target `layout.minTapTarget` (44×44), including icons (use `hitSlop`).

### Spacing and typography
- Use the tokens in `_styles`: `Spacing.space`, `Spacing.layout` and `Typography.text`. No new raw numbers.
  - Screen side padding `layout.screenPaddingFlow` (20) in flows, `layout.screenPaddingAuth` (24) on auth screens.
  - Gap between sections `layout.sectionGap` (24), between related items `layout.itemGap` (12), inside cards `layout.cardPadding` (16).
  - Text: `text.screenTitle` 24 bold, `text.sectionTitle` 17 semibold, `text.body` 16, `text.bodySmall` 15, `text.secondary` 14, `text.caption` 13. Nothing smaller than `text.min` 12.
- Copy is short, natural French written for the user, never for the developer. No internal words (template, corridor ID, status codes). Prices are formatted "25 000 GNF".
- Errors appear next to what caused them, in plain words, and say what to do next.
- Every list has an empty state that tells the user what to do next. Every load has a visible loading state.

### Colour
- Colours come only from the theme (`useTheme().colors`), so light and dark mode both work. No hex values in screens.
- A missing colour is added to `src/styles/colors.js` for **both** light and dark first. Available beyond the Paper defaults: `primary`, `text`, `textSecondary`, `placeholder`, `inputBorder`, `divider`, `border`, `background`, `surface`, `error`, `success`, `warning`.
- Every changed screen is checked in light and dark mode.

### What riders and drivers may see
The test is common sense: would a normal business show this to that person? If in doubt, don't show it, and ask the owner.

**Riders never see:**
- Mamdoo's recommended price, or any sign of whether the driver changed it ("Prix conseillé" badges, crossed-out prices, "+x %"). Riders see only the price they pay.
- Mamdoo's commission or fees, the driver's earnings, balance or payouts.
- Internal driver data: reliability score, penalties, visibility ranking, late-cancel counts, documents, admin notes.
- The driver's last name. Show first name plus initial ("Mamadou D.").
- Other riders' phone numbers, last names, or where they board or get off.
- Internal IDs, status codes and raw error messages.

**Drivers never see:**
- A rider's last name (first name plus initial only), or the rider's history and ratings from other trips.
- Other drivers' data, prices or earnings.
- Internal ranking, penalty or fraud logic beyond a plain explanation of what affects them.

**Drivers do see:** Mamdoo's recommended price when they set their own (it is advice meant for them), and their own earnings and commission.

**Phone calls:** a rider and the driver of a confirmed booking can call each other, as in ride hailing. The number is only for those two people, only from booking confirmation until the trip ends, and is reached through a call button. It never appears in search results or reaches other riders.

**Enforced at the API.** A field a user must not see is **not sent** by `mamdoo-provider` or `mamdoo-proxy`. Hiding it in the UI is not enough.

### Background location
- Start and stop background location **only** through `_utils/backgroundLocation` (`startTask`, `stopTask`, `sweep`). A registered task survives the screen, the background and restarts until explicitly stopped, so never rely on a ref or a component unmount.
- Run it only while it is needed, like Uber: ride driver while online or on a ride; carpool driver while the trip is in progress; carpool rider from 30 minutes before pickup until the trip ends. Carpool tasks store an end time and stop themselves after it.
- A hook used in several places must not start its own GPS watch in each copy.

### Switching apps
- The app holds three apps: rider, ride-hailing driver, carpool driver. **Every** way of switching, in all three, opens the app choice screen (`app.actions.removeApp()`), labelled "Changer d'application" (`account.changeApp`). Never jump straight into another app with `setApp(...)` from a menu or button.

### Shared components (use them; no copy-pasted layout code)
- `StepHeader` (`_molecules`): header inside the safe area. `onBack` shows the back arrow, `onClose` the ✕, `step`/`totalSteps` the progress dots.
- `FormScreen` + `footerButtonProps` (`_organisms`): any screen with a main action. Pass `header` and `footer`; it handles scrolling and puts the footer button above the keyboard or the home indicator.
- `FormField`, `PhoneInput`, `ChoiceChips` (`_molecules`): text field with hint/error, +224 phone field, one-of-several choice.
- `RatingFlow` (`_organisms`): the after-trip rating, for both sides.
- Helpers: `formatGnf` (`_utils/carpoolPrice`, "25 000 GNF"), `formatTime` / `dayLabel` (`_utils/carpoolTime`, Conakry time), `shortName` (`_utils/personName`, "Mamadou D."), `corridorColor` (`_utils/corridorColor`).
- Plurals: use i18n plural entries (`{ one, other, zero? }`) with `{ count }`, never "(s)".
- `t2()` merges client and partner text one section at a time: a section that exists in both (e.g. `profile`) comes only from partner. Put a key `t2` needs in the partner file.

---

## Security rules (mamdoo-app)

- Everything in the bundle and in `EXPO_PUBLIC_*` is public. No secrets there.
- The app never decides anything that affects money, access or state. It asks the provider.
- Never log tokens, PINs or OTPs. Never keep them in the store longer than needed.
- Background location runs only during an active trip, with the disclosure screen shown first, and stops when the trip ends.

---

## Definition of done (applies to all Mamdoo repos)

- Never write "ready", "done", "working" or "fixed" about anything a user sees unless it has been seen on a real phone, or the owner has looked at it. Tests passing and a web or simulator render do not count.
- Every report ends with a plain list: **checked on a device** / **checked in the simulator or web only** / **not checked**.
- Business rules are enforced in `mamdoo-provider`. A rule that exists only in a UI does not exist.
- Before showing a screen to the owner, ask: would a rider or driver in Conakry, on a mid-range Android phone, find this clear, respectful and easy? If not, it is not finished.
- Work on `develop`. Commit or push only when the owner asks.
- Every deploy step (migration, setting, env var, secret) goes into `deploy.md` at the workspace root.
