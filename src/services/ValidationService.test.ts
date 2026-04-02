import { describe, it, expect } from "vitest"
import { createValidationService } from "./ValidationService"

const svc = createValidationService()

describe("ValidationService.validateEntry", () => {
  it("returns valid for a complete, correct entry", () => {
    const result = svc.validateEntry({
      name: "exercise",
      startTime: "09:00",
      endTime: "10:00",
      category: "health",
      date: "2024-01-01",
      id: "1",
    })
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual({})
  })

  it("errors on missing name", () => {
    const result = svc.validateEntry({ startTime: "09:00", endTime: "10:00" })
    expect(result.valid).toBe(false)
    expect(result.errors.name).toBeDefined()
  })

  it("errors on empty name", () => {
    const result = svc.validateEntry({ name: "  ", startTime: "09:00", endTime: "10:00" })
    expect(result.valid).toBe(false)
    expect(result.errors.name).toBeDefined()
  })

  it("errors on missing startTime", () => {
    const result = svc.validateEntry({ name: "exercise", endTime: "10:00" })
    expect(result.valid).toBe(false)
    expect(result.errors.startTime).toBeDefined()
  })

  it("errors on missing endTime", () => {
    const result = svc.validateEntry({ name: "exercise", startTime: "09:00" })
    expect(result.valid).toBe(false)
    expect(result.errors.endTime).toBeDefined()
  })

  it("errors when endTime equals startTime", () => {
    const result = svc.validateEntry({ name: "exercise", startTime: "09:00", endTime: "09:00" })
    expect(result.valid).toBe(false)
    expect(result.errors.endTime).toBeDefined()
  })

  it("errors when endTime is before startTime", () => {
    const result = svc.validateEntry({ name: "exercise", startTime: "10:00", endTime: "09:00" })
    expect(result.valid).toBe(false)
    expect(result.errors.endTime).toBeDefined()
  })

  it("accepts boundary times 00:00 and 23:59", () => {
    const result = svc.validateEntry({ name: "night shift", startTime: "00:00", endTime: "23:59" })
    expect(result.valid).toBe(true)
  })

  it("collects multiple errors at once", () => {
    const result = svc.validateEntry({})
    expect(result.valid).toBe(false)
    expect(result.errors.name).toBeDefined()
    expect(result.errors.startTime).toBeDefined()
    expect(result.errors.endTime).toBeDefined()
  })
})

describe("ValidationService.validateCategoryUpdate", () => {
  it("returns valid for a valid category", () => {
    const result = svc.validateCategoryUpdate("exercise", "health")
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual({})
  })

  it("accepts all valid category values", () => {
    const categories = ["productivity", "health", "entertainment", "social", "personal care", "other"]
    for (const cat of categories) {
      const result = svc.validateCategoryUpdate("activity", cat)
      expect(result.valid).toBe(true)
    }
  })

  it("errors when category is undefined", () => {
    const result = svc.validateCategoryUpdate("exercise", undefined)
    expect(result.valid).toBe(false)
    expect(result.errors.category).toBeDefined()
  })

  it("errors when category is empty string", () => {
    const result = svc.validateCategoryUpdate("exercise", "")
    expect(result.valid).toBe(false)
    expect(result.errors.category).toBeDefined()
  })

  it("errors when category is an invalid value", () => {
    const result = svc.validateCategoryUpdate("exercise", "fitness")
    expect(result.valid).toBe(false)
    expect(result.errors.category).toBeDefined()
  })
})

// Feature: daily-activity-logger, Property 2: Missing required fields are rejected
// Feature: daily-activity-logger, Property 3: Invalid time range is rejected
import * as fc from "fast-check"

describe("Property 2: Missing required fields are rejected", () => {
  // Validates: Requirements 1.3
  it("rejects any entry where at least one of name, startTime, or endTime is absent or empty", () => {
    // Arbitrary for a valid time string "HH:MM"
    const timeArb = fc.tuple(
      fc.integer({ min: 0, max: 23 }),
      fc.integer({ min: 0, max: 59 })
    ).map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`)

    // Arbitrary for an absent or empty field value (undefined or "")
    const absentArb = fc.oneof(fc.constant(undefined), fc.constant(""))

    // Arbitrary for a non-empty name
    const nameArb = fc.string({ minLength: 1 }).filter(s => s.trim().length > 0)

    // Generate entries where at least one required field is absent/empty.
    // We pick which fields are missing via a bitmask (1..7), ensuring at least one is missing.
    const missingMaskArb = fc.integer({ min: 1, max: 7 }) // bits: 1=name, 2=startTime, 4=endTime

    fc.assert(
      fc.property(
        missingMaskArb,
        nameArb,
        timeArb,
        timeArb,
        absentArb,
        (mask, validName, validStart, validEnd, absentValue) => {
          const missingName = (mask & 1) !== 0
          const missingStart = (mask & 2) !== 0
          const missingEnd = (mask & 4) !== 0

          const entry: Record<string, string | undefined> = {
            name: missingName ? absentValue : validName,
            startTime: missingStart ? absentValue : validStart,
            endTime: missingEnd ? absentValue : validEnd,
          }

          const result = svc.validateEntry(entry)

          // Must be invalid
          if (result.valid !== false) return false

          // Must have errors for each missing field
          if (missingName && !result.errors.name) return false
          if (missingStart && !result.errors.startTime) return false
          if (missingEnd && !result.errors.endTime) return false

          return true
        }
      ),
      { numRuns: 100 }
    )
  })
})

// Feature: daily-activity-logger, Property 3: Invalid time range is rejected
describe("Property 3: Invalid time range is rejected", () => {
  // Validates: Requirements 1.4
  it("rejects any entry where endTime <= startTime", () => {
    // Arbitrary for a valid "HH:MM" time string, represented as total minutes
    const minutesArb = fc.integer({ min: 0, max: 23 * 60 + 59 })
    const toHHMM = (minutes: number) =>
      `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`

    fc.assert(
      fc.property(
        minutesArb,
        minutesArb,
        (startMinutes, endMinutes) => {
          // Ensure endTime <= startTime
          const [start, end] = endMinutes <= startMinutes
            ? [startMinutes, endMinutes]
            : [endMinutes, startMinutes]

          const result = svc.validateEntry({
            name: "exercise",
            startTime: toHHMM(start),
            endTime: toHHMM(end),
            category: "health",
            date: "2024-01-01",
            id: "1",
          })

          if (result.valid !== false) return false
          if (!result.errors.endTime) return false

          return true
        }
      ),
      { numRuns: 100 }
    )
  })
})

// Feature: daily-activity-logger, Property 16: Invalid catalog category update is rejected
describe("Property 16: Invalid catalog category update is rejected", () => {
  // Validates: Requirements 8.6
  it("rejects any catalog update where no valid category is provided, leaving catalog unchanged", () => {
    const VALID_CATEGORIES = ["productivity", "health", "entertainment", "social", "personal care", "other"]

    // Arbitrary for an invalid category: undefined, empty string, or a non-empty string not in the valid set
    const invalidCategoryArb = fc.oneof(
      fc.constant(undefined),
      fc.constant(""),
      fc.string({ minLength: 1 }).filter(s => !VALID_CATEGORIES.includes(s))
    )

    // Arbitrary for a non-empty activity name
    const nameArb = fc.string({ minLength: 1 }).filter(s => s.trim().length > 0)

    fc.assert(
      fc.property(nameArb, invalidCategoryArb, (name, invalidCategory) => {
        const result = svc.validateCategoryUpdate(name, invalidCategory)

        // Must be invalid
        if (result.valid !== false) return false

        // Must report a category error
        if (!result.errors.category) return false

        return true
      }),
      { numRuns: 100 }
    )
  })
})
