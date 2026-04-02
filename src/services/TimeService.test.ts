import { describe, it } from "vitest"
import * as fc from "fast-check"
import { TimeService } from "./TimeService"
import type { Increment } from "../types"

describe("TimeService property tests", () => {
  // Feature: daily-activity-logger, Property 4: Time suggestions cover full 24-hour period
  // Validates: Requirements 2.1, 2.2, 2.4
  it("Property 4: generateSuggestions returns exactly (24 * 60) / increment entries covering the full 24-hour period", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(5, 10, 15) as fc.Arbitrary<Increment>,
        (increment) => {
          const suggestions = TimeService.generateSuggestions(increment)
          const expectedCount = (24 * 60) / increment

          // Correct number of slots
          if (suggestions.length !== expectedCount) return false

          // First slot must be "00:00"
          if (suggestions[0] !== "00:00") return false

          // Last slot must be the last minute-slot before 24:00
          const lastMinutes = (24 * 60) - increment
          const expectedLast =
            String(Math.floor(lastMinutes / 60)).padStart(2, "0") +
            ":" +
            String(lastMinutes % 60).padStart(2, "0")
          if (suggestions[suggestions.length - 1] !== expectedLast) return false

          return true
        },
      ),
      { numRuns: 100 },
    )
  })

  // Feature: daily-activity-logger, Property 5: Time suggestion prefix filtering
  // Validates: Requirements 2.5
  it("Property 5: filterSuggestions returns exactly the suggestions that start with the given prefix", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(5, 10, 15) as fc.Arbitrary<Increment>,
        fc.string(),
        (increment, prefix) => {
          const suggestions = TimeService.generateSuggestions(increment)
          const filtered = TimeService.filterSuggestions(suggestions, prefix)

          // All returned suggestions must start with the prefix
          const allStartWithPrefix = filtered.every((s) => s.startsWith(prefix))
          if (!allStartWithPrefix) return false

          // No suggestion that starts with the prefix should be omitted
          const expectedFiltered = suggestions.filter((s) => s.startsWith(prefix))
          if (filtered.length !== expectedFiltered.length) return false

          return true
        },
      ),
      { numRuns: 100 },
    )
  })
})
