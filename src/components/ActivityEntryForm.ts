import type { ActivityCategory, ActivityEntry, CatalogEntry, Increment } from "../types"
import { createActivityAutocomplete } from "./ActivityAutocomplete"
import { createTimeAutocomplete } from "./TimeAutocomplete"
import { createValidationService } from "../services/ValidationService"

const validationService = createValidationService()

const CATEGORIES: ActivityCategory[] = [
  "productivity",
  "health",
  "entertainment",
  "social",
  "personal care",
  "other",
]

export interface ActivityEntryFormProps {
  catalog: CatalogEntry[]
  increment: Increment
  onSubmit: (entry: ActivityEntry) => void
}

export interface ActivityEntryForm {
  element: HTMLElement
  update(props: Partial<ActivityEntryFormProps>): void
  destroy(): void
}

export function createActivityEntryForm(
  container: HTMLElement,
  props: ActivityEntryFormProps
): ActivityEntryForm {
  let currentProps = { ...props }

  // State
  let nameValue = ""
  let startTimeValue = ""
  let endTimeValue = ""
  let categoryValue: ActivityCategory = "other"

  // Root form element
  const form = document.createElement("form")
  form.className = "activity-entry-form"
  form.noValidate = true

  // --- Activity Name Field ---
  const nameGroup = document.createElement("div")
  nameGroup.className = "form-group"

  const nameLabel = document.createElement("label")
  nameLabel.textContent = "Activity Name"
  nameLabel.className = "form-label"

  const nameInputContainer = document.createElement("div")
  nameInputContainer.className = "form-input-container"

  const nameError = document.createElement("span")
  nameError.className = "form-error"
  nameError.setAttribute("aria-live", "polite")

  nameGroup.appendChild(nameLabel)
  nameGroup.appendChild(nameInputContainer)
  nameGroup.appendChild(nameError)

  const activityAutocomplete = createActivityAutocomplete(nameInputContainer, {
    value: nameValue,
    catalog: currentProps.catalog,
    onChange: (value, entry) => {
      nameValue = value
      if (entry) {
        categoryValue = entry.category
        categorySelect.value = entry.category
      }
      clearError(nameError)
    },
  })

  // --- Start Time Field ---
  const startGroup = document.createElement("div")
  startGroup.className = "form-group"

  const startLabel = document.createElement("label")
  startLabel.textContent = "Start Time"
  startLabel.className = "form-label"

  const startInputContainer = document.createElement("div")
  startInputContainer.className = "form-input-container"

  const startError = document.createElement("span")
  startError.className = "form-error"
  startError.setAttribute("aria-live", "polite")

  startGroup.appendChild(startLabel)
  startGroup.appendChild(startInputContainer)
  startGroup.appendChild(startError)

  const startTimeAutocomplete = createTimeAutocomplete(startInputContainer, {
    value: startTimeValue,
    increment: currentProps.increment,
    onChange: (value) => {
      startTimeValue = value
      clearError(startError)
    },
  })

  // --- End Time Field ---
  const endGroup = document.createElement("div")
  endGroup.className = "form-group"

  const endLabel = document.createElement("label")
  endLabel.textContent = "End Time"
  endLabel.className = "form-label"

  const endInputContainer = document.createElement("div")
  endInputContainer.className = "form-input-container"

  const endError = document.createElement("span")
  endError.className = "form-error"
  endError.setAttribute("aria-live", "polite")

  endGroup.appendChild(endLabel)
  endGroup.appendChild(endInputContainer)
  endGroup.appendChild(endError)

  const endTimeAutocomplete = createTimeAutocomplete(endInputContainer, {
    value: endTimeValue,
    increment: currentProps.increment,
    onChange: (value) => {
      endTimeValue = value
      clearError(endError)
    },
  })

  // --- Category Field ---
  const categoryGroup = document.createElement("div")
  categoryGroup.className = "form-group"

  const categoryLabel = document.createElement("label")
  categoryLabel.textContent = "Category"
  categoryLabel.className = "form-label"

  const categorySelect = document.createElement("select")
  categorySelect.className = "form-select"

  CATEGORIES.forEach((cat) => {
    const option = document.createElement("option")
    option.value = cat
    option.textContent = cat.charAt(0).toUpperCase() + cat.slice(1)
    if (cat === "other") option.selected = true
    categorySelect.appendChild(option)
  })

  categorySelect.addEventListener("change", () => {
    categoryValue = categorySelect.value as ActivityCategory
  })

  const categoryError = document.createElement("span")
  categoryError.className = "form-error"
  categoryError.setAttribute("aria-live", "polite")

  categoryGroup.appendChild(categoryLabel)
  categoryGroup.appendChild(categorySelect)
  categoryGroup.appendChild(categoryError)

  // --- Submit Button ---
  const submitButton = document.createElement("button")
  submitButton.type = "submit"
  submitButton.className = "form-submit"
  submitButton.textContent = "Log Activity"

  // Assemble form
  form.appendChild(nameGroup)
  form.appendChild(startGroup)
  form.appendChild(endGroup)
  form.appendChild(categoryGroup)
  form.appendChild(submitButton)

  container.appendChild(form)

  // --- Helpers ---
  function clearError(el: HTMLElement): void {
    el.textContent = ""
  }

  function showErrors(errors: Record<string, string>): void {
    clearError(nameError)
    clearError(startError)
    clearError(endError)
    clearError(categoryError)

    if (errors.name) nameError.textContent = errors.name
    if (errors.startTime) startError.textContent = errors.startTime
    if (errors.endTime) endError.textContent = errors.endTime
    if (errors.category) categoryError.textContent = errors.category
  }

  function getTodayDate(): string {
    const now = new Date()
    const yyyy = now.getFullYear()
    const mm = String(now.getMonth() + 1).padStart(2, "0")
    const dd = String(now.getDate()).padStart(2, "0")
    return `${yyyy}-${mm}-${dd}`
  }

  // --- Form submission ---
  form.addEventListener("submit", (e) => {
    e.preventDefault()

    const partial = {
      name: nameValue,
      startTime: startTimeValue,
      endTime: endTimeValue,
      category: categoryValue || "other",
    }

    const result = validationService.validateEntry(partial)

    if (!result.valid) {
      showErrors(result.errors)
      return
    }

    const entry: ActivityEntry = {
      id: Date.now().toString(),
      name: partial.name,
      startTime: partial.startTime,
      endTime: partial.endTime,
      category: partial.category as ActivityCategory,
      date: getTodayDate(),
    }

    currentProps.onSubmit(entry)

    // Reset form
    nameValue = ""
    startTimeValue = ""
    endTimeValue = ""
    categoryValue = "other"
    activityAutocomplete.update({ value: "" })
    startTimeAutocomplete.update({ value: "" })
    endTimeAutocomplete.update({ value: "" })
    categorySelect.value = "other"
    showErrors({})
  })

  return {
    element: form,

    update(newProps: Partial<ActivityEntryFormProps>): void {
      if (newProps.catalog !== undefined) {
        currentProps.catalog = newProps.catalog
        activityAutocomplete.update({ catalog: newProps.catalog })
      }
      if (newProps.increment !== undefined && newProps.increment !== currentProps.increment) {
        currentProps.increment = newProps.increment
        startTimeAutocomplete.update({ increment: newProps.increment })
        endTimeAutocomplete.update({ increment: newProps.increment })
      }
      if (newProps.onSubmit !== undefined) {
        currentProps.onSubmit = newProps.onSubmit
      }
    },

    destroy(): void {
      activityAutocomplete.destroy()
      startTimeAutocomplete.destroy()
      endTimeAutocomplete.destroy()
      container.removeChild(form)
    },
  }
}
