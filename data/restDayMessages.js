export const REST_DAY_MESSAGES = [
  "Today is your day off—you earned it. Recovery is part of the work.",
  "Rest well. Your body is building strength between sessions.",
  "A lighter day still moves you forward. Enjoy your recovery.",
  "Take the day to recharge. You’ll be ready for the next session.",
];

export function getRestDayMessage(date = new Date()) {
  const index = Math.abs(date.getDate() + date.getMonth() + date.getFullYear()) % REST_DAY_MESSAGES.length;
  return REST_DAY_MESSAGES[index];
}
