import { EVENT_TYPES } from "./constants";

const penalties = EVENT_TYPES.reduce((acc, type) => {
  acc[type.key] = type.penalty;
  return acc;
}, {});

export function calculateScore(events) {
  const totalPenalty = events.reduce((sum, event) => sum + (penalties[event.key] || 0), 0);
  return Math.max(0, 100 - totalPenalty);
}

export function getSafetyRating(score) {
  if (score >= 90) return "Excellent";
  if (score >= 75) return "Good";
  if (score >= 60) return "Moderate";
  return "Risky";
}

export function getEventPenalty(key) {
  return penalties[key] || 0;
}
