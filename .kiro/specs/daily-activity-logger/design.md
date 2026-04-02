# Design Document: Daily Activity Logger

## Overview

The Daily Activity Logger is a client-side web application that lets users log, view, and manage daily activities with start/end times and category classifications. All data is persisted locally in the browser using `localStorage`. The app is a single-page application (SPA) built with vanilla HTML/CSS/JavaScript (or a lightweight framework), requiring no backend.

Key capabilities:
- Log activity entries with name, start time, end time, and category
- Autocomplete for time fields (5/10/15-minute increments) and activity names
- Activity catalog that grows as new names are entered
- Category management for catalog entries
- Delete logged entries

---

## Architecture

The app follows a simple layered architecture:

```mermaid
graph TD
    UI[UI Layer - Components]
    Logic[Business Logic Layer]
    Storage[Storage Layer - localStorage]

    UI --> Logic
    Logic --> Storage
    Storage --> Logic
    Logic --> UI
```

- UI Layer: Form components, activity list, catalog management view, autocomplete widgets
- Business Logic Layer: Validation, catalog management, time suggestion generation, category assignment
- Storage Layer: Serialization/deserialization of activity entries and the activity catalog to/from `localStorage`

There is no network layer. All state is local to the browser session and persisted via `localStorage`.

---

## Components and Interfaces

### ActivityEntryForm

Renders the form for creating a new activity entry.

```
interface ActivityEntryFormProps {
  catalog: CatalogEntry[]
  increment: Increment
  onSubmit: (entry: ActivityEntry) => void
}
```

- Contains: activity name field with autocomplete, start time field with autocomplete, end time field with autocomplete, category selector, submit button
- Validates on submit; displays inline errors for missing fields and invalid time range

### ActivityList

Renders the list of today's logged activities.

```
interface ActivityListProps {
  entries: ActivityEntry[]
  onDelete: (id: string) => void
}
```

- Displays entries sorted by start time ascending
- Shows empty state when no entries exist
- Each row shows: activity name, start time, end time, category, delete button

### TimeAutocomplete

Reusable autocomplete widget for time fields.

```
interface TimeAutocompleteProps {
  value: string
  increment: Increment
  onChange: (value: string) => void
}
```

- Generates suggestions for a full 24-hour period at the given increment
- Filters suggestions by typed prefix

### ActivityAutocomplete

Autocomplete widget for activity name field.

```
interface ActivityAutocompleteProps {
  value: string
  catalog: CatalogEntry[]
  onChange: (value: string, entry?: CatalogEntry) => void
}
```

- Filters catalog entries by case-insensitive substring match
- On selection, returns the full `CatalogEntry` so the category can be pre-populated

### IncrementSelector

Dropdown/toggle for selecting the time increment.

```
interface IncrementSelectorProps {
  value: Increment
  onChange: (increment: Increment) => void
}
```

### CatalogManagementView

Lists all catalog entries and allows editing their category.

```
interface CatalogManagementViewProps {
  catalog: CatalogEntry[]
  onUpdateCategory: (name: string, category: ActivityCategory) => void
}
```

- Shows each activity name and its current category
- Inline category selector per row; save triggers validation and persistence

### StorageService

Encapsulates all `localStorage` reads and writes.

```
interface StorageService {
  loadEntries(): ActivityEntry[]
  saveEntries(entries: ActivityEntry[]): void
  loadCatalog(): CatalogEntry[]
  saveCatalog(catalog: CatalogEntry[]): void
}
```

### CatalogService

Business logic for catalog management.

```
interface CatalogService {
  initialize(stored: CatalogEntry[]): CatalogEntry[]
  addIfNew(catalog: CatalogEntry[], name: string, category: ActivityCategory): CatalogEntry[]
  updateCategory(catalog: CatalogEntry[], name: string, category: ActivityCategory): CatalogEntry[]
  filter(catalog: CatalogEntry[], query: string): CatalogEntry[]
}
```

### TimeService

Generates and filters time suggestions.

```
interface TimeService {
  generateSuggestions(increment: Increment): string[]
  filterSuggestions(suggestions: string[], prefix: string): string[]
}
```

### ValidationService

```
interface ValidationService {
  validateEntry(entry: Partial<ActivityEntry>): ValidationResult
  validateCategoryUpdate(name: string, category: string | undefined): ValidationResult
}
```

---

## Data Models

```typescript
type Increment = 5 | 10 | 15

type ActivityCategory =
  | "productivity"
  | "health"
  | "entertainment"
  | "social"
  | "personal care"
  | "other"

interface CatalogEntry {
  name: string           // Activity_Name, unique key
  category: ActivityCategory
}

interface ActivityEntry {
  id: string             // UUID or timestamp-based unique ID
  name: string           // Activity_Name
  startTime: string      // "HH:MM" 24-hour format
  endTime: string        // "HH:MM" 24-hour format
  category: ActivityCategory
  date: string           // "YYYY-MM-DD" — used to filter today's entries
}

interface ValidationResult {
  valid: boolean
  errors: Record<string, string>  // field name -> error message
}
```

### Default Catalog

```typescript
const DEFAULT_CATALOG: CatalogEntry[] = [
  { name: "breakfast",          category: "personal care" },
  { name: "exercise",           category: "health" },
  { name: "playing with kids",  category: "social" },
  { name: "playing",            category: "entertainment" },
]
```

### localStorage Keys

| Key | Value |
|-----|-------|
| `dal:entries` | `ActivityEntry[]` serialized as JSON |
| `dal:catalog` | `CatalogEntry[]` serialized as JSON |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property 1: Valid entry submission round-trip

*For any* valid `ActivityEntry` (non-empty name, valid start/end times, start < end, valid category), submitting it should result in the entry being retrievable from storage with all fields intact.

**Validates: Requirements 1.2**

---

### Property 2: Missing required fields are rejected

*For any* activity entry form submission where at least one of activity name, start time, or end time is absent or empty, the validation result should be invalid and no new entry should be written to storage.

**Validates: Requirements 1.3**

---

### Property 3: Invalid time range is rejected

*For any* activity entry where `endTime <= startTime`, the validation result should be invalid and no new entry should be written to storage.

**Validates: Requirements 1.4**

---

### Property 4: Time suggestions cover full 24-hour period

*For any* supported increment value (5, 10, or 15), the generated time suggestions should contain exactly `(24 * 60) / increment` entries, covering every slot from 00:00 through the last slot before 24:00.

**Validates: Requirements 2.1, 2.2, 2.4**

---

### Property 5: Time suggestion prefix filtering

*For any* increment value and any prefix string, all suggestions returned by the filter function should start with that prefix, and no suggestion that starts with the prefix should be omitted.

**Validates: Requirements 2.5**

---

### Property 6: Activity autocomplete substring filtering

*For any* catalog and any query string, all entries returned by the filter function should contain the query as a case-insensitive substring, and no catalog entry containing the query should be omitted.

**Validates: Requirements 3.2, 3.3**

---

### Property 7: New activity names are added to the catalog

*For any* activity name not currently in the catalog, saving an entry with that name should result in the catalog containing an entry with that name.

**Validates: Requirements 4.1**

---

### Property 8: Catalog persistence round-trip (names and categories)

*For any* catalog state (including names and their associated categories), serializing it to storage and then deserializing it should produce an equivalent catalog — all names and categories preserved.

**Validates: Requirements 4.2, 4.4, 7.8, 8.4, 8.7**

---

### Property 9: Default catalog entries are always preserved

*For any* sequence of add/delete/update operations on the catalog, all four default entries ("breakfast", "exercise", "playing with kids", "playing") should remain present in the catalog.

**Validates: Requirements 4.3**

---

### Property 10: Activity list is sorted by start time ascending

*For any* set of activity entries for the current day, the list returned for display should be ordered by `startTime` ascending.

**Validates: Requirements 5.1**

---

### Property 11: Activity entry display includes all required fields

*For any* `ActivityEntry`, the rendered representation should include the activity name, start time, end time, and category.

**Validates: Requirements 5.2, 7.4**

---

### Property 12: Missing category defaults to "other"

*For any* activity entry form submission where no category is selected, the saved entry should have category `"other"`.

**Validates: Requirements 7.3**

---

### Property 13: Autocomplete pre-populates category from catalog

*For any* catalog entry that has an associated category, selecting that entry from the activity autocomplete should set the category field to the catalog entry's category.

**Validates: Requirements 7.6, 8.5**

---

### Property 14: Saving an existing activity name updates its catalog category

*For any* activity name already in the catalog, saving a new entry with that name and a different category should update the catalog entry's category to the new value.

**Validates: Requirements 7.7**

---

### Property 15: Catalog category update is persisted

*For any* catalog entry whose category is updated via the catalog management view, saving the change and then reloading the catalog from storage should reflect the updated category.

**Validates: Requirements 8.3, 8.4**

---

### Property 16: Invalid catalog category update is rejected

*For any* catalog update attempt where no category is provided, the validation result should be invalid and the catalog should remain unchanged.

**Validates: Requirements 8.6**

---

### Property 17: Deleted entry is removed from storage

*For any* activity entry that exists in storage, after deleting it, the entry should no longer be present in storage and should not appear in the activity list.

**Validates: Requirements 6.1, 6.2**

---

### Property 18: Deleting entries does not remove non-default names from catalog

*For any* activity name that was added by the user (not in the default catalog), deleting all activity entries that use that name should leave the name present in the catalog.

**Validates: Requirements 6.3**

---

## Error Handling

### Validation Errors

- Missing required fields (name, start time, end time): display per-field inline error messages; block form submission
- End time ≤ start time: display a time range error; block form submission
- Missing category on catalog update: display inline error; block save

### Storage Errors

- If `localStorage` is unavailable (e.g., private browsing quota exceeded): catch the error and display a non-blocking toast/banner informing the user that data could not be saved
- On load, if stored JSON is malformed: fall back to defaults (empty entries list, default catalog) and log a warning to the console

### Autocomplete Edge Cases

- Empty catalog: autocomplete shows no suggestions (no error)
- No matching suggestions: autocomplete shows empty dropdown (no error)
- Increment not in {5, 10, 15}: treat as invalid; fall back to 15-minute default

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:
- Unit tests catch concrete bugs with specific known inputs and edge cases
- Property-based tests verify universal correctness across a wide range of generated inputs

### Unit Tests

Focus on:
- Specific examples: default catalog initialization, default increment value, empty state display, form field presence
- Edge cases: empty string input, whitespace-only names, boundary times (00:00, 23:59), equal start/end times
- Integration: form submission flow end-to-end with mocked storage, catalog management view interactions

Avoid writing unit tests for every input variation — property tests handle that.

### Property-Based Tests

Use a property-based testing library appropriate for the target language:
- JavaScript/TypeScript: [fast-check](https://github.com/dubzzz/fast-check)

Each property test must run a minimum of **100 iterations**.

Each property test must include a comment tag in the following format:
```
// Feature: daily-activity-logger, Property {N}: {property_text}
```

Each correctness property in this document must be implemented by exactly one property-based test.

#### Property Test Mapping

| Property | Test Description |
|----------|-----------------|
| P1 | Generate random valid entries, submit, verify round-trip from storage |
| P2 | Generate entries with one or more missing fields, verify validation rejects and storage unchanged |
| P3 | Generate entries where endTime ≤ startTime, verify validation rejects |
| P4 | For each increment in {5,10,15}, verify suggestion count = 1440/increment |
| P5 | Generate random increment + prefix, verify all filtered suggestions start with prefix and none are missed |
| P6 | Generate random catalog + query, verify filter returns exactly matching entries (case-insensitive substring) |
| P7 | Generate random new name, save entry, verify catalog contains name |
| P8 | Generate random catalog (names + categories), serialize then deserialize, verify equivalence |
| P9 | Generate random operation sequences, verify default entries always present |
| P10 | Generate random entry sets, verify display order is ascending by startTime |
| P11 | Generate random entries, verify rendered output contains name, startTime, endTime, category |
| P12 | Generate entries with no category, verify saved category is "other" |
| P13 | Generate random catalog entries with categories, select from autocomplete, verify category pre-populated |
| P14 | Generate existing catalog entry + new category, save entry, verify catalog updated |
| P15 | Generate catalog update via management view, reload from storage, verify category persisted |
| P16 | Generate catalog update with no category, verify validation rejects and catalog unchanged |
| P17 | Generate random entries, delete one, verify absent from storage and list |
| P18 | Generate user-added name, delete all entries using it, verify name still in catalog |
