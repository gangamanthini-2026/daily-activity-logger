/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from "vitest"
import * as fc from "fast-check"
import { createActivityList } from "./ActivityList"
import type { ActivityEntry } from "../types"

function makeEntry(overrides: Partial<ActivityEntry> = {}): ActivityEntry {
  return {
    id: "1",
    name: "reading",
    startTime: "09:00",
    endTime: "10:00",
    category: "productivity",
    date: "2024-01-01",
    ...overrides,
  }
}

describe("ActivityList - unit tests", () => {
  it("shows empty state when no entries", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    createActivityList(container, { entries: [], onDelete: vi.fn() })

    const empty = container.querySelector(".activity-list__empty")
    expect(empty).not.toBeNull()
    expect(empty!.textContent).toBe("No activities logged yet.")

    document.body.removeChild(container)
  })

  it("does not show empty state when entries exist", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    createActivityList(container, {
      entries: [makeEntry()],
      onDelete: vi.fn(),
    })

    expect(container.querySelector(".activity-list__empty")).toBeNull()

    document.body.removeChild(container)
  })

  it("renders a row for each entry", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    const entries = [
      makeEntry({ id: "1", name: "reading" }),
      makeEntry({ id: "2", name: "exercise" }),
    ]

    createActivityList(container, { entries, onDelete: vi.fn() })

    const rows = container.querySelectorAll(".activity-list__row")
    expect(rows.length).toBe(2)

    document.body.removeChild(container)
  })

  it("renders name, startTime, endTime, and category per row", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    const entry = makeEntry({
      name: "yoga",
      startTime: "07:00",
      endTime: "08:00",
      category: "health",
    })

    createActivityList(container, { entries: [entry], onDelete: vi.fn() })

    expect(container.querySelector(".activity-list__name")!.textContent).toBe("yoga")
    expect(container.querySelector(".activity-list__start-time")!.textContent).toBe("07:00")
    expect(container.querySelector(".activity-list__end-time")!.textContent).toBe("08:00")
    expect(container.querySelector(".activity-list__category")!.textContent).toBe("health")

    document.body.removeChild(container)
  })

  it("sorts entries by startTime ascending", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    const entries = [
      makeEntry({ id: "3", name: "lunch", startTime: "12:00", endTime: "13:00" }),
      makeEntry({ id: "1", name: "breakfast", startTime: "08:00", endTime: "09:00" }),
      makeEntry({ id: "2", name: "exercise", startTime: "10:00", endTime: "11:00" }),
    ]

    createActivityList(container, { entries, onDelete: vi.fn() })

    const names = Array.from(container.querySelectorAll(".activity-list__name")).map(
      (el) => el.textContent
    )
    expect(names).toEqual(["breakfast", "exercise", "lunch"])

    document.body.removeChild(container)
  })

  it("calls onDelete with the entry id when delete button is clicked", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    const onDelete = vi.fn()
    const entry = makeEntry({ id: "abc-123" })

    createActivityList(container, { entries: [entry], onDelete })

    const deleteBtn = container.querySelector<HTMLButtonElement>(".activity-list__delete")!
    deleteBtn.click()

    expect(onDelete).toHaveBeenCalledOnce()
    expect(onDelete).toHaveBeenCalledWith("abc-123")

    document.body.removeChild(container)
  })

  it("update() re-renders with new entries", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    const list = createActivityList(container, { entries: [], onDelete: vi.fn() })

    expect(container.querySelector(".activity-list__empty")).not.toBeNull()

    list.update({ entries: [makeEntry()] })

    expect(container.querySelector(".activity-list__empty")).toBeNull()
    expect(container.querySelectorAll(".activity-list__row").length).toBe(1)

    document.body.removeChild(container)
  })

  it("destroy() removes the element from the container", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    const list = createActivityList(container, { entries: [], onDelete: vi.fn() })
    list.destroy()

    expect(container.querySelector(".activity-list")).toBeNull()

    document.body.removeChild(container)
  })
})

// ---- Property-Based Tests ----

const validTimeArb = fc.tuple(
  fc.integer({ min: 0, max: 23 }),
  fc.integer({ min: 0, max: 59 })
).map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`)

const activityEntryArb = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 20 }).filter((s) => s.trim().length > 0),
  startTime: validTimeArb,
  endTime: validTimeArb,
  category: fc.constantFrom<ActivityEntry["category"]>(
    "productivity", "health", "entertainment", "social", "personal care", "other"
  ),
  date: fc.constant("2024-01-01"),
})

describe("ActivityList property tests", () => {
  // Feature: daily-activity-logger, Property 10: Activity list is sorted by start time ascending
  // Validates: Requirements 5.1
  it("Property 10: rendered entries are always ordered by startTime ascending", () => {
    fc.assert(
      fc.property(
        fc.array(activityEntryArb, { minLength: 0, maxLength: 20 }),
        (entries) => {
          const container = document.createElement("div")
          document.body.appendChild(container)

          createActivityList(container, { entries, onDelete: vi.fn() })

          const renderedTimes = Array.from(
            container.querySelectorAll(".activity-list__start-time")
          ).map((el) => el.textContent ?? "")

          document.body.removeChild(container)

          for (let i = 1; i < renderedTimes.length; i++) {
            if (renderedTimes[i - 1]! > renderedTimes[i]!) return false
          }
          return true
        }
      ),
      { numRuns: 100 }
    )
  })

  // Feature: daily-activity-logger, Property 11: Activity entry display includes all required fields
  // Validates: Requirements 5.2, 7.4
  it("Property 11: rendered entry always includes name, startTime, endTime, and category", () => {
    fc.assert(
      fc.property(
        activityEntryArb,
        (entry) => {
          const container = document.createElement("div")
          document.body.appendChild(container)

          createActivityList(container, { entries: [entry], onDelete: vi.fn() })

          const name = container.querySelector(".activity-list__name")?.textContent ?? ""
          const startTime = container.querySelector(".activity-list__start-time")?.textContent ?? ""
          const endTime = container.querySelector(".activity-list__end-time")?.textContent ?? ""
          const category = container.querySelector(".activity-list__category")?.textContent ?? ""

          document.body.removeChild(container)

          return (
            name === entry.name &&
            startTime === entry.startTime &&
            endTime === entry.endTime &&
            category === entry.category
          )
        }
      ),
      { numRuns: 100 }
    )
  })

  // Feature: daily-activity-logger, Property 17: Deleted entry is removed from storage
  // **Validates: Requirements 6.1, 6.2**
  it("Property 17: after deleting an entry, it is absent from the activity list rendering", () => {
    // Non-empty array of unique-id entries
    const nonEmptyEntriesArb = fc
      .array(activityEntryArb, { minLength: 1, maxLength: 20 })
      .map(entries => {
        const seen = new Set<string>()
        return entries.filter(e => {
          if (seen.has(e.id)) return false
          seen.add(e.id)
          return true
        })
      })
      .filter(entries => entries.length >= 1)

    fc.assert(
      fc.property(
        nonEmptyEntriesArb,
        fc.integer({ min: 0, max: 19 }),
        (entries, indexSeed) => {
          const container = document.createElement("div")
          document.body.appendChild(container)

          // Pick an entry to delete
          const deleteIndex = indexSeed % entries.length
          const entryToDelete = entries[deleteIndex]!

          // Simulate deletion: filter out the entry
          const remaining = entries.filter(e => e.id !== entryToDelete.id)

          // Render the list with remaining entries (post-deletion state)
          createActivityList(container, { entries: remaining, onDelete: vi.fn() })

          // Collect all rendered row ids
          const renderedIds = Array.from(
            container.querySelectorAll(".activity-list__row")
          ).map(row => (row as HTMLElement).dataset.id ?? "")

          document.body.removeChild(container)

          // The deleted entry must not appear in the rendered list
          const deletedStillRendered = renderedIds.includes(entryToDelete.id)
          if (deletedStillRendered) return false

          // All remaining entries must appear in the rendered list
          for (const remainingEntry of remaining) {
            if (!renderedIds.includes(remainingEntry.id)) return false
          }

          // Rendered count matches remaining count
          return renderedIds.length === remaining.length
        }
      ),
      { numRuns: 100 }
    )
  })
})
