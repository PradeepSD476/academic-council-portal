import { isChristmasSeason } from "../../lib/season";

// Renders its children only during the Christmas window (Dec 20–26).
export default function ChristmasOnly({ children }) {
  return isChristmasSeason() ? children : null;
}
