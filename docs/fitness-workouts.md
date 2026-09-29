# Fitness workouts and intervals

The Fitness screen lives at `app/fitness/page.js`; workout definitions and safety references live in `data/fitness.js`. The app stores sessions locally through `store/useSessionStore.js`.

## Activities

- **Run / Jog** starts a simple elapsed-time session immediately. It does not track GPS or distance.
- **HIIT**, **Tabata**, and **Age Well: Strength & Mobility** open workout libraries. Choose **Prepare workout** to open its dedicated preparation screen with equipment, safety notes, guidance, and the first movement. The actual **Start workout** action is on that screen; pressing it begins a five-second “Starting in…” countdown before the session timer starts. The runner then presents one movement at a time, shows its cue and demonstration placeholder, and advances automatically through configured work and recovery periods.

## Editing presets and timing

Edit the matching activity entry in `FITNESS_ACTIVITIES` or workout array in `FITNESS_WORKOUTS` in `data/fitness.js`.

A timed workout uses this `format` shape:

```js
format: {
  workSeconds: 20,
  restSeconds: 10,
  rounds: 8,
  label: "20 sec work · 10 sec recovery · 8 rounds",
}
```

- `workSeconds` is the duration of each movement interval.
- `restSeconds` is the recovery between movement intervals. No extra recovery segment is added after the final movement.
- `rounds` repeats the whole exercise sequence. For a single-exercise Tabata preset, eight rounds produce eight 20-second work intervals with 10-second recovery between them.
- Every exercise entry includes an `id`, display `name`, coaching `cue`, target/metric description, and optional `media` object. The active movement's optional demonstration is shown in the runner rather than listing a video for every movement before the start button.
- `equipment` is shown before and during the workout. Keep it accurate and include support equipment for balance or older-adult activities.

The current HIIT and Tabata prescriptions use their configured short work/rest periods. Age Well presets use gentle 30-second movement and 30-second recovery intervals. Every recovery interval uses the same distinct blue rest palette as the Strength workout runner; keep that visual treatment consistent for future rest timers. Athletes can pause, resume, finish early, or discard a session. The interval position is derived from the persisted session timer, so pausing does not consume an interval and an active session can resume after returning to the app.

## Safety and sources

Each activity's `safetyNote` appears before the workout list, and `sources` links to the health/fitness resources used to shape the starter routines. Exercise selection, work duration, recovery, progression, equipment, and safety copy are coach-editable. Have a qualified coach review programming before production use; older adults and anyone with health or balance concerns should follow individualized professional guidance.
