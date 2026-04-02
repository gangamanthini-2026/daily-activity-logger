import type { Increment } from "../types"
import { TimeService } from "../services/TimeService"

export interface TimeAutocompleteProps {
  value: string
  increment: Increment
  onChange: (value: string) => void
}

export interface TimeAutocomplete {
  element: HTMLElement
  update(props: Partial<TimeAutocompleteProps>): void
  destroy(): void
}

export function createTimeAutocomplete(
  container: HTMLElement,
  props: TimeAutocompleteProps
): TimeAutocomplete {
  let currentProps = { ...props }
  let suggestions: string[] = TimeService.generateSuggestions(currentProps.increment)
  let activeIndex = -1
  let isOpen = false

  // Build DOM
  const wrapper = document.createElement("div")
  wrapper.className = "time-autocomplete"
  wrapper.style.position = "relative"
  wrapper.style.display = "inline-block"

  const input = document.createElement("input")
  input.type = "text"
  input.className = "time-autocomplete__input"
  input.value = currentProps.value
  input.setAttribute("autocomplete", "off")

  const dropdown = document.createElement("ul")
  dropdown.className = "time-autocomplete__dropdown"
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

  function getFilteredSuggestions(): string[] {
    const prefix = input.value
    return prefix
      ? TimeService.filterSuggestions(suggestions, prefix)
      : suggestions
  }

  function renderDropdown(items: string[]): void {
    dropdown.innerHTML = ""
    activeIndex = -1
    items.forEach((item, idx) => {
      const li = document.createElement("li")
      li.className = "time-autocomplete__item"
      li.textContent = item
      li.style.padding = "4px 8px"
      li.style.cursor = "pointer"
      li.addEventListener("mousedown", (e) => {
        // Use mousedown so it fires before blur
        e.preventDefault()
        selectItem(item)
      })
      li.addEventListener("mouseover", () => {
        setActiveIndex(idx)
      })
      dropdown.appendChild(li)
    })
  }

  function setActiveIndex(idx: number): void {
    const items = dropdown.querySelectorAll<HTMLLIElement>(".time-autocomplete__item")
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
    const items = getFilteredSuggestions()
    renderDropdown(items)
    dropdown.style.display = items.length > 0 ? "block" : "none"
    isOpen = true
  }

  function closeDropdown(): void {
    dropdown.style.display = "none"
    isOpen = false
    activeIndex = -1
  }

  function selectItem(value: string): void {
    input.value = value
    currentProps.onChange(value)
    closeDropdown()
  }

  // Event listeners
  input.addEventListener("focus", () => {
    suggestions = TimeService.generateSuggestions(currentProps.increment)
    openDropdown()
  })

  input.addEventListener("input", () => {
    openDropdown()
  })

  input.addEventListener("blur", () => {
    // Small delay to allow mousedown on dropdown items to fire first
    setTimeout(() => {
      closeDropdown()
    }, 150)
  })

  input.addEventListener("keydown", (e: KeyboardEvent) => {
    if (!isOpen) return
    const items = dropdown.querySelectorAll<HTMLLIElement>(".time-autocomplete__item")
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
        selectItem(items[activeIndex].textContent ?? "")
      } else {
        // Confirm typed value as-is
        currentProps.onChange(input.value)
        closeDropdown()
      }
    } else if (e.key === "Escape") {
      closeDropdown()
    }
  })

  return {
    element: wrapper,

    update(newProps: Partial<TimeAutocompleteProps>): void {
      if (newProps.value !== undefined && newProps.value !== input.value) {
        input.value = newProps.value
      }
      if (newProps.onChange !== undefined) {
        currentProps.onChange = newProps.onChange
      }
      if (newProps.increment !== undefined && newProps.increment !== currentProps.increment) {
        currentProps.increment = newProps.increment
        suggestions = TimeService.generateSuggestions(currentProps.increment)
        if (isOpen) openDropdown()
      }
    },

    destroy(): void {
      container.removeChild(wrapper)
    },
  }
}
