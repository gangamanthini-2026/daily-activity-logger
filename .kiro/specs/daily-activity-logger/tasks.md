# Implementation Plan: Daily Activity Logger

## Overview

Build a client-side SPA using vanilla HTML/CSS/TypeScript with localStorage persistence. The implementation proceeds layer by layer: data models and storage first, then business logic services, then UI components, wiring everything together at the end.

## Tasks

- [x] 1. Set up project structure, data models, and types
  - Create directory structure (`src/`, `src/services/`, `src/components/`)
  - Define all TypeScript types and interfaces: `Increment`, `ActivityCategory`, `CatalogEntry`, `ActivityEntry`, `ValidationResult`
  - Define `DEFAULT_CATALOG` constant with pre-assigned categories
  - Set up `index.html` entry point and `tsconfig.json`
  - _Requirements: 1.1, 2.2, 7.1, 7.5_

- [x] 2. Implement StorageService
  - [x] 2.1 Implement `StorageService` with `loadEntries`, `saveEntries`, `loadCatalog`, `saveCatalog` using `localStorage` keys `dal:entries` and `dal:catalog`
    - Handle malformed JSON by falling back to defaults and logging a warning
    - Handle `localStorage` unavailability by catching errors and surfacing them to callers
    - _Requirements: 1.2, 4.2, 4.3_

  - [x] 2.2 Write property test for catalog persistence round-trip (Property 8)
    - **Property 8: Catalog persistence round-trip (names and categories)**
    - **Validates: Requirements 4.2, 4.4, 7.8, 8.4, 8.7**

- [x] 3. Implement CatalogService
  - [x] 3.1 Implement `CatalogService.initialize` — merges stored catalog with `DEFAULT_CATALOG`, ensuring defaults are always present
    - _Requirements: 3.1, 4.3_

  - [x] 3.2 Implement `CatalogService.addIfNew` — adds a name+category to the catalog only if the name is not already present
    - _Requirements: 4.1_

  - [x] 3.3 Implement `CatalogService.updateCategory` — updates the category for an existing catalog entry by name
    - _Requirements: 7.7, 8.3_

  - [x] 3.4 Implement `CatalogService.filter` — returns catalog entries whose name contains the query as a case-insensitive substring
    - _Requirements: 3.3_

  - [x] 3.5 Write property test for default catalog entries always preserved (Property 9)
    - **Property 9: Default catalog entries are always preserved**
    - **Validates: Requirements 4.3**

  - [x] 3.6 Write property test for new activity names added to catalog (Property 7)
    - **Property 7: New activity names are added to the catalog**
    - **Validates: Requirements 4.1**

  - [x] 3.7 Write property test for activity autocomplete substring filtering (Property 6)
    - **Property 6: Activity autocomplete substring filtering**
    - **Validates: Requirements 3.2, 3.3**

  - [x] 3.8 Write property test for saving existing name updates catalog category (Property 14)
    - **Property 14: Saving an existing activity name updates its catalog category**
    - **Validates: Requirements 7.7**

  - [x] 3.9 Write property test for catalog category update persisted (Property 15)
    - **Property 15: Catalog category update is persisted**
    - **Validates: Requirements 8.3, 8.4**

- [x] 4. Implement TimeService
  - [x] 4.1 Implement `TimeService.generateSuggestions` — generates all HH:MM time strings for a full 24-hour period at the given increment; falls back to 15 if increment is invalid
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 4.2 Implement `TimeService.filterSuggestions` — filters a suggestion list to those starting with the given prefix
    - _Requirements: 2.5_

  - [x] 4.3 Write property test for time suggestions covering full 24-hour period (Property 4)
    - **Property 4: Time suggestions cover full 24-hour period**
    - **Validates: Requirements 2.1, 2.2, 2.4**

  - [x] 4.4 Write property test for time suggestion prefix filtering (Property 5)
    - **Property 5: Time suggestion prefix filtering**
    - **Validates: Requirements 2.5**

- [x] 5. Implement ValidationService
  - [x] 5.1 Implement `ValidationService.validateEntry` — checks for missing name/startTime/endTime and that endTime > startTime; returns `ValidationResult` with per-field errors
    - _Requirements: 1.3, 1.4_

  - [x] 5.2 Implement `ValidationService.validateCategoryUpdate` — checks that a category value is provided and is a valid `ActivityCategory`
    - _Requirements: 8.6_

  - [x] 5.3 Write property test for missing required fields rejected (Property 2)
    - **Property 2: Missing required fields are rejected**
    - **Validates: Requirements 1.3**

  - [x] 5.4 Write property test for invalid time range rejected (Property 3)
    - **Property 3: Invalid time range is rejected**
    - **Validates: Requirements 1.4**

  - [x] 5.5 Write property test for invalid catalog category update rejected (Property 16)
    - **Property 16: Invalid catalog category update is rejected**
    - **Validates: Requirements 8.6**

- [x] 6. Checkpoint — Ensure all service-layer tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement TimeAutocomplete component
  - [x] 7.1 Build `TimeAutocomplete` widget that renders a text input and a dropdown of time suggestions
    - On focus, show all suggestions for the current increment
    - On input, filter suggestions by typed prefix
    - On selection, call `onChange` with the selected value
    - _Requirements: 2.1, 2.5_

  - [x] 7.2 Implement `IncrementSelector` dropdown that emits the selected `Increment` value and triggers suggestion regeneration
    - Default to 15-minute increment on first render
    - _Requirements: 2.2, 2.3, 2.4_

- [x] 8. Implement ActivityAutocomplete component
  - [x] 8.1 Build `ActivityAutocomplete` widget that renders a text input and a dropdown filtered by case-insensitive substring match against the catalog
    - On selection, call `onChange` with the selected value and the full `CatalogEntry` (for category pre-population)
    - _Requirements: 3.2, 3.3, 3.4_

  - [x] 8.2 Write property test for autocomplete pre-populates category from catalog (Property 13)
    - **Property 13: Autocomplete pre-populates category from catalog**
    - **Validates: Requirements 7.6, 8.5**

- [x] 9. Implement ActivityEntryForm component
  - [x] 9.1 Build `ActivityEntryForm` with activity name field (`ActivityAutocomplete`), start time field (`TimeAutocomplete`), end time field (`TimeAutocomplete`), category selector, and submit button
    - On activity name selection from autocomplete, pre-populate the category field with the catalog entry's category
    - Default category to "other" when none is selected
    - _Requirements: 1.1, 7.2, 7.3, 7.6_

  - [x] 9.2 Wire form submission: run `ValidationService.validateEntry`, display inline errors on failure, call `onSubmit` with the completed entry on success
    - _Requirements: 1.3, 1.4_

  - [x] 9.3 Write property test for valid entry submission round-trip (Property 1)
    - **Property 1: Valid entry submission round-trip**
    - **Validates: Requirements 1.2**

  - [x] 9.4 Write property test for missing category defaults to "other" (Property 12)
    - **Property 12: Missing category defaults to "other"**
    - **Validates: Requirements 7.3**

- [x] 10. Implement ActivityList component
  - [x] 10.1 Build `ActivityList` that renders entries sorted by `startTime` ascending, showing name, start time, end time, and category per row, with a delete button on each row
    - Show empty state message when no entries exist
    - _Requirements: 5.1, 5.2, 5.3, 7.4_

  - [x] 10.2 Write property test for activity list sorted by start time ascending (Property 10)
    - **Property 10: Activity list is sorted by start time ascending**
    - **Validates: Requirements 5.1**

  - [x] 10.3 Write property test for activity entry display includes all required fields (Property 11)
    - **Property 11: Activity entry display includes all required fields**
    - **Validates: Requirements 5.2, 7.4**

- [x] 11. Implement CatalogManagementView component
  - [x] 11.1 Build `CatalogManagementView` that lists all catalog entries with their current category and an inline category selector per row
    - On save, run `ValidationService.validateCategoryUpdate`; display inline error on failure; call `onUpdateCategory` on success
    - _Requirements: 8.1, 8.2, 8.3, 8.6_

- [x] 12. Wire application together in main entry point
  - [x] 12.1 Initialize app state: load entries and catalog from `StorageService`, run `CatalogService.initialize` to ensure defaults are present
    - _Requirements: 3.1, 4.3_

  - [x] 12.2 Connect `ActivityEntryForm.onSubmit` to: validate entry, save to storage via `StorageService`, update catalog via `CatalogService.addIfNew` or `updateCategory`, persist catalog, refresh `ActivityList`
    - _Requirements: 1.2, 4.1, 4.2, 7.7_

  - [x] 12.3 Connect `ActivityList.onDelete` to: remove entry from storage via `StorageService`, refresh `ActivityList`
    - _Requirements: 6.1, 6.2, 6.3_

  - [x] 12.4 Connect `CatalogManagementView.onUpdateCategory` to: update catalog via `CatalogService.updateCategory`, persist via `StorageService`, refresh autocomplete suggestions
    - _Requirements: 8.3, 8.4, 8.5_

  - [x] 12.5 Connect `IncrementSelector.onChange` to regenerate time suggestions in both `TimeAutocomplete` instances
    - _Requirements: 2.4_

  - [x] 12.6 Write property test for deleted entry removed from storage (Property 17)
    - **Property 17: Deleted entry is removed from storage**
    - **Validates: Requirements 6.1, 6.2**

  - [x] 12.7 Write property test for deleting entries does not remove non-default names from catalog (Property 18)
    - **Property 18: Deleting entries does not remove non-default names from catalog**
    - **Validates: Requirements 6.3**

- [x] 13. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use [fast-check](https://github.com/dubzzz/fast-check) with a minimum of 100 iterations each
- Each property test must include the comment tag: `// Feature: daily-activity-logger, Property {N}: {property_text}`
