# Movement Draft — coach-reviewed

**Status: APPLIED to `data/branches.js` (V1.5).** This file is now the human-readable record of the
review; `data/branches.js` is the source of truth. Edit the JS directly for future changes, or
edit here and ask for it to be re-applied. Each movement may override its target `muscles` and map
its `media` object (`videoUrl`, `posterUrl`, `imageUrl`) directly there; shared muscle slugs and
branch defaults are defined in `data/muscles.js`.

Open item from the review: Pull Phase 6 weighted pull-up was listed at +25% (same as Phase 5).
Applied as **+50%** so the tiers differ — coach to confirm. Bodyweight capture in onboarding
(to compute the load in kg) is noted for the next onboarding pass.

Each phase is a strength tier containing several movements. One movement per phase is the
**★ benchmark** — its target is a proficiency reference. In the current app, every phase remains
open and benchmark performance does not unlock or gate phases. Other movements at that tier are
also logged and visible as training activity.

**Target** = a single set the athlete must complete to count toward proficiency.
Reps for `reps` movements, seconds for `hold` movements. `/side` means per side (unilateral).
All targets are provisional placeholders for the coach to correct.

Phase labels: 1 Foundational · 2 Standard · 3 Strict · 4 Unilateral · 5 Leverage Shift · 6 Elite (the skill)

---

## Coaching decisions I made — please confirm or overrule

1. **Archer is Phase 4 (Unilateral)** in every branch, per your call. That moves the original Phase 4
   movements (decline push-up, box pistol, etc.) elsewhere — see each branch.
2. **Pull ladder restructured.** The original had the full pull-up as the Phase 6 skill, but the
   muscle-up (a future multi-pillar skill) needs Pull ≥ 5, which is impossible if pull-ups only
   arrive at 6. Draft puts the **full pull-up at Phase 3** and makes **weighted pull-up (+50% bodyweight)
   the Phase 6 skill**. This is the biggest deviation from the spec — your decision.
3. **Decline push-up moved to Phase 5.** Elevating the feet shifts centre of mass toward the hands —
   that is a leverage shift, not a unilateral load.
4. **Core Phase 4 "Unilateral" interpreted loosely** — core has few true unilateral movements, so this
   tier uses anti-rotation / single-limb plank work with the full hollow hold as benchmark.
5. **Ranges removed from names** ("Dead hang (20-30s)" → "Dead hang") since the target now lives in
   its own field and the app displays it.

---

## Push — signature skill: One-arm push-up

| Phase            | Movement                                 | Mode | Target  | Notes                                            |
| ---------------- | ---------------------------------------- | ---- | ------- | ------------------------------------------------ |
| 1 Foundational   | Wall push-up                             | reps | 20      |                                                  |
|                  | * High incline push-up                   | reps | 15      | Hands on table/bench height                      |
|                  | Knee push-up                             | reps | 12      |                                                  |
|                  | Scapular push-up                         | reps | 12      | Protraction/retraction in plank — shoulder prep  |
| 2 Standard       | ★ Standard push-up                       | reps | 12      |                                                  |
|                  | Low incline push-up                      | reps | 15      | Hands on step height                             |
|                  | Wide-grip push-up                        | reps | 12      |                                                  |
|                  | Slow eccentric push-up (Negative Pushup) | reps | 8       | 3–5s lowering                                    |
| 3 Strict         | Diamond push-up                          | reps | 12      | Narrow base                                      |
|                  | Close-grip push-up                       | reps | 12      | Hands under shoulders, elbows tucked             |
|                  | Decline Pushup                           | reps | 12      | Feet Elevated                                    |
|                  | Deep push-up                             | reps | 12      | Hands on blocks/parallettes/chairs — greater ROM |
|                  | * Pike push-up                           | reps | 10      | Vertical pushing prep (feeds future handstand)   |
| 4 Unilateral     | ★ Archer push-up                         | reps | 6 /side |                                                  |
|                  | Uneven push-up                           | reps | 8 /side | One hand on block/ball                           |
|                  | Typewriter push-up                       | reps | 6       | Side-to-side at the bottom                       |
|                  | Assisted one-arm push-up                 | reps | 6 /side | Free hand on elevated support                    |
| 5 Leverage Shift | ★ Pseudo-planche push-up                 | reps | 8       | Hands at hips, lean forward                      |
|                  | Decline push-up                          | reps | 15      | Feet elevated                                    |
|                  | Incline one-arm push-up                  | reps | 6 /side | Hand on bench, COM shifted over one arm          |
|                  | One-arm push-up negative                 | reps | 5 /side | Eccentric only, 3–5s                             |
| 6 Elite          | ★ One-arm push-up                        | reps | 5 /side | **The skill**                                    |
|                  | Decline one-arm push-up                  | reps | 3 /side | Beyond the skill                                 |

## Pull — signature skill: Weighted pull-up (see decision 2)

| Phase            | Movement                                                                                                                                                    | Mode | Target  | Notes                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------- | --------------------------------- |
| 1 Foundational   | ★ Dead hang                                                                                                                                                 | hold | 30s     |                                   |
|                  | Active hang                                                                                                                                                 | hold | 20s     | Scapulae depressed                |
|                  | Scapular pull-up                                                                                                                                            | reps | 10      |                                   |
|                  | Band pull-apart/Face Pulls                                                                                                                                  | reps | 30      | Upper-back prep                   |
| 2 Standard       | Inverted row                                                                                                                                                | reps | 12      |                                   |
|                  | Feet-elevated inverted row                                                                                                                                  | reps | 10      |                                   |
|                  | * Chin-up                                                                                                                                                   | reps | 10      |                                   |
|                  | Band-assisted pull-up                                                                                                                                       | reps | 8       |                                   |
|                  | Negative pull-up                                                                                                                                            | reps | 5       | 5s lowering                       |
| 3 Strict         | ★ Pull-up                                                                                                                                                   | reps | 8       | Full ROM, dead-hang start         |
|                  | Wide-grip pull-up                                                                                                                                           | reps | 6       |                                   |
|                  | Commando pull-up                                                                                                                                            | reps | 6 /side |                                   |
| 4 Unilateral     | ★ Archer pull-up                                                                                                                                            | reps | 5 /side |                                   |
|                  | Typewriter pull-up                                                                                                                                          | reps | 5       |                                   |
|                  | Band-assisted one-arm pull-up                                                                                                                               | reps | 5 /side |                                   |
| 5 Leverage Shift | ★ Chest-to-bar pull-up                                                                                                                                      | reps | 5       | Explosive — direct muscle-up prep |
|                  | L-sit pull-up                                                                                                                                               | reps | 6       | COM shifted forward               |
|                  | Weighted pull-up (+25% BW)                                                                                                                                  | reps | 5       |                                   |
|                  | Tuck front-lever row                                                                                                                                        | reps | 6       | Feeds future front lever          |
| 6 Elite          | ★ Weighted pull-up (+50% BW) (I think we should also calculate this from the app, we can take their bodyweight in the onboarding and calculate it for them) | reps | 3       | **The skill**                     |
|                  | One-arm pull-up negative                                                                                                                                    | reps | 3 /side |                                   |
|                  | * One-arm pull-up                                                                                                                                           | reps | 1 /side | Beyond the skill                  |

## Legs — signature skill: Full pistol squat

| Phase            | Movement                | Mode | Target   | Notes                               |
| ---------------- | ----------------------- | ---- | -------- | ----------------------------------- |
| 1 Foundational   | ★ Bodyweight squat      | reps | 20       |                                     |
|                  | Box squat               | reps | 15       | Sit-to-stand control                |
|                  | Glute bridge            | reps | 15       |                                     |
|                  | Wall sit                | hold | 45s      |                                     |
| 2 Standard       | ★ Split squat           | reps | 12 /side |                                     |
|                  | Reverse lunge           | reps | 12 /side |                                     |
|                  | Forward lunge           | reps | 12 /side |                                     |
|                  | Step-up                 | reps | 12 /side | Knee height                         |
| 3 Strict         | ★ Bulgarian split squat | reps | 10 /side | Rear foot elevated                  |
|                  | Deep paused squat       | reps | 12       | Full ROM, 2s pause                  |
|                  | Cossack squat           | reps | 8 /side  | Lateral, greater ROM                |
|                  | Walking lunge           | reps | 20       | Total steps                         |
| 4 Unilateral     | ★ Box pistol squat      | reps | 8 /side  | Sit to box, stand on one leg        |
|                  | Assisted pistol squat   | reps | 8 /side  | Holding a pole/door frame           |
|                  | Beginner shrimp squat   | reps | 8 /side  | Rear foot held, touch knee          |
|                  | Skater squat            | reps | 8 /side  |                                     |
| 5 Leverage Shift | ★ Elevated pistol squat | reps | 5 /side  | Stand on box, free leg hangs        |
|                  | Pistol squat negative   | reps | 5 /side  | Eccentric only                      |
|                  | Assisted sissy squat    | reps | 8        | COM shifted back — knee/quad torque |
|                  | Full shrimp squat       | reps | 5 /side  |                                     |
| 6 Elite          | Pistol squat            | reps | 5 /side  | Beyond the skill                    |
|                  | Weighted pistol squat   | reps | 3 /side  | Beyond the skill                    |
|                  | * Dragon pistol squat   | reps | 3 /side  | **The skill**                       |

## Core — signature skill: Dragon flag

| Phase            | Movement                    | Mode | Target    | Notes                                                                                                         |
| ---------------- | --------------------------- | ---- | --------- | ------------------------------------------------------------------------------------------------------------- |
| 1 Foundational   | ★ Forearm plank             | hold | 45s       |                                                                                                               |
|                  | Side plank                  | hold | 30s /side |                                                                                                               |
|                  | Abs Flexes                  | hold | 30s       | Focus on breathing and engage your abs consistently trying to flex it harder and harder till the time elapses |
| 2 Standard       | ★ Long-lever plank          | hold | 30s       | Hands forward of shoulders                                                                                    |
|                  | Straight-arm plank          | hold | 45s       |                                                                                                               |
|                  | Reverse crunch              | reps | 15        |                                                                                                               |
|                  | Hanging knee raise          | reps | 10        |                                                                                                               |
| 3 Strict         | ★ Hollow body tuck hold     | hold | 30s       |                                                                                                               |
|                  | Tuck hollow rocks           | reps | 15        |                                                                                                               |
|                  | Lying leg raise             | reps | 12        |                                                                                                               |
|                  | Hanging bent-knee leg raise | reps | 10        |                                                                                                               |
| 4 Unilateral     | ★ Full hollow body hold     | hold | 45s       | See decision 4                                                                                                |
|                  | Plank shoulder taps         | reps | 20        | Anti-rotation, single-arm support                                                                             |
|                  | Copenhagen plank            | hold | 20s /side |                                                                                                               |
|                  | Hanging straight-leg raise  | reps | 8         |                                                                                                               |
| 5 Leverage Shift | ★ L-sit                     | hold | 15s       |                                                                                                               |
|                  | Tuck L-sit                  | hold | 20s       |                                                                                                               |
|                  | Toes-to-bar                 | reps | 8         |                                                                                                               |
|                  | Tuck dragon flag            | reps | 6         |                                                                                                               |
| 6 Elite          | ★ Dragon flag               | reps | 5         | **The skill**                                                                                                 |
|                  | Dragon flag negative        | reps | 5         | 5s lowering                                                                                                   |
|                  | V-sit                       | hold | 10s       | Beyond the skill, requires flexibility                                                                        |

---

## How to review

- Change any name, target, or tier. Move rows between phases. Delete what you'd never programme.
- Mark a different ★ if you'd test a different movement to decide progression.
- Anything you're unsure of, leave a `?` in the row and we'll talk.

The reviewed movement catalog is applied in `data/branches.js`. Guided phase exercise selections are configured separately in `data/workoutPrograms.js`; skill roadmaps live in `data/skills.js`.
