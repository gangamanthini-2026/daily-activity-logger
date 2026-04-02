# Requirements Document

## Introduction

The Daily Activity Logger is a personal productivity app that allows users to log activities throughout the day with start and end times. The app provides smart autocomplete for both time inputs (in 5, 10, and 15 minute increments) and activity names (from a default set that grows as the user adds new entries). Activity logs are persisted locally so users can review their day.

## Glossary

- **Activity_Logger**: The application responsible for recording, storing, and displaying daily activity entries
- **Activity_Entry**: A single logged activity consisting of an activity name, a start time, and an end time
- **Activity_Name**: A string describing the activity performed (e.g., "breakfast", "exercise")
- **Activity_Catalog**: The persisted list of known activity name strings used for autocomplete suggestions
- **Activity_Category**: A high-level taxonomic label used to classify activities (e.g., "productivity", "entertainment", "health", "social", "personal care")
- **Default_Catalog**: The built-in set of activity names pre-loaded into the Activity_Catalog: "breakfast", "exercise", "playing with kids", "playing", each with a pre-assigned Activity_Category
- **Time_Input**: A time field accepting hours and minutes
- **Time_Autocomplete**: The suggestion mechanism that offers time values in configurable minute increments
- **Activity_Autocomplete**: The suggestion mechanism that offers Activity_Name strings from the Activity_Catalog
- **Increment**: The minute interval used to generate time suggestions (5, 10, or 15 minutes)

---

## Requirements

### Requirement 1: Log an Activity Entry

**User Story:** As a user, I want to log an activity with a start time and end time, so that I can track how I spend my day.

#### Acceptance Criteria

1. THE Activity_Logger SHALL provide a form with an activity name field, a start time field, and an end time field for creating an Activity_Entry.
2. WHEN the user submits a completed Activity_Entry form, THE Activity_Logger SHALL save the Activity_Entry to persistent storage.
3. IF the user submits a form with a missing activity name, start time, or end time, THEN THE Activity_Logger SHALL display a validation error and SHALL NOT save the Activity_Entry.
4. IF the user submits a form where the end time is earlier than or equal to the start time, THEN THE Activity_Logger SHALL display a validation error and SHALL NOT save the Activity_Entry.

---

### Requirement 2: Time Autocomplete

**User Story:** As a user, I want time fields to suggest values in regular increments, so that I can quickly select a time without typing.

#### Acceptance Criteria

1. WHEN the user focuses a Time_Input field, THE Time_Autocomplete SHALL display time suggestions covering a full 24-hour period in the currently selected Increment.
2. THE Activity_Logger SHALL support Increment values of 5, 10, and 15 minutes.
3. THE Activity_Logger SHALL default to a 15-minute Increment when no Increment has been selected by the user.
4. WHEN the user selects an Increment, THE Activity_Logger SHALL regenerate Time_Autocomplete suggestions using the new Increment value.
5. WHEN the user types a partial time value into a Time_Input, THE Time_Autocomplete SHALL filter suggestions to those matching the entered prefix.

---

### Requirement 3: Activity Name Autocomplete

**User Story:** As a user, I want activity name suggestions as I type, so that I can quickly select common activities without retyping them.

#### Acceptance Criteria

1. THE Activity_Logger SHALL initialize the Activity_Catalog with the Default_Catalog entries on first launch.
2. WHEN the user focuses the activity name field, THE Activity_Autocomplete SHALL display suggestions from the Activity_Catalog.
3. WHEN the user types characters into the activity name field, THE Activity_Autocomplete SHALL filter the Activity_Catalog to entries containing the typed substring (case-insensitive).
4. WHEN the user selects a suggestion from the Activity_Autocomplete, THE Activity_Logger SHALL populate the activity name field with the selected Activity_Name.

---

### Requirement 4: Learn and Persist New Activity Names

**User Story:** As a user, I want the app to remember new activity names I enter, so that my autocomplete list grows over time without manual management.

#### Acceptance Criteria

1. WHEN the user saves an Activity_Entry whose Activity_Name does not exist in the Activity_Catalog, THE Activity_Logger SHALL add the Activity_Name to the Activity_Catalog.
2. WHEN a new Activity_Name is added to the Activity_Catalog, THE Activity_Logger SHALL persist the updated Activity_Catalog to storage so it is available in future sessions.
3. THE Activity_Logger SHALL preserve all Default_Catalog entries across sessions and SHALL NOT remove them even if the user never uses them.
4. FOR ALL Activity_Name values added to the Activity_Catalog, THE Activity_Logger SHALL include those values in Activity_Autocomplete suggestions in subsequent sessions (round-trip persistence property).

---

### Requirement 5: View Logged Activities

**User Story:** As a user, I want to view all activities I have logged for the day, so that I can review how I spent my time.

#### Acceptance Criteria

1. THE Activity_Logger SHALL display a list of all Activity_Entry records for the current day, ordered by start time ascending.
2. WHEN an Activity_Entry is displayed, THE Activity_Logger SHALL show the activity name, start time, and end time for that entry.
3. WHEN no Activity_Entry records exist for the current day, THE Activity_Logger SHALL display an empty state message indicating no activities have been logged.

---

### Requirement 7: Classify Activities by Category

**User Story:** As a user, I want to assign a category to each activity, so that I can understand how my time is distributed across areas like productivity, health, and entertainment.

#### Acceptance Criteria

1. THE Activity_Logger SHALL support the following Activity_Category values: "productivity", "health", "entertainment", "social", "personal care", and "other".
2. THE Activity_Logger SHALL provide a category field in the Activity_Entry form, allowing the user to select an Activity_Category for the entry.
3. WHEN the user submits an Activity_Entry form without selecting an Activity_Category, THE Activity_Logger SHALL assign the "other" category as the default value.
4. WHEN an Activity_Entry is displayed in the activity list, THE Activity_Logger SHALL show the Activity_Category assigned to that entry.
5. THE Activity_Logger SHALL pre-assign the following default Activity_Category values to Default_Catalog entries:
   - "breakfast" → "personal care"
   - "exercise" → "health"
   - "playing with kids" → "social"
   - "playing" → "entertainment"
6. WHEN the user selects an Activity_Name from the Activity_Autocomplete that has a previously saved Activity_Category, THE Activity_Logger SHALL pre-populate the category field with that saved Activity_Category.
7. WHEN the user saves an Activity_Entry with an Activity_Name that already exists in the Activity_Catalog, THE Activity_Logger SHALL update the stored Activity_Category for that Activity_Name to the value used in the most recent entry.
8. FOR ALL Activity_Name values in the Activity_Catalog, THE Activity_Logger SHALL persist the associated Activity_Category so that it is available for pre-population in future sessions (round-trip persistence property).

---

### Requirement 8: Manage Activity-Category Assignments in the Catalog

**User Story:** As a user, I want to directly change the category assigned to an activity in the catalog, so that I can correct or refine how activities are classified without having to log a new entry.

#### Acceptance Criteria

1. THE Activity_Logger SHALL provide a catalog management view that lists all Activity_Name entries currently in the Activity_Catalog along with their associated Activity_Category.
2. WHEN the user selects an Activity_Name in the catalog management view, THE Activity_Logger SHALL allow the user to select a new Activity_Category from the supported category values.
3. WHEN the user saves a category change for an Activity_Name, THE Activity_Logger SHALL update the stored Activity_Category for that Activity_Name in the Activity_Catalog.
4. WHEN the user saves a category change for an Activity_Name, THE Activity_Logger SHALL persist the updated Activity_Catalog to storage so the change is available in future sessions.
5. WHEN the user selects an Activity_Name from the Activity_Autocomplete after its category has been updated via the catalog management view, THE Activity_Logger SHALL pre-populate the category field with the updated Activity_Category.
6. IF the user attempts to save a category change without selecting an Activity_Category, THEN THE Activity_Logger SHALL display a validation error and SHALL NOT update the Activity_Catalog.
7. FOR ALL Activity_Name values whose Activity_Category is updated via the catalog management view, THE Activity_Logger SHALL reflect the updated category in Activity_Autocomplete pre-population in subsequent sessions (round-trip persistence property).

---

### Requirement 6: Delete an Activity Entry

**User Story:** As a user, I want to delete a logged activity, so that I can correct mistakes.

#### Acceptance Criteria

1. WHEN the user requests deletion of an Activity_Entry, THE Activity_Logger SHALL remove the Activity_Entry from persistent storage.
2. WHEN an Activity_Entry is deleted, THE Activity_Logger SHALL update the displayed activity list to reflect the removal without requiring a full page reload.
3. IF the deleted Activity_Name no longer appears in any remaining Activity_Entry records and was not part of the Default_Catalog, THE Activity_Logger SHALL retain the Activity_Name in the Activity_Catalog.
