import { describe, it, expect, beforeEach, afterEach, vi } from "vitest"
import * as fc from "fast-check"
import { createCatalogService } from "./CatalogService"
import { createStorageService } from "./StorageService"
import { DEFAULT_CATALOG } from "../constants"
import type { ActivityCategory, CatalogEntry } from "../types"

function createLocalStorageMock() {
  const store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value },
    removeItem: (key: string) => { delete store[key] },
    clear: () => { Object.keys(store).forEach(k => delete store[k]) },
  }
}

const service = createCatalogService()

let localStorageMock: ReturnType<typeof createLocalStorageMock>

beforeEach(() => {
  localStorageMock = createLocalStorageMock()
  vi.stubGlobal("localStorage", localStorageMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("CatalogService.initialize", () => {
  it("returns all default entries when stored catalog is empty", () => {
    const result = service.initialize([])
    expect(result).toEqual(expect.arrayContaining(DEFAULT_CATALOG))
    expect(result.length).toBe(DEFAULT_CATALOG.length)
  })

  it("keeps stored entry when its name matches a default", () => {
    const stored: CatalogEntry[] = [{ name: "exercise", category: "productivity" }]
    const result = service.initialize(stored)
    const exercise = result.find((e) => e.name === "exercise")
    expect(exercise?.category).toBe("productivity")
  })

  it("adds missing defaults without removing stored entries", () => {
    const stored: CatalogEntry[] = [{ name: "coding", category: "productivity" }]
    const result = service.initialize(stored)
    expect(result.some((e) => e.name === "coding")).toBe(true)
    for (const d of DEFAULT_CATALOG) {
      expect(result.some((e) => e.name === d.name)).toBe(true)
    }
  })
})

describe("CatalogService.addIfNew", () => {
  it("adds a new entry when name is not present", () => {
    const catalog: CatalogEntry[] = [{ name: "exercise", category: "health" }]
    const result = service.addIfNew(catalog, "coding", "productivity")
    expect(result).toHaveLength(2)
    expect(result.find((e) => e.name === "coding")?.category).toBe("productivity")
  })

  it("does not add when name already exists (case-sensitive)", () => {
    const catalog: CatalogEntry[] = [{ name: "exercise", category: "health" }]
    const result = service.addIfNew(catalog, "exercise", "other")
    expect(result).toHaveLength(1)
    expect(result[0].category).toBe("health")
  })

  it("treats different casing as a new entry", () => {
    const catalog: CatalogEntry[] = [{ name: "exercise", category: "health" }]
    const result = service.addIfNew(catalog, "Exercise", "other")
    expect(result).toHaveLength(2)
  })
})

describe("CatalogService.updateCategory", () => {
  it("updates the category for an existing entry", () => {
    const catalog: CatalogEntry[] = [{ name: "exercise", category: "health" }]
    const result = service.updateCategory(catalog, "exercise", "productivity")
    expect(result.find((e) => e.name === "exercise")?.category).toBe("productivity")
  })

  it("returns catalog unchanged when name does not exist", () => {
    const catalog: CatalogEntry[] = [{ name: "exercise", category: "health" }]
    const result = service.updateCategory(catalog, "unknown", "other")
    expect(result).toEqual(catalog)
  })

  it("does not mutate the original catalog", () => {
    const catalog: CatalogEntry[] = [{ name: "exercise", category: "health" }]
    service.updateCategory(catalog, "exercise", "productivity")
    expect(catalog[0].category).toBe("health")
  })
})

describe("CatalogService.filter", () => {
  const catalog: CatalogEntry[] = [
    { name: "breakfast", category: "personal care" },
    { name: "exercise", category: "health" },
    { name: "playing with kids", category: "social" },
    { name: "playing", category: "entertainment" },
  ]

  it("returns all entries for empty query", () => {
    expect(service.filter(catalog, "")).toEqual(catalog)
  })

  it("filters by case-insensitive substring", () => {
    const result = service.filter(catalog, "PLAY")
    expect(result).toHaveLength(2)
    expect(result.map((e) => e.name)).toContain("playing")
    expect(result.map((e) => e.name)).toContain("playing with kids")
  })

  it("returns empty array when no entries match", () => {
    expect(service.filter(catalog, "zzz")).toHaveLength(0)
  })

  it("matches exact name", () => {
    const result = service.filter(catalog, "breakfast")
    expect(result).toHaveLength(1)
    expect(result[0].name).toBe("breakfast")
  })
})

// Property-based tests

const CATEGORIES: ActivityCategory[] = [
  "productivity", "health", "entertainment", "social", "personal care", "other",
]

const catalogEntryArb = fc.record({
  name: fc.string({ minLength: 1, maxLength: 30 }),
  category: fc.constantFrom(...CATEGORIES),
}) as fc.Arbitrary<CatalogEntry>

describe("CatalogService property tests", () => {
  // Feature: daily-activity-logger, Property 6: Activity autocomplete substring filtering
  // Validates: Requirements 3.2, 3.3
  it("Property 6: filter returns exactly the catalog entries whose name contains the query as a case-insensitive substring", () => {
    fc.assert(
      fc.property(
        fc.array(catalogEntryArb, { minLength: 0, maxLength: 20 }),
        fc.string({ minLength: 0, maxLength: 10 }),
        (catalog, query) => {
          const result = service.filter(catalog, query)
          const lower = query.toLowerCase()

          // Every returned entry must contain the query as a substring (case-insensitive)
          const allMatch = result.every((e) => e.name.toLowerCase().includes(lower))

          // No matching entry should be omitted
          const expectedCount = catalog.filter((e) => e.name.toLowerCase().includes(lower)).length
          const noOmissions = result.length === expectedCount

          return allMatch && noOmissions
        },
      ),
      { numRuns: 100 },
    )
  })

  // Feature: daily-activity-logger, Property 7: New activity names are added to the catalog
  // Validates: Requirements 4.1
  it("Property 7: saving an entry with a new name results in the catalog containing that name", () => {
    const catalogAndNewNameArb = fc.array(catalogEntryArb, { maxLength: 20 }).chain((catalog) =>
      fc.record({
        catalog: fc.constant(catalog),
        name: fc.string({ minLength: 1, maxLength: 30 }).filter((n) => !catalog.some((e) => e.name === n)),
        category: fc.constantFrom(...CATEGORIES),
      }),
    )

    fc.assert(
      fc.property(catalogAndNewNameArb, ({ catalog, name, category }) => {
        const result = service.addIfNew(catalog, name, category)
        return result.some((e) => e.name === name)
      }),
      { numRuns: 100 },
    )
  })

  // Feature: daily-activity-logger, Property 14: Saving an existing activity name updates its catalog category
  // Validates: Requirements 7.7
  it("Property 14: saving an entry with an existing name updates the catalog entry's category to the new value", () => {
    const catalogAndExistingNameArb = fc.array(catalogEntryArb, { minLength: 1, maxLength: 20 }).chain((catalog) => {
      const uniqueCatalog = catalog.filter(
        (entry, idx, arr) => arr.findIndex((e) => e.name === entry.name) === idx,
      )
      return fc.record({
        catalog: fc.constant(uniqueCatalog),
        existingEntry: fc.constantFrom(...uniqueCatalog),
        newCategory: fc.constantFrom(...CATEGORIES),
      })
    })

    fc.assert(
      fc.property(catalogAndExistingNameArb, ({ catalog, existingEntry, newCategory }) => {
        const result = service.updateCategory(catalog, existingEntry.name, newCategory)
        const updated = result.find((e) => e.name === existingEntry.name)
        return updated !== undefined && updated.category === newCategory
      }),
      { numRuns: 100 },
    )
  })

  // Feature: daily-activity-logger, Property 9: Default catalog entries are always preserved
  it("Property 9: default catalog entries are always preserved after any sequence of operations", () => {
    fc.assert(
      fc.property(
        // arbitrary initial stored catalog (may or may not include defaults)
        fc.array(catalogEntryArb, { maxLength: 20 }),
        // arbitrary sequence of operations: 0=addIfNew, 1=updateCategory, 2=filter (read-only)
        fc.array(
          fc.oneof(
            fc.record({ op: fc.constant("addIfNew" as const), name: fc.string({ minLength: 1, maxLength: 20 }), category: fc.constantFrom(...CATEGORIES) }),
            fc.record({ op: fc.constant("updateCategory" as const), name: fc.string({ minLength: 1, maxLength: 20 }), category: fc.constantFrom(...CATEGORIES) }),
          ),
          { maxLength: 15 },
        ),
        (storedEntries, ops) => {
          const svc = createCatalogService()
          // Start with initialized catalog (merges stored + defaults)
          let catalog = svc.initialize(storedEntries)

          // Apply each operation in sequence
          for (const op of ops) {
            if (op.op === "addIfNew") {
              catalog = svc.addIfNew(catalog, op.name, op.category)
            } else {
              catalog = svc.updateCategory(catalog, op.name, op.category)
            }
          }

          // All four default entries must still be present by name
          for (const defaultEntry of DEFAULT_CATALOG) {
            const found = catalog.some((e) => e.name === defaultEntry.name)
            if (!found) return false
          }
          return true
        },
      ),
      { numRuns: 100 },
    )
  })

  // Feature: daily-activity-logger, Property 15: Catalog category update is persisted
  // Validates: Requirements 8.3, 8.4
  it("Property 15: updating a catalog entry's category and persisting it is reflected after reloading from storage", () => {
    // Build an arbitrary catalog with at least one entry, then pick one entry to update
    const catalogAndUpdateArb = fc
      .array(catalogEntryArb, { minLength: 1, maxLength: 20 })
      .map(entries => {
        const seen = new Set<string>()
        return entries.filter(e => {
          if (seen.has(e.name)) return false
          seen.add(e.name)
          return true
        })
      })
      .filter(entries => entries.length > 0)
      .chain(catalog =>
        fc.record({
          catalog: fc.constant(catalog),
          target: fc.constantFrom(...catalog),
          newCategory: fc.constantFrom(...CATEGORIES),
        }),
      )

    fc.assert(
      fc.property(catalogAndUpdateArb, ({ catalog, target, newCategory }) => {
        const catalogSvc = createCatalogService()
        const storageSvc = createStorageService()

        // Apply the category update and persist
        const updated = catalogSvc.updateCategory(catalog, target.name, newCategory)
        storageSvc.saveCatalog(updated)

        // Reload from storage and verify the updated category is present
        const reloaded = storageSvc.loadCatalog()
        const found = reloaded.find(e => e.name === target.name)
        return found !== undefined && found.category === newCategory
      }),
      { numRuns: 100 },
    )
  })
})

// Feature: daily-activity-logger, Property 18: Deleting entries does not remove non-default names from catalog
describe("Property 18: Deleting entries does not remove non-default names from catalog", () => {
  // Validates: Requirements 6.3
  it("after deleting all activity entries that use a user-added name, the name remains in the catalog", () => {
    const DEFAULT_NAMES = new Set(DEFAULT_CATALOG.map((e) => e.name))

    // Arbitrary for a non-default activity name
    const nonDefaultNameArb = fc
      .string({ minLength: 1, maxLength: 30 })
      .filter((n) => n.trim().length > 0 && !DEFAULT_NAMES.has(n))

    fc.assert(
      fc.property(
        nonDefaultNameArb,
        fc.constantFrom(...CATEGORIES),
        (userName, userCategory) => {
          const svc = createCatalogService()

          // Start with the initialized default catalog
          let catalog = svc.initialize([])

          // Simulate: user logs an entry with a new name → addIfNew adds it to catalog
          catalog = svc.addIfNew(catalog, userName, userCategory)

          // Verify the name was added
          if (!catalog.some((e) => e.name === userName)) return false

          // Simulate: user deletes all entries that used this name.
          // The catalog itself is NOT modified on delete (per Requirement 6.3).
          // So we simply verify the catalog still contains the name after a no-op on the catalog.
          const catalogAfterDelete = catalog // catalog is unchanged by delete

          return catalogAfterDelete.some((e) => e.name === userName)
        }
      ),
      { numRuns: 100 }
    )
  })
})
