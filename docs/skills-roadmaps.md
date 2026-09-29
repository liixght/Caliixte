# Skill roadmaps

The Skills screen is a difficulty-banded catalog that opens one focused, ordered progression at a time. Difficulty labels help athletes browse; they are not gates. Later steps remain accessible, and a movement that supports one skill is not automatically a prerequisite for another.

## Coach-editable data

Edit `data/skills.js`:

- `SKILL_PATHS` defines each goal, category, browsing difficulty, summary, ordered `stepIds`, and starting source reference.
- `SKILL_STEPS` defines each reusable step's name, metric mode (`hold` or `reps`), cue, target muscle slugs, media URLs, regression cues, and any exact existing movement IDs that can count as relevant evidence. Map images/video for a progression directly in that step's `media` object.
- A step can appear in multiple paths. Its practice history and achieved state are shared by its stable step ID.

The Skills catalog and roadmap screens use the local background `public/images/greek-statue-skills.png`. Skill-card poster images are currently inherited from the final progression step in each path: `app/skills/page.js` looks up `SKILL_STEPS[path.stepIds[path.stepIds.length - 1]].media`. To change a card poster, update that step's `media.posterUrl` (or `imageUrl`) in `data/skills.js`. If two paths end on the same step, they share that poster; step posters are reusable, not path-specific.

Keep step IDs stable once athletes have logged them. Logs are persisted in `store/useSessionStore.js`; changing an ID later would require a migration to preserve its history.

## Progress behavior

- Logging a hold or rep set records practice for that exact step and shows its set count and best recorded metric.
- Existing branch sets count only when the step explicitly lists their movement ID in `linkedMovementIds`. For example, a straight-arm plank set can support the plank step; unrelated push work is not credited to planche skill milestones.
- Athletes can mark a step achieved or undo that status. Marking a step with fewer than three logged sets asks for confirmation, but does not block athletes who already know the skill. Practice logs do not automatically claim mastery.
- Achievements and skill-specific practice sets persist locally, separately from branch phase logs.
- Each roadmap step opens a dedicated practice screen with coaching cues, easier variations, a flexible rep/hold logger, target-muscle strip, and shared video presentation. Per-step visual sources belong in `SKILL_STEPS[id].media`; use remote `videoUrl` values and optional `posterUrl` / `imageUrl` values rather than bundling video files. Hosting/backend provider remains undecided.
- The Strength screen background is `public/images/greek-statue-back.png`; skill roadmaps use `public/images/greek-statue-skills.png`. Both are decorative backdrops and do not replace the per-card media fields.

## Sources and coach review

Source links in `SKILL_PATHS` are research starting points, not a claim that the exact app sequence or coaching cues are universally accepted. Review progression order, readiness criteria, and cues before changing the path. Store the reviewed guidance in this file rather than fetching third-party pages at runtime.

Initial references:

- [Bodyweight Fitness — Frog Stand / Crow Pose](https://bodyweight.fitness/movements/frog_stand_crow_pose)
- [Bodyweight Fitness — Elbow Lever](https://bodyweight.fitness/movements/elbow_lever)
- [Bodyweight Fitness — Planche](https://bodyweight.fitness/movements/planche)
