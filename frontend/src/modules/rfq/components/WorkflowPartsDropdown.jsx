import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { AttachmentList } from "./AttachmentField";

// Older workflows stored an empty sub-part list to mean "whole main part".
const isMainSelected = (selections, main) => {
  const selection = selections.find((item) => String(item.main_part_id) === String(main._id));
  const isLegacyWholeMain = selection && selection.main_part_selected === undefined && !(selection.sub_part_ids || []).length;
  return Boolean(selection?.main_part_selected || isLegacyWholeMain);
};

const Drawings = ({ title, files }) => files?.length > 0 && (
  <div className="mt-1.5 rounded-md border border-slate-200 bg-white p-2">
    <p className="mb-1 text-[11px] font-bold uppercase text-slate-600">{title}</p>
    <AttachmentList items={files} />
  </div>
);

/** Parts (main + sub) that belong to one workflow, with their details and drawings. */
export function WorkflowPartsBody({ workflow }) {
  const mainParts = workflow?.main_parts || [];
  const selections = workflow?.selected_parts || [];
  if (!mainParts.length) return <p className="text-xs italic text-slate-500">No parts in this workflow.</p>;

  return <div className="space-y-2">
    {mainParts.map((main) => {
      const mainSelected = isMainSelected(selections, main);
      return <div key={main._id} className="rounded-md border border-slate-200 bg-slate-50 p-2.5 text-xs print:break-inside-avoid">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono font-bold text-slate-900">{main.main_part_no}</span>
          <span className="text-slate-600">{mainSelected ? `${main.volume_per_annum_nos || 0} / year` : "Sub parts only"}</span>
        </div>
        {mainSelected && <>
          <p className="mt-1 text-slate-600">{main.description || "No description"}</p>
          <Drawings title="Main part drawings" files={main.drawing_attachments} />
        </>}
        {(main.sub_parts || []).map((sub) => <div key={sub._id} className="ml-3 mt-2 grid grid-cols-3 gap-2 border-l-2 border-slate-300 pl-2.5">
          <span className="font-mono text-slate-900">{sub.sub_part_no}</span>
          <span className="text-slate-600">{sub.description || "—"}</span>
          <span className="text-right text-slate-700">Qty {sub.qty_per_main_part || 1}</span>
          <div className="col-span-3"><Drawings title="Sub-part drawings" files={sub.drawing_attachments} /></div>
        </div>)}
      </div>;
    })}
  </div>;
}

export const countWorkflowParts = (workflow) => {
  const mainParts = workflow?.main_parts || [];
  const selections = workflow?.selected_parts || [];
  return {
    main: mainParts.filter((main) => isMainSelected(selections, main)).length,
    sub: mainParts.reduce((total, main) => total + (main.sub_parts?.length || 0), 0),
  };
};

/** Collapsible parts section. Always expanded when printed so the report stays complete. */
export default function WorkflowPartsDropdown({ workflow, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const { main, sub } = countWorkflowParts(workflow);
  const Chevron = open ? ChevronDown : ChevronRight;
  return <div className="rounded-lg border border-slate-200 bg-white print:border-0">
    <button type="button" onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-bold text-slate-800 hover:bg-slate-50 print:px-0">
      <span className="flex items-center gap-1.5"><Chevron size={14} className="print:hidden" />Parts in this workflow</span>
      <span className="font-normal text-slate-500">{main} main · {sub} sub</span>
    </button>
    <div className={`border-t border-slate-100 p-2.5 ${open ? "" : "hidden print:block"}`}><WorkflowPartsBody workflow={workflow} /></div>
  </div>;
}
