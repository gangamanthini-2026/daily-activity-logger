import type { ActivityEntry, CatalogEntry } from "../types"
import { DEFAULT_CATALOG } from "../constants"

const ENTRIES_KEY = "dal:entries"
const CATALOG_KEY = "dal:catalog"

export interface StorageService {
  loadEntries(): ActivityEntry[]
  saveEntries(entries: ActivityEntry[]): void
  loadCatalog(): CatalogEntry[]
  saveCatalog(catalog: CatalogEntry[]): void
}

export function createStorageService(): StorageService {
  function loadEntries(): ActivityEntry[] {
    try {
      const raw = localStorage.getItem(ENTRIES_KEY)
      if (raw === null) return []
      return JSON.parse(raw) as ActivityEntry[]
    } catch (e) {
      if (e instanceof SyntaxError) {
        console.warn("dal: malformed JSON in entries storage, falling back to empty list", e)
        return []
      }
      throw e
    }
  }

  function saveEntries(entries: ActivityEntry[]): void {
    try {
      localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries))
    } catch (e) {
      throw e
    }
  }

  function loadCatalog(): CatalogEntry[] {
    try {
      const raw = localStorage.getItem(CATALOG_KEY)
      if (raw === null) return [...DEFAULT_CATALOG]
      return JSON.parse(raw) as CatalogEntry[]
    } catch (e) {
      if (e instanceof SyntaxError) {
        console.warn("dal: malformed JSON in catalog storage, falling back to default catalog", e)
        return [...DEFAULT_CATALOG]
      }
      throw e
    }
  }

  function saveCatalog(catalog: CatalogEntry[]): void {
    try {
      localStorage.setItem(CATALOG_KEY, JSON.stringify(catalog))
    } catch (e) {
      throw e
    }
  }

  return { loadEntries, saveEntries, loadCatalog, saveCatalog }
}
