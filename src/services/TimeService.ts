import type { Increment } from "../types"

const VALID_INCREMENTS: Increment[] = [5, 10, 15]
const DEFAULT_INCREMENT: Increment = 15

export const TimeService = {
  /**
   * Generates all HH:MM time strings for a full 24-hour period at the given increment.
   * Falls back to 15-minute increment if the value is invalid.
   */
  generateSuggestions(increment: Increment): string[] {
    const safeIncrement: Increment = VALID_INCREMENTS.includes(increment)
      ? increment
      : DEFAULT_INCREMENT

    const suggestions: string[] = []
    const totalMinutes = 24 * 60

    for (let minutes = 0; minutes < totalMinutes; minutes += safeIncrement) {
      const hh = String(Math.floor(minutes / 60)).padStart(2, "0")
      const mm = String(minutes % 60).padStart(2, "0")
      suggestions.push(`${hh}:${mm}`)
    }

    return suggestions
  },

  /**
   * Filters a suggestion list to those starting with the given prefix.
   */
  filterSuggestions(suggestions: string[], prefix: string): string[] {
    if (!prefix) return suggestions
    return suggestions.filter((s) => s.startsWith(prefix))
  },
}
