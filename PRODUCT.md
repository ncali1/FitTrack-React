# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(A mobile-first PWA, also wrapped as iOS/Android apps with Capacitor. The native shells host
the same web UI, so the design language is web, tuned for phones.)

## Users

Today: one lifter, the owner, training alone with the app on their own phone. Later: other
self-coached lifters, so the design must be able to go public (stores or a shared link)
without another redesign. They use it mid-workout, between sets, often one-handed, in gyms
and at home, at any hour.

## Product Purpose

Plan a training week, run each session set by set (log → rest → next, with supersets), log
cardio and body weight, and see progress and personal records over time. Success is a
session logged with no friction and a training history the lifter trusts and comes back to.

## Positioning

Local-first and private: every feature works offline with no account, all data lives on the
device, with no analytics or tracking. Cloud sync (Supabase) is optional and never required.
Any routine can be done on any day; the app adapts to the lifter rather than to a fixed plan.

## Operating Context

- Mid-set use: glances of a few seconds, sweaty hands, phone on a bench or floor, bright gym
  lights or a dim garage. Numbers and the next action must read instantly.
- Rest periods are timed; the screen is kept awake during guided sessions.
- Five areas, each a bottom-nav tab with its own job: **Home** (today's plan, streak, week
  completion, body weight), **Train** (checklist, guided session, cardio), **Library**
  (searchable exercise catalog with 3D figure previews), **Progress** (charts, PRs, weekly
  totals, body-weight trend), **Profile** (lifetime stats, routines, weekly plan builder,
  preferences, data & account). Plus a three-step onboarding shown once.

## Capabilities and Constraints

- React 19 + Tailwind v4 tokens in `src/index.css`; Chart.js charts read tokens via
  `chartTheme.ts`; the 3D figure reads `--color-figure-*` tokens via `getComputedStyle`.
- Vocabulary: UI "Routine" = `WorkoutTemplate`; UI "Program / weekly plan" = `Routine`.
- Must keep: the five bottom-nav tabs (order and job), and the 3D exercise figure / muscle
  diagram.
- Units always go through the user's weight and distance preferences.
- Tap targets at least 44px; respects reduced motion; no hover-only affordances.
- Undecided: app name/branding beyond "FitTrack"; whether the app stays dark-only.

## Brand Commitments

- Name: FitTrack.
- The owner's direction for the redesign: backgrounds that are not flat solid colour; less
  generic, more character; each tab has its own feel so you know where you are at a glance.
- Must not feel: too busy mid-workout (nothing that hurts reading numbers or hitting
  buttons during a set), or like the generic fitness-app look (neon on black, gradient
  blobs, glassy cards).

## Evidence on Hand

- Built-in exercise catalog (`src/data/workoutLibrary.ts`) and the 3D figure previews.
- App icons in `public/icons/`.
- No testimonials, users, metrics or press exist; never invent them.

## Product Principles

1. The set in progress comes first: anything decorative yields to the number and the next tap.
2. Offline, private, no account needed: nothing may depend on the network or a sign-in.
3. Know where you are: each area should be recognisable at a glance.
4. Respect the lifter's data: destructive actions confirm, backups cover everything.

## Accessibility & Inclusion

Readable in poor gym lighting and at arm's length; 44px targets; reduced-motion honoured;
real buttons and labels (tests query by role and label).
