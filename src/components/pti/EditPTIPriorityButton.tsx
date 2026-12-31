"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Pencil, X } from "lucide-react";
import { inputClass } from "@/components/shared/FormSection";
import { toDepotInput, depotInputToISO } from "@/lib/utils";

type PTIRequestRecord = {
  id: string;
  priority: string;
  status: string;
  inspectionType: string;
  requiredDate: string | null; // ISO
  remarks: string | null;
  requestedBy: string | null;
  approvedBy: string | null;
  requestedAt: string; // ISO
};

// Full editor for a PTI request — every operator-facing field, including the
// request date/time. Kept backward-compatible so a bare priority can be passed.
export function EditPTIButton({ request }: { request: PTIRequestRecord }) {
  const t = useTranslations("pti");
  const tc = useTranslations("common");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    priority: request.priority,
    status: request.status,
    inspectionType: request.inspectionType,
    requiredDate: request.requiredDate ? request.requiredDate.slice(0, 10) : "",
    remarks: request.remarks ?? "",
    requestedBy: request.requestedBy ?? "",
    approvedBy: request.approvedBy ?? "",
    occurredAt: toDepotInput(request.requestedAt),
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const { occurredAt, ...rest } = form;
      const res = await fetch(`/api/pti-requests/${request.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...rest, occurredAt: occurredAt ? depotInputToISO(occurredAt) : undefined }),
      });
      if (res.ok) {
        setOpen(false);
        router.refresh();
      } else {
        setError((await res.json().catch(() => null))?.error ?? tc("saveFailed"));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-1 text-fg-muted hover:text-fg" title={tc("edit")}>
        <Pencil size={14} />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-surface rounded-xl w-full max-w-md border border-border-color my-8">
            <div className="flex items-center justify-between px-4 h-14 border-b border-border-color">
              <span className="text-sm font-semibold text-fg">{t("newRequest")}</span>
              <button onClick={() => setOpen(false)} className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-surface-alt text-fg-muted">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-fg-muted mb-1.5">{t("priority")}</label>
                  <select className={inputClass} value={form.priority} onChange={(e) => set("priority", e.target.value)}>
                    <option value="NORMAL">{t("normal")}</option>
                    <option value="URGENT">{t("urgent")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-fg-muted mb-1.5">{tc("status")}</label>
                  <select className={inputClass} value={form.status} onChange={(e) => set("status", e.target.value)}>
                    <option value="PENDING">{t("statusPending")}</option>
                    <option value="IN_PROGRESS">{t("statusInProgress")}</option>
                    <option value="PASSED">{t("statusPassed")}</option>
                    <option value="FAILED">{t("statusFailed")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-fg-muted mb-1.5">{t("inspectionType")}</label>
                  <select className={inputClass} value={form.inspectionType} onChange={(e) => set("inspectionType", e.target.value)}>
                    <option value="STANDARD">{t("standardPti")}</option>
                    <option value="SPECIAL">{t("specialPti")}</option>
                    <option value="SMART">{t("smartPti")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-fg-muted mb-1.5">{t("requiredDate")}</label>
                  <input type="date" className={inputClass} value={form.requiredDate} onChange={(e) => set("requiredDate", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-fg-muted mb-1.5">{t("requestedBy")}</label>
                  <input className={inputClass} value={form.requestedBy} onChange={(e) => set("requestedBy", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-fg-muted mb-1.5">{t("approvedBy")}</label>
                  <input className={inputClass} value={form.approvedBy} onChange={(e) => set("approvedBy", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-fg-muted mb-1.5">{tc("dateTime")}</label>
                  <input type="datetime-local" className={inputClass} value={form.occurredAt} onChange={(e) => set("occurredAt", e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-fg-muted mb-1.5">{t("remarks")}</label>
                <textarea className={inputClass} rows={2} value={form.remarks} onChange={(e) => set("remarks", e.target.value)} />
              </div>
              {error && <p className="text-sm text-red-500">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="text-sm font-medium text-fg-muted hover:text-fg px-4 py-2 rounded-lg">
                  {tc("cancel")}
                </button>
                <button type="submit" disabled={submitting} className="brand-gradient text-white text-sm font-medium px-4 py-2 rounded-lg disabled:opacity-60">
                  {submitting ? tc("loading") : tc("save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
