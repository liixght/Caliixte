# Caliixte

Caliixte is a local-first training app for strength, calisthenics skills, and general fitness. It combines coach-configurable strength-phase workouts, skill roadmaps, and guided cardio/interval sessions, with athlete progress saved in the browser.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Useful checks:

```bash
npm run lint
npm run build
```

## Main screens

- **Strength** (`/`): browse Push, Pull, Legs, and Core phases, open the phase sheet, and start a guided strength workout. The phase sheet and its start action layer above the bottom navigation.
- **Skills** (`/skills`): browse skill paths, follow ordered roadmaps, and log practice against individual progression steps. A Greek statue background is used behind the catalog and roadmaps.
- **Fitness** (`/fitness`): start Run/Jog directly, or prepare a guided HIIT, Tabata, or Age Well: Strength & Mobility preset. The workout screen has the actual start action and a five-second “Starting in…” countdown; timed sessions show one movement at a time and auto-advance through work and blue-themed recovery intervals. Run/Jog remains elapsed-time tracking.
- **Profile** (`/profile`): view athlete progress and open the dedicated Settings screen. The Danger Zone opens a strict username-phrase confirmation dialog before clearing progress. In development, Settings also includes **Back to onboarding**, which resets the local profile without deleting history.

Strength sets, completed workouts, skill practice and achievements, and fitness session history are persisted locally with Zustand. There is no account or backend synchronization yet. App-owned confirmations use in-app dialogs; resetting progress does not log the athlete out.

## Coach-editable training data

- `data/muscles.js` is the canonical branch-to-muscle mapping used by the profile heatmap and muscle diagrams.
- `data/branches.js` defines the movement catalog and phase benchmarks; movement entries can override target muscles and map media URLs.
- `data/workoutPrograms.js` selects movements for guided workouts and defines prescription defaults.
- `data/skills.js` defines skill paths, ordered progression steps, coaching cues, target muscles, and per-step media URLs. Practice evidence and achieved steps are stored separately from branch-phase progression. Skill catalog cards currently inherit the poster from the final step in each path; see [`docs/skills-roadmaps.md`](docs/skills-roadmaps.md).

For each movement or skill progression, map optional video/poster/image sources in its `media` object. Cards use `posterUrl` first and fall back to `imageUrl`; with neither URL set, the existing card appearance is unchanged. Video URLs should point to remote hosting; do not add full demonstration videos to the app bundle. Screen backgrounds are local files in `public/images/` (`greek-statue-back.png` for Strength and `greek-statue-skills.png` for Skills).

`data/fitness.js` defines Fitness categories, preset exercises, required equipment, interval formats, and cited health resources. Set `format.workSeconds`, `format.restSeconds`, and `format.rounds` to configure guided intervals. Review the starter programming with a qualified coach before production use. See [`docs/fitness-workouts.md`](docs/fitness-workouts.md) for the interval runner and [`docs/skills-roadmaps.md`](docs/skills-roadmaps.md) for skill data and poster guidance.
