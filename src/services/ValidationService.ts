import type { ActivityCategory, ActivityEntry, ValidationResult } from "../types"

const VALID_CATEGORIES: ActivityCategory[] = [
  "productivity",
  "health",
  "entertainment",
  "social",
  "personal care",
  "other",
]

// Parses "HH:MM" into total minutes since midnight, returns NaN if invalid
function parseTime(time: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(time)
  if (!match) return NaN
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10)
}

export interface ValidationService {
  validateEntry(entry: Partial<ActivityEntry>): ValidationResult
  validateCategoryUpdate(name: string, category: string | undefined): ValidationResult
}

export function createValidationService(): ValidationService {
  function validateEntry(entry: Partial<ActivityEntry>): ValidationResult {
    const errors: Record<string, string> = {}

    if (!entry.name || entry.name.trim() === "") {
      errors.name = "Activity name is required"
    }

    if (!entry.startTime || entry.startTime.trim() === "") {
      errors.startTime = "Start time is required"
    }

    if (!entry.endTime || entry.endTime.trim() === "") {
      errors.endTime = "End time is required"
    }

    // Only check time range if both fields are present
    if (!errors.startTime && !errors.endTime) {
      const start = parseTime(entry.startTime!)
      const end = parseTime(entry.endTime!)
      if (end <= start) {
        errors.endTime = "End time must be after start time"
      }
    }

    return { valid: Object.keys(errors).length === 0, errors }
  }

  function validateCategoryUpdate(name: string, category: string | undefined): ValidationResult {
    const errors: Record<string, string> = {}

    if (category === undefined || category === "") {
      errors.category = "Category is required"
    } else if (!VALID_CATEGORIES.includes(category as ActivityCategory)) {
      errors.category = "Invalid category value"
    }

    return { valid: Object.keys(errors).length === 0, errors }
  }

  return { validateEntry, validateCategoryUpdate }
}
