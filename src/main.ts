import type { ActivityEntry, ActivityCategory, CatalogEntry, Increment } from "./types"
import { createStorageService } from "./services/StorageService"
import { createCatalogService } from "./services/CatalogService"
import { createActivityEntryForm } from "./components/ActivityEntryForm"
import { createActivityList } from "./components/ActivityList"
import { createCatalogManagementView } from "./components/CatalogManagementView"
import { createIncrementSelector } from "./components/IncrementSelector"

// --- Services ---
const storageService = createStorageService()
const catalogService = createCatalogService()

// --- App State (12.1) ---
let entries: ActivityEntry[] = storageService.loadEntries()
let catalog: CatalogEntry[] = catalogService.initialize(storageService.loadCatalog())
storageService.saveCatalog(catalog)

let currentIncrement: Increment = 15

// --- Layout ---
const appEl = document.getElementById("app")!

const header = document.createElement("header")
header.innerHTML = "<h1>Daily Activity Logger</h1>"
appEl.appendChild(header)

const main = document.createElement("main")
appEl.appendChild(main)

// Increment selector section
const incrementSection = document.createElement("section")
incrementSection.className = "section-increment"
const incrementLabel = document.createElement("label")
incrementLabel.textContent = "Time increment: "
incrementSection.appendChild(incrementLabel)
main.appendChild(incrementSection)

// Entry form section
const formSection = document.createElement("section")
formSection.className = "section-form"
const formHeading = document.createElement("h2")
formHeading.textContent = "Log Activity"
formSection.appendChild(formHeading)
main.appendChild(formSection)

// Activity list section
const listSection = document.createElement("section")
listSection.className = "section-list"
const listHeading = document.createElement("h2")
listHeading.textContent = "Today's Activities"
listSection.appendChild(listHeading)
main.appendChild(listSection)

// Catalog management section
const catalogSection = document.createElement("section")
catalogSection.className = "section-catalog"
const catalogHeading = document.createElement("h2")
catalogHeading.textContent = "Manage Activity Catalog"
catalogSection.appendChild(catalogHeading)
main.appendChild(catalogSection)

// --- Components ---

// 12.5: IncrementSelector — onChange regenerates time suggestions in ActivityEntryForm
const incrementSelector = createIncrementSelector(incrementSection, {
  value: currentIncrement,
  onChange: (increment: Increment) => {
    currentIncrement = increment
    entryForm.update({ increment })
  },
})

// 12.3: ActivityList.onDelete — remove entry from storage, refresh list
const activityList = createActivityList(listSection, {
  entries,
  onDelete: (id: string) => {
    entries = entries.filter((e) => e.id !== id)
    storageService.saveEntries(entries)
    activityList.update({ entries })
  },
})

// 12.2: ActivityEntryForm.onSubmit — validate, save, update catalog, refresh list
const entryForm = createActivityEntryForm(formSection, {
  catalog,
  increment: currentIncrement,
  onSubmit: (entry: ActivityEntry) => {
    // Save entry
    entries = [...entries, entry]
    storageService.saveEntries(entries)

    // Update catalog: if name exists update category, otherwise add new
    const exists = catalog.some((c) => c.name === entry.name)
    if (exists) {
      catalog = catalogService.updateCategory(catalog, entry.name, entry.category)
    } else {
      catalog = catalogService.addIfNew(catalog, entry.name, entry.category)
    }
    storageService.saveCatalog(catalog)

    // Refresh list and form autocomplete
    activityList.update({ entries })
    entryForm.update({ catalog })
    catalogView.update({ catalog })
  },
})

// 12.4: CatalogManagementView.onUpdateCategory — update catalog, persist, refresh autocomplete
const catalogView = createCatalogManagementView(catalogSection, {
  catalog,
  onUpdateCategory: (name: string, category: ActivityCategory) => {
    catalog = catalogService.updateCategory(catalog, name, category)
    storageService.saveCatalog(catalog)
    entryForm.update({ catalog })
    catalogView.update({ catalog })
  },
})
