import type { CatalogEntry } from "../types"
import { createCatalogService } from "../services/CatalogService"

const catalogService = createCatalogService()

export interface ActivityAutocompleteProps {
  value: string
  catalog: CatalogEntry[]
  onChange: (value: string, entry?: CatalogEntry) => void
}

export interface ActivityAutocomplete {
  element: HTMLElement
  update(props: Partial<ActivityAutocompleteProps>): void
  destroy(): void
}

export function createActivityAutocomplete(
  container: HTMLElement,
  props: ActivityAutocompleteProps
): ActivityAutocomplete {
  let currentProps = { ...props }
  let activeIndex = -1
  let isOpen = false

  // Build DOM
  const wrapper = document.createElement("div")
  wrapper.className = "activity-autocomplete"
  wrapper.style.position = "relative"
  wrapper.style.display = "inline-block"

  const input = document.createElement("input")
  input.type = "text"
  input.className = "activity-autocomplete__input"
  input.value = currentProps.value
  input.setAttribute("autocomplete", "off")

  const dropdown = document.createElement("ul")
  dropdown.className = "activity-autocomplete__dropdown"
  dropdown.style.position = "absolute"
  dropdown.style.top = "100%"
  dropdown.style.left = "0"
  dropdown.style.zIndex = "1000"
  dropdown.style.listStyle = "none"
  dropdown.style.margin = "0"
  dropdown.style.padding = "0"
  dropdown.style.display = "none"
  dropdown.style.maxHeight = "200px"
  dropdown.style.overflowY = "auto"
  dropdown.style.background = "#fff"
  dropdown.style.border = "1px solid #ccc"
  dropdown.style.minWidth = "100%"

  wrapper.appendChild(input)
  wrapper.appendChild(dropdown)
  container.appendChild(wrapper)

  function getFilteredEntries(): CatalogEntry[] {
    return catalogService.filter(currentProps.catalog, input.value)
  }

  function renderDropdown(entries: CatalogEntry[]): void {
    dropdown.innerHTML = ""
    activeIndex = -1
    entries.forEach((entry, idx) => {
      const li = document.createElement("li")
      li.className = "activity-autocomplete__item"
      li.textContent = entry.name
      li.style.padding = "4px 8px"
      li.style.cursor = "pointer"
      li.addEventListener("mousedown", (e) => {
        e.preventDefault()
        selectItem(entry)
      })
      li.addEventListener("mouseover", () => {
        setActiveIndex(idx)
      })
      dropdown.appendChild(li)
    })
  }

  function setActiveIndex(idx: number): void {
    const items = dropdown.querySelectorAll<HTMLLIElement>(".activity-autocomplete__item")
    if (activeIndex >= 0 && activeIndex < items.length) {
      items[activeIndex].style.background = ""
    }
    activeIndex = idx
    if (activeIndex >= 0 && activeIndex < items.length) {
      items[activeIndex].style.background = "#e8e8e8"
      items[activeIndex].scrollIntoView({ block: "nearest" })
    }
  }

  function openDropdown(): void {
    const entries = getFilteredEntries()
    renderDropdown(entries)
    dropdown.style.display = entries.length > 0 ? "block" : "none"
    isOpen = true
  }

  function closeDropdown(): void {
    dropdown.style.display = "none"
    isOpen = false
    activeIndex = -1
  }

  function selectItem(entry: CatalogEntry): void {
    input.value = entry.name
    currentProps.onChange(entry.name, entry)
    closeDropdown()
  }

  // Event listeners
  input.addEventListener("focus", () => {
    openDropdown()
  })

  input.addEventListener("input", () => {
    openDropdown()
  })

  input.addEventListener("blur", () => {
    setTimeout(() => {
      closeDropdown()
    }, 150)
  })

  input.addEventListener("keydown", (e: KeyboardEvent) => {
    if (!isOpen) return
    const items = dropdown.querySelectorAll<HTMLLIElement>(".activity-autocomplete__item")
    const count = items.length

    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex(Math.min(activeIndex + 1, count - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex(Math.max(activeIndex - 1, 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (activeIndex >= 0 && activeIndex < count) {
        const entry = getFilteredEntries()[activeIndex]
        if (entry) selectItem(entry)
      } else {
        // Confirm typed value as-is (no catalog entry)
        currentProps.onChange(input.value, undefined)
        closeDropdown()
      }
    } else if (e.key === "Escape") {
      closeDropdown()
    }
  })

  return {
    element: wrapper,

    update(newProps: Partial<ActivityAutocompleteProps>): void {
      if (newProps.value !== undefined && newProps.value !== input.value) {
        input.value = newProps.value
      }
      if (newProps.onChange !== undefined) {
        currentProps.onChange = newProps.onChange
      }
      if (newProps.catalog !== undefined) {
        currentProps.catalog = newProps.catalog
        if (isOpen) openDropdown()
      }
    },

    destroy(): void {
      container.removeChild(wrapper)
    },
  }
}
