import type { ActivityCategory, CatalogEntry } from "../types"
import { DEFAULT_CATALOG } from "../constants"

export interface CatalogService {
  initialize(stored: CatalogEntry[]): CatalogEntry[]
  addIfNew(catalog: CatalogEntry[], name: string, category: ActivityCategory): CatalogEntry[]
  updateCategory(catalog: CatalogEntry[], name: string, category: ActivityCategory): CatalogEntry[]
  filter(catalog: CatalogEntry[], query: string): CatalogEntry[]
}

export function createCatalogService(): CatalogService {
  function initialize(stored: CatalogEntry[]): CatalogEntry[] {
    const result = [...stored]
    for (const defaultEntry of DEFAULT_CATALOG) {
      const exists = stored.some((e) => e.name === defaultEntry.name)
      if (!exists) {
        result.push({ ...defaultEntry })
      }
    }
    return result
  }

  function addIfNew(catalog: CatalogEntry[], name: string, category: ActivityCategory): CatalogEntry[] {
    const exists = catalog.some((e) => e.name === name)
    if (exists) return catalog
    return [...catalog, { name, category }]
  }

  function updateCategory(catalog: CatalogEntry[], name: string, category: ActivityCategory): CatalogEntry[] {
    const index = catalog.findIndex((e) => e.name === name)
    if (index === -1) return catalog
    const updated = [...catalog]
    updated[index] = { ...updated[index], category }
    return updated
  }

  function filter(catalog: CatalogEntry[], query: string): CatalogEntry[] {
    if (query === "") return catalog
    const lower = query.toLowerCase()
    return catalog.filter((e) => e.name.toLowerCase().includes(lower))
  }

  return { initialize, addIfNew, updateCategory, filter }
}
