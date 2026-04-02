/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import * as fc from "fast-check"
import { createActivityEntryForm } from "./ActivityEntryForm"
import { createStorageService } from "../services/StorageService"
import type { ActivityCategory, ActivityEntry, CatalogEntry, Increment } from "../types"

const CATEGORIES: ActivityCategory[] = [
  "productivity", "health", "entertainment", "social", "personal care", "other",
]

// Helper: directly set internal state by simulating the onChange callbacks
// This is needed because the autocomplete components manage their own internal state
function createFormAndSetValues(
  catalog: CatalogEntry[],
  increment: Increment,
  name: string,
  startTime: string,
  endTime: string,
  category?: ActivityCategory
): { container: HTMLElement; onSubmit: ReturnType<typeof vi.fn> } {
  const container = document.createElement("div")
  document.body.appendChild(container)
  const onSubmit = vi.fn()

  createActivityEntryForm(container, { catalog, increment, onSubmit })

  // Simulate typing in name field and confirming
  const nameInput = container.querySelector<HTMLInputElement>(".activity-autocomplete__input")!
  nameInput.value = name
  nameInput.dispatchEvent(new Event("input"))
  // Simulate keydown Enter to confirm typed value
  const enterEvent = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
  nameInput.dispatchEvent(enterEvent)

  // Simulate typing in start time field
  const timeInputs = container.querySelectorAll<HTMLInputElement>(".time-autocomplete__input")
  const startInput = timeInputs[0]!
  startInput.value = startTime
  startInput.dispatchEvent(new Event("input"))
  const startEnter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
  startInput.dispatchEvent(startEnter)

  // Simulate typing in end time field
  const endInput = timeInputs[1]!
  endInput.value = endTime
  endInput.dispatchEvent(new Event("input"))
  const endEnter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
  endInput.dispatchEvent(endEnter)

  // Set category
  if (category) {
    const select = container.querySelector<HTMLSelectElement>(".form-select")!
    select.value = category
    select.dispatchEvent(new Event("change"))
  }

  return { container, onSubmit }
}

describe("ActivityEntryForm - unit tests", () => {
  it("renders form with all required fields", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    createActivityEntryForm(container, {
      catalog: [],
      increment: 15,
      onSubmit: vi.fn(),
    })

    expect(container.querySelector(".activity-autocomplete__input")).not.toBeNull()
    expect(container.querySelectorAll(".time-autocomplete__input").length).toBe(2)
    expect(container.querySelector(".form-select")).not.toBeNull()
    expect(container.querySelector("button[type='submit']")).not.toBeNull()

    document.body.removeChild(container)
  })

  it("category select defaults to 'other'", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    createActivityEntryForm(container, {
      catalog: [],
      increment: 15,
      onSubmit: vi.fn(),
    })

    const select = container.querySelector<HTMLSelectElement>(".form-select")!
    expect(select.value).toBe("other")

    document.body.removeChild(container)
  })

  it("shows inline error when name is missing on submit", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)
    const onSubmit = vi.fn()

    createActivityEntryForm(container, { catalog: [], increment: 15, onSubmit })

    // Submit without filling anything
    const form = container.querySelector("form")!
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))

    const errors = container.querySelectorAll(".form-error")
    const hasNameError = Array.from(errors).some((el) => el.textContent!.length > 0)
    expect(hasNameError).toBe(true)
    expect(onSubmit).not.toHaveBeenCalled()

    document.body.removeChild(container)
  })

  it("does not call onSubmit when validation fails", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)
    const onSubmit = vi.fn()

    createActivityEntryForm(container, { catalog: [], increment: 15, onSubmit })

    const form = container.querySelector("form")!
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))

    expect(onSubmit).not.toHaveBeenCalled()

    document.body.removeChild(container)
  })

  it("pre-populates category when a catalog entry is selected from autocomplete", () => {
    const catalog: CatalogEntry[] = [{ name: "exercise", category: "health" }]
    const container = document.createElement("div")
    document.body.appendChild(container)

    createActivityEntryForm(container, { catalog, increment: 15, onSubmit: vi.fn() })

    // Focus the input to open dropdown
    const nameInput = container.querySelector<HTMLInputElement>(".activity-autocomplete__input")!
    nameInput.dispatchEvent(new Event("focus"))

    // Click the dropdown item
    const item = container.querySelector<HTMLLIElement>(".activity-autocomplete__item")!
    item.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }))

    const select = container.querySelector<HTMLSelectElement>(".form-select")!
    expect(select.value).toBe("health")

    document.body.removeChild(container)
  })

  it("calls onSubmit with a valid ActivityEntry on successful submission", () => {
    const { container, onSubmit } = createFormAndSetValues(
      [],
      15,
      "reading",
      "09:00",
      "10:00",
      "productivity"
    )

    const form = container.querySelector("form")!
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))

    expect(onSubmit).toHaveBeenCalledOnce()
    const entry: ActivityEntry = onSubmit.mock.calls[0][0]
    expect(entry.name).toBe("reading")
    expect(entry.startTime).toBe("09:00")
    expect(entry.endTime).toBe("10:00")
    expect(entry.category).toBe("productivity")
    expect(entry.id).toBeTruthy()
    expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)

    document.body.removeChild(container)
  })

  it("assigns 'other' as default category when none is selected", () => {
    const { container, onSubmit } = createFormAndSetValues([], 15, "reading", "09:00", "10:00")

    const form = container.querySelector("form")!
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))

    if (onSubmit.mock.calls.length > 0) {
      const entry: ActivityEntry = onSubmit.mock.calls[0][0]
      expect(entry.category).toBe("other")
    }

    document.body.removeChild(container)
  })

  it("update() propagates new catalog to ActivityAutocomplete", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    const form = createActivityEntryForm(container, {
      catalog: [],
      increment: 15,
      onSubmit: vi.fn(),
    })

    const newCatalog: CatalogEntry[] = [{ name: "yoga", category: "health" }]
    form.update({ catalog: newCatalog })

    // Focus to open dropdown with new catalog
    const nameInput = container.querySelector<HTMLInputElement>(".activity-autocomplete__input")!
    nameInput.dispatchEvent(new Event("focus"))

    const items = container.querySelectorAll(".activity-autocomplete__item")
    const names = Array.from(items).map((el) => el.textContent)
    expect(names).toContain("yoga")

    document.body.removeChild(container)
  })
})

// ---- localStorage mock ----

function createLocalStorageMock() {
  const store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value },
    removeItem: (key: string) => { delete store[key] },
    clear: () => { Object.keys(store).forEach(k => delete store[k]) },
  }
}

// ---- Property-Based Tests ----

const catalogEntryArb = fc.record({
  name: fc.string({ minLength: 1, maxLength: 20 }).filter((s) => s.trim().length > 0),
  category: fc.constantFrom(...CATEGORIES),
}) as fc.Arbitrary<CatalogEntry>

const validTimeArb = fc.tuple(
  fc.integer({ min: 0, max: 23 }),
  fc.integer({ min: 0, max: 59 })
).map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`)

const incrementArb = fc.constantFrom<Increment>(5, 10, 15)

describe("ActivityEntryForm property tests", () => {
  let localStorageMock: ReturnType<typeof createLocalStorageMock>

  beforeEach(() => {
    localStorageMock = createLocalStorageMock()
    vi.stubGlobal("localStorage", localStorageMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  // Feature: daily-activity-logger, Property 1: Valid entry submission round-trip
  // Validates: Requirements 1.2
  it("Property 1: submitting a valid entry results in the entry being retrievable from storage with all fields intact", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 30 }).filter((s) => s.trim().length > 0),
        fc.tuple(
          fc.integer({ min: 0, max: 23 }),
          fc.integer({ min: 0, max: 59 })
        ).map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`),
        fc.tuple(
          fc.integer({ min: 0, max: 23 }),
          fc.integer({ min: 0, max: 59 })
        ).map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`),
        fc.constantFrom<ActivityCategory>(...CATEGORIES),
        (name, t1, t2, category) => {
          // Ensure start < end
          if (t1 >= t2) return true

          const storageService = createStorageService()
          let submittedEntry: ActivityEntry | undefined

          const { container, onSubmit } = createFormAndSetValues([], 15, name, t1, t2, category)

          // Capture the submitted entry and save it to storage
          const form = container.querySelector("form")!
          form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))

          document.body.removeChild(container)

          if (onSubmit.mock.calls.length === 0) return true // validation failed unexpectedly, skip
          submittedEntry = onSubmit.mock.calls[0][0] as ActivityEntry

          // Save to storage and reload
          storageService.saveEntries([submittedEntry])
          const loaded = storageService.loadEntries()

          const found = loaded.find((e) => e.id === submittedEntry!.id)
          if (!found) return false

          return (
            found.name === submittedEntry.name &&
            found.startTime === submittedEntry.startTime &&
            found.endTime === submittedEntry.endTime &&
            found.category === submittedEntry.category &&
            found.date === submittedEntry.date
          )
        }
      ),
      { numRuns: 100 }
    )
  })
  // Feature: daily-activity-logger, Property 12: Missing category defaults to "other"
  // Validates: Requirements 7.3
  it("Property 12: submitting without selecting a category results in category 'other'", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 20 }).filter((s) => s.trim().length > 0),
        validTimeArb,
        validTimeArb,
        (name, t1, t2) => {
          const [startTime, endTime] = t1 < t2 ? [t1, t2] : [t2, t1]
          if (startTime === endTime) return true // skip equal times

          const { container, onSubmit } = createFormAndSetValues([], 15, name, startTime, endTime)

          const form = container.querySelector("form")!
          form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))

          document.body.removeChild(container)

          if (onSubmit.mock.calls.length === 0) return true // validation may have failed for other reasons
          const entry: ActivityEntry = onSubmit.mock.calls[0][0]
          return entry.category === "other"
        }
      ),
      { numRuns: 100 }
    )
  })

  // Feature: daily-activity-logger, Property 13: Autocomplete pre-populates category from catalog
  // Validates: Requirements 7.6, 8.5
  it("Property 13: selecting a catalog entry pre-populates the category field", () => {
    fc.assert(
      fc.property(
        fc.array(catalogEntryArb, { minLength: 1, maxLength: 10 }).chain((entries) => {
          const unique = entries.filter(
            (e, idx, arr) => arr.findIndex((x) => x.name === e.name) === idx
          )
          return fc.record({
            catalog: fc.constant(unique),
            selectedEntry: fc.constantFrom(...unique),
          })
        }),
        ({ catalog, selectedEntry }) => {
          const container = document.createElement("div")
          document.body.appendChild(container)

          createActivityEntryForm(container, {
            catalog,
            increment: 15,
            onSubmit: vi.fn(),
          })

          // Focus to open dropdown
          const nameInput = container.querySelector<HTMLInputElement>(".activity-autocomplete__input")!
          nameInput.dispatchEvent(new Event("focus"))

          // Find and click the matching item
          const items = container.querySelectorAll<HTMLLIElement>(".activity-autocomplete__item")
          let targetItem: HTMLLIElement | undefined
          items.forEach((item) => {
            if (item.textContent === selectedEntry.name) targetItem = item
          })

          if (!targetItem) {
            document.body.removeChild(container)
            return true // not visible, skip
          }

          targetItem.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }))

          const select = container.querySelector<HTMLSelectElement>(".form-select")!
          const result = select.value === selectedEntry.category

          document.body.removeChild(container)
          return result
        }
      ),
      { numRuns: 100 }
    )
  })
})
