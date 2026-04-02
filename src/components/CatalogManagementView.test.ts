/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from "vitest"
import { createCatalogManagementView } from "./CatalogManagementView"
import type { CatalogEntry } from "../types"

function makeEntry(overrides: Partial<CatalogEntry> = {}): CatalogEntry {
  return { name: "exercise", category: "health", ...overrides }
}

describe("CatalogManagementView - unit tests", () => {
  it("shows empty state when catalog is empty", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    createCatalogManagementView(container, { catalog: [], onUpdateCategory: vi.fn() })

    const empty = container.querySelector(".catalog-management__empty")
    expect(empty).not.toBeNull()
    expect(empty!.textContent).toBe("No catalog entries found.")

    document.body.removeChild(container)
  })

  it("renders a row for each catalog entry", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    const catalog = [
      makeEntry({ name: "exercise", category: "health" }),
      makeEntry({ name: "reading", category: "productivity" }),
    ]

    createCatalogManagementView(container, { catalog, onUpdateCategory: vi.fn() })

    const rows = container.querySelectorAll(".catalog-management__row")
    expect(rows.length).toBe(2)

    document.body.removeChild(container)
  })

  it("displays the activity name in each row", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    createCatalogManagementView(container, {
      catalog: [makeEntry({ name: "yoga", category: "health" })],
      onUpdateCategory: vi.fn(),
    })

    const name = container.querySelector(".catalog-management__name")
    expect(name!.textContent).toBe("yoga")

    document.body.removeChild(container)
  })

  it("pre-selects the current category in the dropdown", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    createCatalogManagementView(container, {
      catalog: [makeEntry({ name: "gaming", category: "entertainment" })],
      onUpdateCategory: vi.fn(),
    })

    const select = container.querySelector<HTMLSelectElement>(".catalog-management__select")!
    expect(select.value).toBe("entertainment")

    document.body.removeChild(container)
  })

  it("dropdown contains all 6 category options", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    createCatalogManagementView(container, {
      catalog: [makeEntry()],
      onUpdateCategory: vi.fn(),
    })

    const options = Array.from(
      container.querySelectorAll<HTMLOptionElement>(".catalog-management__select option")
    ).map((o) => o.value)

    expect(options).toEqual([
      "productivity",
      "health",
      "entertainment",
      "social",
      "personal care",
      "other",
    ])

    document.body.removeChild(container)
  })

  it("calls onUpdateCategory with name and selected category on save", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    const onUpdateCategory = vi.fn()
    createCatalogManagementView(container, {
      catalog: [makeEntry({ name: "exercise", category: "health" })],
      onUpdateCategory,
    })

    const select = container.querySelector<HTMLSelectElement>(".catalog-management__select")!
    select.value = "productivity"

    const saveBtn = container.querySelector<HTMLButtonElement>(".catalog-management__save")!
    saveBtn.click()

    expect(onUpdateCategory).toHaveBeenCalledOnce()
    expect(onUpdateCategory).toHaveBeenCalledWith("exercise", "productivity")

    document.body.removeChild(container)
  })

  it("clears inline error on successful save", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    createCatalogManagementView(container, {
      catalog: [makeEntry({ name: "exercise", category: "health" })],
      onUpdateCategory: vi.fn(),
    })

    const select = container.querySelector<HTMLSelectElement>(".catalog-management__select")!
    select.value = "productivity"

    const saveBtn = container.querySelector<HTMLButtonElement>(".catalog-management__save")!
    saveBtn.click()

    const error = container.querySelector(".catalog-management__error")
    expect(error!.textContent).toBe("")

    document.body.removeChild(container)
  })

  it("update() re-renders with new catalog", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    const view = createCatalogManagementView(container, {
      catalog: [],
      onUpdateCategory: vi.fn(),
    })

    expect(container.querySelector(".catalog-management__empty")).not.toBeNull()

    view.update({ catalog: [makeEntry()] })

    expect(container.querySelector(".catalog-management__empty")).toBeNull()
    expect(container.querySelectorAll(".catalog-management__row").length).toBe(1)

    document.body.removeChild(container)
  })

  it("destroy() removes the element from the container", () => {
    const container = document.createElement("div")
    document.body.appendChild(container)

    const view = createCatalogManagementView(container, {
      catalog: [makeEntry()],
      onUpdateCategory: vi.fn(),
    })
    view.destroy()

    expect(container.querySelector(".catalog-management")).toBeNull()

    document.body.removeChild(container)
  })
})
