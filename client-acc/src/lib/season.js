// Christmas decorations show from Dec 20 to Dec 26 (inclusive, local date), every year.
export function isChristmasSeason(date = new Date()) {
  return date.getMonth() === 11 && date.getDate() >= 20 && date.getDate() <= 26;
}
