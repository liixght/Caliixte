import { BRANCHES } from "../data/branches.js";
import { SKILL_PATHS, SKILL_STEPS } from "../data/skills.js";
import { getRestDayMessage } from "../data/restDayMessages.js";
import { getScheduleForDate } from "../data/trainingSplit.js";
import { asArray } from "./dataWarnings.js";

function localDayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayDayKey(date = new Date()) {
  return localDayKey(date);
}

export function getSplitReminder(trainingSplit, date = new Date()) {
  const schedule = getScheduleForDate(trainingSplit, date);
  if (schedule.isRestDay || schedule.branchIds.length === 0) {
    return {
      kind: "rest",
      title: "Rest day reminder",
      body: getRestDayMessage(date),
      tag: `rest-${localDayKey(date)}`,
      url: "/",
    };
  }

  const labels = schedule.branchIds
    .map((id) => BRANCHES[id]?.name || id)
    .filter(Boolean);
  const dayLabel = labels.length ? `${labels.join(" + ")} day` : "training day";
  return {
    kind: "workout",
    title: `${dayLabel} today`,
    body: `Today is your ${dayLabel}. Keep the momentum going with your planned session.`,
    tag: `split-${localDayKey(date)}`,
    url: "/",
  };
}

export function getRecentSkillReminder(skillSets = []) {
  const recent = [...asArray(skillSets)]
    .filter((entry) => entry?.stepId)
    .sort((a, b) => String(b?.loggedAt || "").localeCompare(String(a?.loggedAt || "")))[0];
  if (!recent) return null;

  const step = SKILL_STEPS[recent.stepId];
  const path = asArray(SKILL_PATHS).find((p) => p?.id === recent.pathId) ||
    asArray(SKILL_PATHS).find((p) => asArray(p?.stepIds).includes(recent.stepId));
  const skillName = step?.name || path?.name || "your skill";
  return {
    kind: "skill",
    title: "Skill practice reminder",
    body: `Keep training ${skillName}. A short practice session today helps lock in progress.`,
    tag: `skill-${recent.stepId}-${localDayKey(new Date())}`,
    url: "/skills/",
  };
}
