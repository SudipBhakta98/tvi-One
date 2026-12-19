// src/modules/library/pages/LibraryPage.jsx
// Component Register: KPI cards, filters and the component ledger. Clicking a row opens ComponentDetailDialog.

import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { libraryApi } from "../api.js";
import { useLibrary } from "../contexts/LibraryContext.jsx";
import ExcelFilterDropdown from "../../finance/components/common/ExcelFilterDropdown.jsx";
import useMultiFilter from "../../finance/hooks/useMultiFilter.js";
import { formatDisplayDate, parseDateString } from "../../finance/utils/financeFormat.js";
import ComponentDetailDialog from "../components/libraryComponents/ComponentDetailDialog.jsx";
import ComponentFormDialog from "../components/libraryComponents/ComponentFormDialog.jsx";
import { SourcingBadge } from "../components/libraryComponents/LibraryBadges.jsx";
import ComponentImage from "../components/common/ComponentImage.jsx";
import {
  NO_SUPPLIER_OPTION,
  NO_SUPPLIER_VALUE,
  SOURCING,
  SOURCING_OPTIONS,
  formatPrice,
  getLowestSupplier,
  getSourcingStatus,
} from "../utils/libraryFormat.js";

// API row -> row used by this page: defaults what can be missing and derives the sourcing fields once.
const normalizeComponent = (item) => {
  const suppliers = item.suppliers || [];
  return {
    ...item,
    suppliers,
    componentName: (item.componentName ?? "").trim(),
    sourcing: getSourcingStatus(suppliers),
    lowestSupplier: getLowestSupplier(suppliers),
  };
};

export default function LibraryPage() {
  const { components, storeComponents, upsertComponent } = useLibrary();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState("");
  const [activeComponentId, setActiveComponentId] = useState(null);

  // ?create=1 in the URL opens the Add Component dialog; closing it removes the flag.
  const isCreateOpen = searchParams.get("create") === "1";
  const closeCreateComponent = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("create");
    setSearchParams(nextParams, { replace: true });
  };

  // A new component has no suppliers yet, so open it straight away to add them.
  const handleCreated = (created) => {
    upsertComponent(created);
    setActiveComponentId(created._id);
  };

  const loadComponents = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await libraryApi.getAll();
      if (!response.data?.success) throw new Error(response.data?.message || "Failed to load components.");
      storeComponents(response.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load components.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComponents();
  }, []);

  const allComponents = useMemo(() => components.map(normalizeComponent), [components]);

  // The search box narrows the loaded components by number, name, description, supplier or SAP code.
  const baseComponentsList = useMemo(() => {
    const searchTerm = searchInput.trim().toLowerCase();
    if (!searchTerm) return allComponents;
    return allComponents.filter((component) =>
      [
        component.componentNumber,
        component.componentName,
        component.description,
        component.material_type,
        component.finish,
        component.specifications,
        ...component.suppliers.flatMap((supplier) => [supplier.supplierName, supplier.sapCode]),
      ].some((field) => String(field ?? "").toLowerCase().includes(searchTerm)),
    );
  }, [allComponents, searchInput]);

  // Filter options come from the rows currently shown
  const supplierOptions = useMemo(() => {
    const names = new Set(baseComponentsList.flatMap((component) => component.suppliers.map((s) => s.supplierName.trim())));
    return [NO_SUPPLIER_OPTION, ...[...names].filter(Boolean).sort().map((name) => ({ value: name, label: name }))];
  }, [baseComponentsList]);

  const monthOptions = useMemo(() => {
    const monthMap = new Map();
    baseComponentsList.forEach((component) => {
      const parsed = parseDateString(component.createdAt);
      if (parsed) monthMap.set(parsed.key, parsed.label);
    });
    return [...monthMap.entries()].map(([value, label]) => ({ value, label })).sort((a, b) => b.value.localeCompare(a.value));
  }, [baseComponentsList]);

  const supplierFilter = useMultiFilter(supplierOptions);
  const monthFilter = useMultiFilter(monthOptions);
  const sourcingFilter = useMultiFilter(SOURCING_OPTIONS);

  const filteredComponents = useMemo(
    () =>
      baseComponentsList.filter((component) => {
        const supplierValues = component.suppliers.length
          ? component.suppliers.map((supplier) => supplier.supplierName.trim())
          : [NO_SUPPLIER_VALUE];
        return (
          supplierValues.some(supplierFilter.matches) &&
          sourcingFilter.matches(component.sourcing) &&
          monthFilter.matches(parseDateString(component.createdAt)?.key)
        );
      }),
    [baseComponentsList, supplierFilter.selectedValues, sourcingFilter.selectedValues, monthFilter.selectedValues], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // KPI totals for the rows currently shown
  const computedMetrics = useMemo(() => {
    const uniqueSuppliers = new Set();
    const totals = { sourced: 0, singleSource: 0, supplierEntries: 0 };

    filteredComponents.forEach((component) => {
      if (component.sourcing !== SOURCING.NONE) totals.sourced++;
      if (component.sourcing === SOURCING.SINGLE) totals.singleSource++;
      totals.supplierEntries += component.suppliers.length;
      component.suppliers.forEach((supplier) => uniqueSuppliers.add(supplier.supplierName.trim().toLowerCase()));
    });

    return {
      ...totals,
      total: filteredComponents.length,
      unsourced: filteredComponents.length - totals.sourced,
      uniqueSuppliers: uniqueSuppliers.size,
    };
  }, [filteredComponents]);

  const resetAllFilters = () => {
    setSearchInput("");
    supplierFilter.reset();
    monthFilter.reset();
    sourcingFilter.reset();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px] bg-slate-50 text-slate-500 font-medium">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <span>Loading component library...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px] bg-slate-50 text-rose-600 font-medium">
        {error}
      </div>
    );
  }

  const kpiCardsConfig = [
    { label: "Total Components", value: computedMetrics.total, sub: "Records in library", color: "text-slate-900", border: "border-l-indigo-500" },
    { label: "Sourced", value: computedMetrics.sourced, sub: "Have at least one supplier", color: "text-emerald-600", border: "border-l-emerald-500" },
    { label: "No Supplier", value: computedMetrics.unsourced, sub: "Awaiting sourcing", color: "text-rose-600", border: "border-l-rose-500" },
    { label: "Single Source", value: computedMetrics.singleSource, sub: "Only one supplier", color: "text-amber-600", border: "border-l-amber-400" },
    { label: "Supplier Entries", value: computedMetrics.supplierEntries, sub: "Component-supplier links", color: "text-indigo-700", border: "border-l-indigo-400" },
    { label: "Unique Suppliers", value: computedMetrics.uniqueSuppliers, sub: "Distinct vendors", color: "text-slate-900", border: "border-l-emerald-400" },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900 px-4 max-w-[1600px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Component Library</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage components, their approved suppliers, SAP codes and unit prices
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpiCardsConfig.map((card) => (
          <div
            key={card.label}
            className={`p-4 rounded-xl bg-white border border-slate-200 border-l-4 ${card.border} shadow-sm flex flex-col justify-between`}
          >
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">{card.label}</span>
            <div className={`my-2 text-2xl font-bold tracking-tight ${card.color}`}>{card.value}</div>
            <span className="text-xs text-slate-500">{card.sub}</span>
          </div>
        ))}
      </div>

      {/* Excel-Style Filters Control Bar */}
      <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
        <div className="relative flex-1 min-w-[240px]">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search component number, name, material, supplier, SAP code..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-8 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-semibold"
            >
              ✕
            </button>
          )}
        </div>

        <ExcelFilterDropdown title="Supplier" options={supplierOptions} selectedValues={supplierFilter.selectedValues} onChange={supplierFilter.setSelectedValues} />
        <ExcelFilterDropdown title="Month" options={monthOptions} selectedValues={monthFilter.selectedValues} onChange={monthFilter.setSelectedValues} />
        <ExcelFilterDropdown title="Sourcing" options={SOURCING_OPTIONS} selectedValues={sourcingFilter.selectedValues} onChange={sourcingFilter.setSelectedValues} />

        <button
          type="button"
          onClick={resetAllFilters}
          className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 transition"
        >
          Reset Filters
        </button>
      </div>

      {/* Ledger Table */}
      <div className="overflow-hidden border border-slate-200 rounded-xl bg-white shadow-sm">
        <div className="overflow-x-auto">
          {filteredComponents.length === 0 ? (
            <div className="text-center py-12 text-slate-400 font-medium text-sm">
              {allComponents.length === 0
                ? "No components in the library yet. Use Add Component to create one."
                : "No components match the selected filters."}
            </div>
          ) : (
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <th className="px-4 py-3 font-mono">Component No.</th>
                  <th className="px-4 py-3">Component Name</th>
                  <th className="px-4 py-3 text-center">Suppliers</th>
                  <th className="px-4 py-3 text-right">Lowest Price</th>
                  <th className="px-4 py-3 text-center">Sourcing</th>
                  <th className="px-4 py-3">Added On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredComponents.map((component) => (
                  <tr
                    key={component._id}
                    onClick={() => setActiveComponentId(component._id)}
                    className="cursor-pointer hover:bg-indigo-50/30 transition-colors group"
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <ComponentImage
                          imageUrl={component.imageUrl}
                          alt={component.componentName}
                          className="w-10 h-10 rounded-md border border-slate-200 shrink-0"
                        />
                        <span className="font-mono text-slate-600 font-medium group-hover:text-indigo-600">
                          {component.componentNumber}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 max-w-sm">
                      <div className="font-semibold text-slate-800">{component.componentName}</div>
                      {(component.material_type || component.description) && (
                        <div className="text-[11px] text-slate-500 truncate">
                          {[component.material_type, component.description].filter(Boolean).join(", ")}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center font-semibold text-slate-800">{component.suppliers.length}</td>
                    <td className="px-4 py-2.5 text-right">
                      {component.lowestSupplier ? (
                        <>
                          <div className="font-semibold text-emerald-600">{formatPrice(component.lowestSupplier.price)}</div>
                          <div className="text-[10px] text-slate-500">{component.lowestSupplier.supplierName}</div>
                        </>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center whitespace-nowrap">
                      <SourcingBadge status={component.sourcing} />
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{formatDisplayDate(component.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Dialogs */}
      {activeComponentId && (
        <ComponentDetailDialog componentId={activeComponentId} onClose={() => setActiveComponentId(null)} />
      )}

      {isCreateOpen && <ComponentFormDialog onClose={closeCreateComponent} onSuccess={handleCreated} />}
    </div>
  );
}
