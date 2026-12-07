// Date helpers for the announcements feed: day groups with Slack-style divider labels.

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const DAY_MS = 24 * 60 * 60 * 1000;

function ordinal(n) {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"}`;
}

// "Today", "Yesterday", "Wednesday, November 4th", plus the year when it isn't this year.
export function dayLabel(date, now = new Date()) {
  if (!date) return "Undated";
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
  const month = date.toLocaleDateString("en-US", { month: "long" });
  const year = date.getFullYear() === now.getFullYear() ? "" : `, ${date.getFullYear()}`;
  return `${weekday}, ${month} ${ordinal(date.getDate())}${year}`;
}

export const timeLabel = (date) => date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

// The date an announcement is shown and grouped under (the feed is ordered by it), or null if
// the record has no usable date.
export function shownAt(announcement) {
  const date = new Date(announcement.updatedAt || announcement.createdAt);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Edited if it changed more than a minute after it was posted.
export const isEdited = (announcement) =>
  Boolean(announcement.createdAt && announcement.updatedAt) &&
  new Date(announcement.updatedAt) - new Date(announcement.createdAt) > 60 * 1000;

// Consecutive announcements on the same calendar day share one divider.
export function groupByDay(announcements) {
  const groups = [];
  for (const announcement of announcements) {
    const date = shownAt(announcement);
    const key = date ? startOfDay(date).getTime() : "undated";
    const last = groups[groups.length - 1];
    if (last?.key === key) last.items.push(announcement);
    else groups.push({ key, date, items: [announcement] });
  }
  return groups;
}
