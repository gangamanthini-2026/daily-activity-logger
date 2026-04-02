import type { Increment } from "../types"

export interface IncrementSelectorProps {
  value: Increment
  onChange: (increment: Increment) => void
}

export interface IncrementSelector {
  element: HTMLElement
  update(props: Partial<IncrementSelectorProps>): void
  destroy(): void
}

const INCREMENTS: Increment[] = [5, 10, 15]
const DEFAULT_INCREMENT: Increment = 15

export function createIncrementSelector(
  container: HTMLElement,
  props: IncrementSelectorProps
): IncrementSelector {
  let currentProps: IncrementSelectorProps = {
    value: props.value ?? DEFAULT_INCREMENT,
    onChange: props.onChange,
  }

  const select = document.createElement("select")
  select.className = "increment-selector"

  INCREMENTS.forEach((inc) => {
    const option = document.createElement("option")
    option.value = String(inc)
    option.textContent = `${inc} min`
    if (inc === currentProps.value) {
      option.selected = true
    }
    select.appendChild(option)
  })

  select.addEventListener("change", () => {
    const parsed = parseInt(select.value, 10) as Increment
    currentProps.value = parsed
    currentProps.onChange(parsed)
  })

  container.appendChild(select)

  return {
    element: select,

    update(newProps: Partial<IncrementSelectorProps>): void {
      if (newProps.onChange !== undefined) {
        currentProps.onChange = newProps.onChange
      }
      if (newProps.value !== undefined && newProps.value !== currentProps.value) {
        currentProps.value = newProps.value
        select.value = String(newProps.value)
      }
    },

    destroy(): void {
      container.removeChild(select)
    },
  }
}
