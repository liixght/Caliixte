# Skill roadmaps

The Skills screen is a difficulty-banded catalog that opens one focused, ordered progression at a time. Difficulty labels help athletes browse; they are not gates. Later steps remain accessible, and a movement that supports one skill is not automatically a prerequisite for another.

## Coach-editable data

Edit `data/skills.js`:

- `SKILL_PATHS` defines each goal, category, browsing difficulty, summary, ordered `stepIds`, and starting source reference.
- `SKILL_STEPS` defines each reusable step's name, metric mode (`hold` or `reps`), cue, and any exact existing movement IDs that can count as relevant evidence.
- A step can appear in multiple paths. Its practice history and achieved state are shared by its stable step ID.

Keep step IDs stable once athletes have logged them. Logs are persisted in `store/useSessionStore.js`; changing an ID later would require a migration to preserve its history.

## Progress behavior

- Logging a hold or rep set records practice for that exact step and shows its set count and best recorded metric.
- Existing branch sets count only when the step explicitly lists their movement ID in `linkedMovementIds`. For example, a straight-arm plank set can support the plank step; unrelated push work is not credited to planche skill milestones.
- Athletes can mark a step achieved or undo that status. Practice logs do not automatically claim mastery; this initial data does not define coach-approved numerical mastery thresholds.
- Achievements and skill-specific practice sets persist locally, separately from branch phase logs.

## Sources and coach review

Source links in `SKILL_PATHS` are research starting points, not a claim that the exact app sequence or coaching cues are universally accepted. Review progression order, readiness criteria, and cues before changing the path. Store the reviewed guidance in this file rather than fetching third-party pages at runtime.

Initial references:

- [Bodyweight Fitness — Frog Stand / Crow Pose](https://bodyweight.fitness/movements/frog_stand_crow_pose)
- [Bodyweight Fitness — Elbow Lever](https://bodyweight.fitness/movements/elbow_lever)
- [Bodyweight Fitness — Planche](https://bodyweight.fitness/movements/planche)
