export type Increment = 5 | 10 | 15

export type ActivityCategory =
  | "productivity"
  | "health"
  | "entertainment"
  | "social"
  | "personal care"
  | "other"

export interface CatalogEntry {
  name: string
  category: ActivityCategory
}

export interface ActivityEntry {
  id: string
  name: string
  startTime: string   // "HH:MM" 24-hour format
  endTime: string     // "HH:MM" 24-hour format
  category: ActivityCategory
  date: string        // "YYYY-MM-DD"
}

export interface ValidationResult {
  valid: boolean
  errors: Record<string, string>
}
