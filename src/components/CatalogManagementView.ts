import type { ActivityCategory, CatalogEntry } from "../types"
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

export interface CatalogManagementViewProps {
  catalog: CatalogEntry[]
  onUpdateCategory: (name: string, category: ActivityCategory) => void
}

export interface CatalogManagementView {
  element: HTMLElement
  update(props: Partial<CatalogManagementViewProps>): void
  destroy(): void
}

export function createCatalogManagementView(
  container: HTMLElement,
  props: CatalogManagementViewProps
): CatalogManagementView {
  let currentProps = { ...props }

  const wrapper = document.createElement("div")
  wrapper.className = "catalog-management"

  container.appendChild(wrapper)

  function render(): void {
    wrapper.innerHTML = ""

    if (currentProps.catalog.length === 0) {
      const empty = document.createElement("p")
      empty.className = "catalog-management__empty"
      empty.textContent = "No catalog entries found."
      wrapper.appendChild(empty)
      return
    }

    const table = document.createElement("table")
    table.className = "catalog-management__table"

    const thead = document.createElement("thead")
    const headerRow = document.createElement("tr")
    ;["Activity", "Category", ""].forEach((text) => {
      const th = document.createElement("th")
      th.textContent = text
      headerRow.appendChild(th)
    })
    thead.appendChild(headerRow)
    table.appendChild(thead)

    const tbody = document.createElement("tbody")

    currentProps.catalog.forEach((entry) => {
      const tr = document.createElement("tr")
      tr.className = "catalog-management__row"
      tr.dataset.name = entry.name

      // Name cell
      const nameTd = document.createElement("td")
      nameTd.className = "catalog-management__name"
      nameTd.textContent = entry.name

      // Category selector cell
      const categoryTd = document.createElement("td")
      categoryTd.className = "catalog-management__category-cell"

      const select = document.createElement("select")
      select.className = "catalog-management__select"
      select.setAttribute("aria-label", `Category for ${entry.name}`)

      CATEGORIES.forEach((cat) => {
        const option = document.createElement("option")
        option.value = cat
        option.textContent = cat.charAt(0).toUpperCase() + cat.slice(1)
        if (cat === entry.category) option.selected = true
        select.appendChild(option)
      })

      const errorSpan = document.createElement("span")
      errorSpan.className = "catalog-management__error"
      errorSpan.setAttribute("aria-live", "polite")

      categoryTd.appendChild(select)
      categoryTd.appendChild(errorSpan)

      // Action cell
      const actionTd = document.createElement("td")
      const saveBtn = document.createElement("button")
      saveBtn.type = "button"
      saveBtn.className = "catalog-management__save"
      saveBtn.textContent = "Save"

      saveBtn.addEventListener("click", () => {
        const selectedCategory = select.value
        const result = validationService.validateCategoryUpdate(entry.name, selectedCategory)

        if (!result.valid) {
          errorSpan.textContent = result.errors.category ?? "Invalid category"
          return
        }

        errorSpan.textContent = ""
        currentProps.onUpdateCategory(entry.name, selectedCategory as ActivityCategory)
      })

      actionTd.appendChild(saveBtn)

      tr.appendChild(nameTd)
      tr.appendChild(categoryTd)
      tr.appendChild(actionTd)
      tbody.appendChild(tr)
    })

    table.appendChild(tbody)
    wrapper.appendChild(table)
  }

  render()

  return {
    element: wrapper,

    update(newProps: Partial<CatalogManagementViewProps>): void {
      if (newProps.catalog !== undefined) {
        currentProps.catalog = newProps.catalog
      }
      if (newProps.onUpdateCategory !== undefined) {
        currentProps.onUpdateCategory = newProps.onUpdateCategory
      }
      render()
    },

    destroy(): void {
      container.removeChild(wrapper)
    },
  }
}
