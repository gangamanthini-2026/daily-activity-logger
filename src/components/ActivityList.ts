import type { ActivityEntry } from "../types"

export interface ActivityListProps {
  entries: ActivityEntry[]
  onDelete: (id: string) => void
}

export interface ActivityList {
  element: HTMLElement
  update(props: Partial<ActivityListProps>): void
  destroy(): void
}

export function createActivityList(
  container: HTMLElement,
  props: ActivityListProps
): ActivityList {
  let currentProps = { ...props }

  const wrapper = document.createElement("div")
  wrapper.className = "activity-list"

  container.appendChild(wrapper)

  function sortedEntries(entries: ActivityEntry[]): ActivityEntry[] {
    return [...entries].sort((a, b) => a.startTime.localeCompare(b.startTime))
  }

  function render(): void {
    wrapper.innerHTML = ""

    const sorted = sortedEntries(currentProps.entries)

    if (sorted.length === 0) {
      const empty = document.createElement("p")
      empty.className = "activity-list__empty"
      empty.textContent = "No activities logged yet."
      wrapper.appendChild(empty)
      return
    }

    const table = document.createElement("table")
    table.className = "activity-list__table"

    const thead = document.createElement("thead")
    const headerRow = document.createElement("tr")
    ;["Name", "Start", "End", "Category", ""].forEach((text) => {
      const th = document.createElement("th")
      th.textContent = text
      headerRow.appendChild(th)
    })
    thead.appendChild(headerRow)
    table.appendChild(thead)

    const tbody = document.createElement("tbody")
    sorted.forEach((entry) => {
      const tr = document.createElement("tr")
      tr.className = "activity-list__row"
      tr.dataset.id = entry.id

      const nameTd = document.createElement("td")
      nameTd.className = "activity-list__name"
      nameTd.textContent = entry.name

      const startTd = document.createElement("td")
      startTd.className = "activity-list__start-time"
      startTd.textContent = entry.startTime

      const endTd = document.createElement("td")
      endTd.className = "activity-list__end-time"
      endTd.textContent = entry.endTime

      const categoryTd = document.createElement("td")
      categoryTd.className = "activity-list__category"
      categoryTd.textContent = entry.category

      const actionTd = document.createElement("td")
      const deleteBtn = document.createElement("button")
      deleteBtn.className = "activity-list__delete"
      deleteBtn.textContent = "Delete"
      deleteBtn.type = "button"
      deleteBtn.addEventListener("click", () => {
        currentProps.onDelete(entry.id)
      })
      actionTd.appendChild(deleteBtn)

      tr.appendChild(nameTd)
      tr.appendChild(startTd)
      tr.appendChild(endTd)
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

    update(newProps: Partial<ActivityListProps>): void {
      if (newProps.entries !== undefined) {
        currentProps.entries = newProps.entries
      }
      if (newProps.onDelete !== undefined) {
        currentProps.onDelete = newProps.onDelete
      }
      render()
    },

    destroy(): void {
      container.removeChild(wrapper)
    },
  }
}
