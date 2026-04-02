import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import * as fc from "fast-check"
import { createStorageService } from "./StorageService"
import type { ActivityCategory, ActivityEntry, CatalogEntry } from "../types"

// ---------------------------------------------------------------------------
// localStorage mock
// ---------------------------------------------------------------------------

function createLocalStorageMock() {
  const store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value },
    removeItem: (key: string) => { delete store[key] },
    clear: () => { Object.keys(store).forEach(k => delete store[k]) },
  }
}

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

const activityCategoryArb = fc.constantFrom<ActivityCategory>(
  "productivity",
  "health",
  "entertainment",
  "social",
  "personal care",
  "other",
)

// Non-empty strings with printable ASCII characters (no control chars)
const activityNameArb = fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)

const catalogEntryArb: fc.Arbitrary<CatalogEntry> = fc.record({
  name: activityNameArb,
  category: activityCategoryArb,
})

// Unique-by-name catalog arrays (names are the unique key)
const catalogArb: fc.Arbitrary<CatalogEntry[]> = fc
  .array(catalogEntryArb, { minLength: 0, maxLength: 20 })
  .map(entries => {
    const seen = new Set<string>()
    return entries.filter(e => {
      if (seen.has(e.name)) return false
      seen.add(e.name)
      return true
    })
  })

const validTimeArb = fc.tuple(
  fc.integer({ min: 0, max: 23 }),
  fc.integer({ min: 0, max: 59 })
).map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`)

const activityEntryArb: fc.Arbitrary<ActivityEntry> = fc.record({
  id: fc.uuid(),
  name: activityNameArb,
  startTime: validTimeArb,
  endTime: validTimeArb,
  category: activityCategoryArb,
  date: fc.constant("2024-01-01"),
})

// Non-empty array of unique-id activity entries with at least one entry to delete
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

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("StorageService", () => {
  let localStorageMock: ReturnType<typeof createLocalStorageMock>

  beforeEach(() => {
    localStorageMock = createLocalStorageMock()
    vi.stubGlobal("localStorage", localStorageMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  // Feature: daily-activity-logger, Property 8: Catalog persistence round-trip (names and categories)
  it("Property 8: saveCatalog then loadCatalog produces an equivalent catalog (names and categories preserved)", () => {
    // Validates: Requirements 4.2, 4.4, 7.8, 8.4, 8.7
    fc.assert(
      fc.property(catalogArb, (catalog) => {
        const service = createStorageService()

        service.saveCatalog(catalog)
        const loaded = service.loadCatalog()

        // Same length
        expect(loaded).toHaveLength(catalog.length)

        // Every entry in the original catalog must appear in the loaded catalog
        // with the same name and category
        for (const original of catalog) {
          const found = loaded.find(e => e.name === original.name)
          expect(found).toBeDefined()
          expect(found!.category).toBe(original.category)
        }

        // No extra entries should appear
        for (const loadedEntry of loaded) {
          const found = catalog.find(e => e.name === loadedEntry.name)
          expect(found).toBeDefined()
        }
      }),
      { numRuns: 25 },
    )
  })

  // Feature: daily-activity-logger, Property 17: Deleted entry is removed from storage
  it("Property 17: after deleting an entry, it is absent from storage and the loaded entries list", () => {
    // **Validates: Requirements 6.1, 6.2**
    fc.assert(
      fc.property(
        nonEmptyEntriesArb,
        fc.integer({ min: 0, max: 19 }),
        (entries, indexSeed) => {
          const service = createStorageService()

          // Save the initial set of entries
          service.saveEntries(entries)

          // Pick an entry to delete (index bounded to actual array length)
          const deleteIndex = indexSeed % entries.length
          const entryToDelete = entries[deleteIndex]!

          // Simulate the delete operation: filter out the entry and save
          const remaining = entries.filter(e => e.id !== entryToDelete.id)
          service.saveEntries(remaining)

          // Reload from storage
          const loaded = service.loadEntries()

          // The deleted entry must not be present in storage
          const deletedStillPresent = loaded.some(e => e.id === entryToDelete.id)
          expect(deletedStillPresent).toBe(false)

          // All remaining entries must still be present
          for (const remainingEntry of remaining) {
            const found = loaded.find(e => e.id === remainingEntry.id)
            expect(found).toBeDefined()
          }

          // Storage count matches remaining count
          expect(loaded).toHaveLength(remaining.length)
        }
      ),
      { numRuns: 100 },
    )
  })
})
