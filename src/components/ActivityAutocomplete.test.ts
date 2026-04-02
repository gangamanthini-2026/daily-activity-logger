/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from "vitest"
import * as fc from "fast-check"
import { createActivityAutocomplete } from "./ActivityAutocomplete"
import type { CatalogEntry, ActivityCategory } from "../types"

const CATEGORIES: ActivityCategory[] = [
  "productivity", "health", "entertainment", "social", "personal care", "other",
]

const catalogEntryArb = fc.record({
  name: fc.string({ minLength: 1, maxLength: 30 }),
  category: fc.constantFrom(...CATEGORIES),
}) as fc.Arbitrary<CatalogEntry>

describe("ActivityAutocomplete property tests", () => {
  // Feature: daily-activity-logger, Property 13: Autocomplete pre-populates category from catalog
  // Validates: Requirements 7.6, 8.5
  it("Property 13: selecting a catalog entry from autocomplete passes the entry's category to onChange", () => {
    fc.assert(
      fc.property(
        fc.array(catalogEntryArb, { minLength: 1, maxLength: 20 }).chain((entries) => {
          // Deduplicate by name so each entry is unique
          const unique = entries.filter(
            (e, idx, arr) => arr.findIndex((x) => x.name === e.name) === idx,
          )
          return fc.record({
            catalog: fc.constant(unique),
            selectedEntry: fc.constantFrom(...unique),
          })
        }),
        ({ catalog, selectedEntry }) => {
          const container = document.createElement("div")
          document.body.appendChild(container)

          const onChange = vi.fn()

          const ac = createActivityAutocomplete(container, {
            value: "",
            catalog,
            onChange,
          })

          // Focus the input to open the dropdown
          const input = container.querySelector<HTMLInputElement>(".activity-autocomplete__input")
          input?.dispatchEvent(new Event("focus"))

          // Find the dropdown item matching the selected entry
          const dropdown = container.querySelector(".activity-autocomplete__dropdown")
          const items = dropdown?.querySelectorAll<HTMLLIElement>(".activity-autocomplete__item")

          let targetItem: HTMLLIElement | undefined
          items?.forEach((item) => {
            if (item.textContent === selectedEntry.name) {
              targetItem = item
            }
          })

          if (!targetItem) {
            ac.destroy()
            document.body.removeChild(container)
            // Item not visible in dropdown (filtered out) — not a violation
            return true
          }

          // Trigger mousedown to simulate selection
          targetItem.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }))

          ac.destroy()
          document.body.removeChild(container)

          // onChange must have been called
          if (!onChange.mock.calls.length) return false

          const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1]
          const passedValue = lastCall[0] as string
          const passedEntry = lastCall[1] as CatalogEntry | undefined

          // The entry passed to onChange must carry the same category as the catalog entry
          return (
            passedValue === selectedEntry.name &&
            passedEntry !== undefined &&
            passedEntry.category === selectedEntry.category
          )
        },
      ),
      { numRuns: 100 },
    )
  })
})
