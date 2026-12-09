<!--
Sync Impact Report (1.5.0)
- Version change: 1.4.2 → 1.5.0 (MINOR: constraints and workflow brought up to date)
- UI language: Russian and English (English shipped after the MVP)
- Theme: light only for now; tokens stay mandatory for the dark theme on the roadmap
- Development Workflow: mockups live in kanga-redesign.pen; every screen is checked in the
  simulator before it is called done; docs/ROADMAP.md holds the plan beyond the current spec

Sync Impact Report (1.4.2)
- Version change: 1.4.1 → 1.4.2 (PATCH: naming)
- Project renamed Keeptab → "Kanga" (Keeptab and Keeptabs were taken); branding built around a kangaroo

Sync Impact Report (1.4.1)
- Version change: 1.4.0 → 1.4.1 (PATCH: naming)
- Project name resolved: "Keeptab" (TODO(PROJECT_NAME) closed)

Sync Impact Report (1.4.0)
- Version change: 1.3.0 → 1.4.0 (MINOR: stack constraint changed)
- Technology and Platform Constraints: domain data moves to expo-sqlite + Drizzle ORM;
  Zustand + AsyncStorage now only for settings and the rates cache
- Reason: owner approved SQLite so years of expenses stay fast (single-row writes, month queries)

Sync Impact Report (1.3.0)
- Version change: 1.2.0 → 1.3.0 (MINOR: workflow rule added)
- Development Workflow: mandatory `unslop` pass on every UI task; small mockup deviations allowed

Sync Impact Report (1.2.0)
- Version change: 1.1.0 → 1.2.0 (MINOR: constraints expanded)
- Technology and Platform Constraints: the MVP stays Russian-only with a light theme, but
  translation keys and theme tokens are now required so that languages and a dark theme can be
  added later without rewriting screens
- Principle III: "text is neutral and dark" reworded so it holds for a future dark theme

Sync Impact Report (1.1.0)
- Version change: 1.0.0 → 1.1.0 (MINOR: Principle I narrowed)
- Principle I: service favicons removed from allowed network calls; only exchange rates remain
- Stack: expo-image (favicon cache) removed
- Reason: owner dropped the service directory and logos; recurring payments use a letter
  circle with a user-picked color

Sync Impact Report (1.0.0)
- Version change: (template, unversioned) → 1.0.0
- Modified principles: all placeholders replaced (initial ratification)
  - [PRINCIPLE_1_NAME] → I. Local-Only Data
  - [PRINCIPLE_2_NAME] → II. Design Before Code (NON-NEGOTIABLE)
  - [PRINCIPLE_3_NAME] → III. Calm Screens
  - [PRINCIPLE_4_NAME] → IV. Currency Honesty
  - [PRINCIPLE_5_NAME] → V. Interview-Grade TypeScript
- Added principles: VI. Expo Go Compatibility, VII. Accessible by Default
- Added sections: Technology and Platform Constraints, Development Workflow
- Removed sections: none
- Templates: plan/spec/tasks templates read this file at runtime; not modified here
- Deferred TODOs:
  - TODO(PROJECT_NAME): final app name not chosen ("Subtracker" no longer fits after the
    pivot to full expense tracking); "Expense Tracker" is the working name
-->

# Kanga Constitution

## Core Principles

### I. Local-Only Data

All user data (wallets, expenses, categories, recurring payments, debts, settings) MUST be
stored on the device only. There is no backend, no account, no authentication, no analytics
SDK and no remote sync. The only allowed network call is fetching public currency exchange
rates, which carries no user data and MUST degrade gracefully offline (last cached rates).

Rationale: the app ships to Google Play with a "data stays on your device" privacy policy,
and the scope must fit a solo portfolio project.

### II. Design Before Code (NON-NEGOTIABLE)

No screen or feature is implemented until its concept and mockup have been explicitly
approved by the project owner. Scaffolding, package installation and code generation MUST
NOT start on the basis of a brief alone. Every implementation step is announced before it
starts and followed by instructions on how to verify it on the phone.

Rationale: the owner iterates on product decisions; code written ahead of agreement is waste.

### III. Calm Screens

Each card or screen section shows at most one key number. Screens MUST NOT show derived
extras that the owner did not ask for: no yearly projections, no per-row converted amounts,
no "rate as of" dates, no secondary totals. Group headers carry labels, not sums. Shares
of a whole are shown as percentages. Text is neutral (dark on the light theme, light on the
dark theme). Color is reserved for icons, category markers and the single primary card. Colored text on tinted backgrounds is forbidden.

Rationale: the owner explicitly rejected number-heavy layouts as confusing.

### IV. Currency Honesty

Every amount is stored and displayed in its own currency, exactly as entered. An expense
inherits the currency of the wallet it is paid from. Conversion into the base currency
(chosen in settings) is used only for aggregate totals that combine several currencies,
and such a total MUST be prefixed with "≈". A converted value MUST never replace or sit
next to an original amount in a list row.

Rationale: "12,99 €" must read as 12,99 €; conversion is an estimate and must look like one.

### V. Interview-Grade TypeScript

- TypeScript `strict` mode is mandatory; `any` and non-null assertions require a comment
  justifying them.
- Code is organized as `src/app/` (Expo Router routes), `src/entities/<entity>` (types, store,
  selectors) and `src/shared/{ui,lib}`. A module does one job; route files stay thin.
- Domain logic (period math, date shifting, totals, conversion) lives in pure functions,
  separate from React components, and SHOULD be covered by unit tests.
- Forms are validated with schemas (`zod`); persisted state has a typed, versioned shape.
- Identifiers, code and comments are in English.

Rationale: the codebase is shown at React Native interviews and must read as professional work.

### VI. Expo Go Compatibility

Every dependency MUST run in Expo Go on the current stable Expo SDK until the owner approves
a switch to a development build. Packages are added with `npx expo install` so that versions
match the SDK. The SDK version is verified, never guessed.

Rationale: the owner tests on a physical phone through Expo Go during development.

### VII. Accessible by Default

Touch targets are at least 44×44 pt. Text contrast is at least 4.5:1. Icon-only controls
carry an accessibility label. Color is never the only carrier of meaning (for example,
overdue debts are marked by text or an icon too).

Rationale: these are baseline quality checks for a store-published app.

## Technology and Platform Constraints

- Platform: Android first (Google Play, AAB built with EAS Build); iOS is not a target yet.
- Stack: Expo (current stable SDK), Expo Router, `expo-sqlite` with Drizzle ORM for domain
  data (wallets, operations, categories, recurring payments, debts), Zustand with `persist`
  over `@react-native-async-storage/async-storage` for settings and the rates cache only,
  `react-hook-form` + `zod`, `date-fns`,
  `expo-notifications` (local notifications only),
  `react-native-reanimated`.
- MMKV and other native modules that need a development build are out of scope (Principle VI).
- UI languages: Russian and English. Every user-facing string MUST go through typed translation
  keys in both dictionaries, never hardcoded in components.
- Theme: light only for now. Every color MUST come from theme tokens, never a literal in a
  component, so that the dark theme on the roadmap can be added without touching screens.
- The project folder lives outside Google Drive or any other synced folder.

## Development Workflow

- Work proceeds through Spec Kit: constitution → specify → clarify → plan → tasks → implement,
  one folder per feature in `specs/`. Implementation starts only after the owner says so
  (Principle II). `docs/ROADMAP.md` holds the order of features beyond the current spec.
- Mockups live in `kanga-redesign.pen`; a screen is drawn and approved there before its code.
- Every screen that gets written or changed is checked in the iOS simulator with a screenshot
  before it is called done; Android is checked on a phone before every APK.
- Each step is small: announce it, do it, explain how to check it on the phone.
- Every screen or UI component that gets written or changed goes through an `unslop` skill
  pass before its task is done. Small deviations from the approved mockups that this pass
  produces are allowed; the approved structure and Principle III stay binding.
- Commits are small and meaningful, one logical change each, with conventional prefixes
  (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`).
- React Native-specific concepts are explained briefly the first time they appear: the owner
  is an experienced React developer who is new to React Native.
- Communication with the owner is in Russian and concise.

## Governance

This constitution overrides other practices and briefs for this project. `CONCEPT.md` holds
the product concept; when the two disagree on product scope, the owner decides and both are
updated. Amendments are made through `/speckit-constitution` with the owner's approval and are
versioned semantically: MAJOR for removing or redefining a principle, MINOR for adding a
principle or materially expanding guidance, PATCH for wording fixes. Every plan
(`/speckit-plan`) and analysis (`/speckit-analyze`) MUST check compliance with these
principles. Any deviation requires a written justification in the plan.

**Version**: 1.5.0 | **Ratified**: 2026-11-28 | **Last Amended**: 2026-12-01
