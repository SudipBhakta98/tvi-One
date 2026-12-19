# Component Library Module

Frontend: `src/modules/library/` · Backend: library controllers / model / routes (`/api/library/*`).
Built on the same layers and look as the Finance module (indigo accent, slate surfaces, emerald / amber / rose status colors).

```
App.jsx                      route /library, wrapped in LibraryProvider
  └─ pages/LibraryPage.jsx           KPI cards, filters, component register
       └─ components/                dialogs and shared pieces
            └─ api.js                one axios call per backend route
```

| File | Role |
|---|---|
| `api.js` | `libraryApi` (components sent as multipart with images and attachments, file blob) and `supplierApi` (supplier entries) |
| `pages/LibraryPage.jsx` | Register: search, Supplier / Month / Sourcing filters, KPI cards; `?create=1` opens Add Component |
| `components/libraryComponents/ComponentDetailDialog.jsx` | Component overview, price summary, supplier register; owns edit / delete confirmations |
| `components/libraryComponents/ComponentFormDialog.jsx` | One form for create and edit (specifications, images, attachments) |
| `components/libraryComponents/LibraryBadges.jsx` | `SourcingBadge` (Multi Source / Single Source / No Supplier) |
| `components/supplierComponents/SupplierFormDialog.jsx` | One form for add and edit supplier |
| `components/libraryComponents/ComponentFilePicker.jsx` | Add / remove images or attachments in the form |
| `components/libraryComponents/ComponentFilesPanel.jsx` | Images and attachments with download |
| `constants/libraryFiles.js` | File limits, accepted types, units |
| `components/common/` | `ComponentImage`, `FormField`, `ConfirmDialog` |
| `contexts/LibraryContext.jsx` | `components`, `storeComponents`, `upsertComponent`, `removeComponent` |
| `hooks/useLibraryImage.js` | Loads stored images through the authenticated file route (blob, cached) |
| `utils/libraryFormat.js` | `formatPrice` (keeps decimals), sourcing status, price stats |
| `constants/libraryRoles.js` | `LIBRARY_ROLES` used by the sidebar |

Reused from Finance (no copies): `ExcelFilterDropdown`, `useMultiFilter`, `decimalOnly`, `parseDateString`, `formatDisplayDate`.

Sourcing status: **No Supplier** = 0 suppliers, **Single Source** = 1 supplier, **Multi Source** = 2 or more.
