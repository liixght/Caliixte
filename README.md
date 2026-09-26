# Caliixte

Caliixte is a local-first calisthenics training app. It combines coach-configurable strength-phase workouts with skill roadmaps that save practice logs and milestone progress in the browser.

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

- **Branch** (`/`): browse Push, Pull, Legs, and Core phases and start a guided phase workout.
- **Skills** (`/skills`): browse skill paths and log practice against individual progression steps.
- **Profile** (`/profile`): view the athlete profile and training history.

Workout and skill records, profile preferences, and achieved skill steps are persisted locally with Zustand. There is no account or backend synchronization yet.

## Coach-editable training data

- `data/branches.js` defines the branch movement catalog and phase benchmarks.
- `data/workoutPrograms.js` selects movements for guided workouts and defines prescription defaults.
- `data/skills.js` defines skill paths, ordered progression steps, coaching cues, and source references. Practice evidence and achieved steps are stored separately from branch-phase progression.

See [`docs/skills-roadmaps.md`](docs/skills-roadmaps.md) for how to review and edit the skill progressions.
