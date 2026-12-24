import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Upload,
  Pencil,
  Check,
  Trash2,
  Plus,
  FileText,
  ExternalLink,
} from "lucide-react";

function normalizeManuals(raw = []) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      if (typeof item === "string") {
        const tail = item.split("/").pop()?.split("?")[0] || `Manual ${idx + 1}`;
        return {
          id: `manual-${idx}-${item.slice(-10)}`,
          name: decodeURIComponent(tail).replace(/\.pdf$/i, ""),
          url: item,
        };
      }
      if (item && typeof item === "object") {
        const url = item.url || "";
        const tail = url.split("/").pop()?.split("?")[0] || `Manual ${idx + 1}`;
        return {
          id: item.id || `manual-${idx}`,
          name: (item.name || item.title || decodeURIComponent(tail).replace(/\.pdf$/i, "")).trim(),
          url,
        };
      }
      return null;
    })
    .filter(Boolean);
}

function normalizeReportQuestions(raw = []) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      if (typeof item === "string") {
        return { id: `report-${idx}`, text: item };
      }
      if (item && typeof item === "object") {
        const text = item.question || item.prompt || item.text || item.label || "";
        return { id: item.id ?? `report-${idx}`, text };
      }
      return null;
    })
    .filter((q) => q && q.text.trim());
}

export default function FacultyModal({
  experiments = [],
  activeExperimentTitle = "",
  onUpdateExperimentManuals,
  onUpdateExperimentReport,
  onRefreshInventory,
  onClose,
}) {
  const initialExpId = useMemo(() => {
    const found = experiments.find((ex) => ex.title === activeExperimentTitle);
    return found?.id || experiments[0]?.id || "";
  }, [experiments, activeExperimentTitle]);

  const [selectedExpId, setSelectedExpId] = useState(initialExpId);
  const [section, setSection] = useState("manuals"); // "manuals" | "report"

  // Manual photos / PDFs
  const [manualsByExp, setManualsByExp] = useState({});
  const [uploadName, setUploadName] = useState("");
  const [editingManualId, setEditingManualId] = useState(null);
  const [draftManualName, setDraftManualName] = useState("");

  // Lab report questions (source of truth for LabReportView)
  const [reportByExp, setReportByExp] = useState({});
  const [newReportText, setNewReportText] = useState("");
  const [editingReportId, setEditingReportId] = useState(null);
  const [draftReportText, setDraftReportText] = useState("");

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    setManualsByExp((prev) => {
      const next = { ...prev };
      experiments.forEach((ex) => {
        const raw = ex.manual_photos ?? [];
        if (raw.length > 0 || !next[ex.id]) {
          next[ex.id] = normalizeManuals(raw);
        }
      });
      return next;
    });

    setReportByExp((prev) => {
      const next = { ...prev };
      experiments.forEach((ex) => {
        const raw =
          ex.report_questions ?? ex.lab_report_questions ?? ex.questions ?? [];
        if (raw.length > 0 || !next[ex.id]) {
          next[ex.id] = normalizeReportQuestions(raw);
        }
      });
      return next;
    });
  }, [experiments]);

  useEffect(() => {
    if (initialExpId && !selectedExpId) {
      setSelectedExpId(initialExpId);
    }
  }, [initialExpId, selectedExpId]);

  const selectedExp = experiments.find((ex) => ex.id === selectedExpId) || null;
  const currentManuals = manualsByExp[selectedExpId] || [];
  const currentReport = reportByExp[selectedExpId] || [];

  const notify = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(""), 1800);
  };

  const savePayload = async (endpoint, body) => {
    setSaving(true);
    try {
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Save failed");
      notify("Saved");
      await onRefreshInventory?.();
    } catch {
      notify("Updated locally");
    } finally {
      setSaving(false);
    }
  };

  // --- Manuals ---
  const syncManuals = async (expId, nextManuals) => {
    setManualsByExp((prev) => ({ ...prev, [expId]: nextManuals }));
    onUpdateExperimentManuals?.(expId, nextManuals);
    await savePayload(`/api/experiments/${expId}/manual-photos`, {
      manual_photos: nextManuals,
    });
  };

  const handleManualUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !selectedExpId) return;

    const entries = await Promise.all(
      files.map(
        (file, idx) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            const fallback = file.name.replace(/\.[^/.]+$/, "");
            const label =
              files.length === 1 && uploadName.trim() ? uploadName.trim() : fallback;
            reader.onload = () =>
              resolve({
                id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
                name: label,
                url: String(reader.result || ""),
              });
            reader.readAsDataURL(file);
          })
      )
    );

    setUploadName("");
    e.target.value = "";
    await syncManuals(selectedExpId, [...currentManuals, ...entries]);
  };

  const commitManualRename = async (id) => {
    const trimmed = draftManualName.trim();
    setEditingManualId(null);
    setDraftManualName("");
    if (!trimmed || !selectedExpId) return;
    const next = currentManuals.map((m) => (m.id === id ? { ...m, name: trimmed } : m));
    await syncManuals(selectedExpId, next);
  };

  const removeManual = async (id) => {
    if (!selectedExpId) return;
    await syncManuals(
      selectedExpId,
      currentManuals.filter((m) => m.id !== id)
    );
  };

  // --- Lab Report Questions ---
  const syncReport = async (expId, nextReport) => {
    setReportByExp((prev) => ({ ...prev, [expId]: nextReport }));
    onUpdateExperimentReport?.(expId, nextReport);
    await savePayload(`/api/experiments/${expId}/report-questions`, {
      report_questions: nextReport.map((q) => ({ id: q.id, question: q.text })),
    });
  };

  const addReportQuestion = async (e) => {
    e.preventDefault();
    const text = newReportText.trim();
    if (!text || !selectedExpId) return;
    setNewReportText("");
    await syncReport(selectedExpId, [
      ...currentReport,
      { id: `report-${Date.now()}`, text },
    ]);
  };

  const commitReportEdit = async (id) => {
    const trimmed = draftReportText.trim();
    setEditingReportId(null);
    setDraftReportText("");
    if (!trimmed || !selectedExpId) return;
    const next = currentReport.map((q) => (q.id === id ? { ...q, text: trimmed } : q));
    await syncReport(selectedExpId, next);
  };

  const removeReportQuestion = async (id) => {
    if (!selectedExpId) return;
    await syncReport(
      selectedExpId,
      currentReport.filter((q) => q.id !== id)
    );
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 65,
        background: "rgba(9, 13, 22, 0.68)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        display: "grid",
        placeItems: "center",
        padding: "16px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="apple-glass"
        style={{
          width: "min(660px, 95vw)",
          maxHeight: "86vh",
          overflowY: "auto",
          padding: "20px",
          borderRadius: "18px",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "15px", fontWeight: 800, color: "var(--text-primary)" }}>
              Faculty Clearance
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              {selectedExp?.code ? `${selectedExp.code} • ` : ""}
              {saving ? "Saving..." : statusMsg || selectedExp?.title || ""}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close"
            style={{
              width: "30px",
              height: "30px",
              borderRadius: "10px",
              border: "1px solid var(--glass-border)",
              background: "var(--pill-bg)",
              color: "var(--text-secondary)",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* 2 Tabs Only */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: "6px",
            background: "var(--pill-bg)",
            padding: "4px",
            borderRadius: "12px",
            border: "1px solid var(--glass-border)",
          }}
        >
          {[
            { id: "manuals", label: `Manual Photos (${currentManuals.length})` },
            { id: "report", label: `Lab Report Qs (${currentReport.length})` },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              style={{
                border: "none",
                cursor: "pointer",
                padding: "8px 10px",
                borderRadius: "9px",
                fontSize: "11.5px",
                fontWeight: 700,
                background: section === s.id ? "var(--accent)" : "transparent",
                color: section === s.id ? "#0f172a" : "var(--text-secondary)",
                whiteSpace: "nowrap",
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Experiment Picker */}
        <select
          value={selectedExpId}
          onChange={(e) => {
            setSelectedExpId(e.target.value);
            setEditingManualId(null);
            setDraftManualName("");
            setEditingReportId(null);
            setDraftReportText("");
          }}
          style={{
            height: "38px",
            padding: "0 11px",
            borderRadius: "11px",
            border: "1px solid var(--glass-border)",
            background: "var(--pill-bg)",
            color: "var(--text-primary)",
            fontSize: "12px",
            fontWeight: 600,
            outline: "none",
          }}
        >
          {experiments.map((ex) => (
            <option key={ex.id} value={ex.id} style={{ background: "#0f172a" }}>
              {ex.code ? `${ex.code} — ` : ""}
              {ex.title}
            </option>
          ))}
        </select>

        {/* 1. MANUAL PHOTOS / PDFs */}
        {section === "manuals" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div
              style={{
                display: "flex",
                gap: "8px",
                padding: "10px",
                borderRadius: "12px",
                background: "var(--pill-bg)",
                border: "1px solid var(--glass-border)",
              }}
            >
              <input
                type="text"
                value={uploadName}
                onChange={(e) => setUploadName(e.target.value)}
                placeholder="Label for manual (shown in Manual for Reference)"
                style={{
                  flex: 1,
                  height: "34px",
                  padding: "0 10px",
                  borderRadius: "9px",
                  border: "1px solid var(--glass-border)",
                  background: "rgba(15, 23, 42, 0.55)",
                  color: "var(--text-primary)",
                  fontSize: "12px",
                  outline: "none",
                }}
              />
              <label
                style={{
                  height: "34px",
                  padding: "0 12px",
                  borderRadius: "9px",
                  background: "var(--accent)",
                  color: "#0f172a",
                  fontSize: "11.5px",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <Upload size={13} />
                <span>Upload</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf,image/*"
                  multiple
                  onChange={handleManualUpload}
                  style={{ display: "none" }}
                />
              </label>
            </div>

            {currentManuals.length === 0 ? (
              <EmptyState text="No manuals uploaded for this experiment." />
            ) : (
              currentManuals.map((m, idx) => {
                const isEditing = editingManualId === m.id;
                return (
                  <div
                    key={m.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      padding: "9px 11px",
                      borderRadius: "12px",
                      background: "var(--pill-bg)",
                      border: "1px solid var(--glass-border)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "9px", flex: 1, minWidth: 0 }}>
                      <FileText size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
                      {isEditing ? (
                        <input
                          type="text"
                          value={draftManualName}
                          autoFocus
                          onChange={(e) => setDraftManualName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitManualRename(m.id);
                            if (e.key === "Escape") setEditingManualId(null);
                          }}
                          style={{
                            flex: 1,
                            height: "30px",
                            padding: "0 8px",
                            borderRadius: "8px",
                            border: "1px solid var(--accent)",
                            background: "rgba(15, 23, 42, 0.7)",
                            color: "var(--text-primary)",
                            fontSize: "12px",
                            outline: "none",
                          }}
                        />
                      ) : (
                        <span
                          style={{
                            fontSize: "12.5px",
                            fontWeight: 700,
                            color: "var(--text-primary)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {idx + 1}. {m.name}
                        </span>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: "5px", flexShrink: 0 }}>
                      {isEditing ? (
                        <IconButton
                          title="Save name"
                          onClick={() => commitManualRename(m.id)}
                          style={{ background: "#22c55e", color: "#0f172a", border: "none" }}
                        >
                          <Check size={14} />
                        </IconButton>
                      ) : (
                        <IconButton
                          title="Rename manual"
                          onClick={() => {
                            setEditingManualId(m.id);
                            setDraftManualName(m.name);
                          }}
                        >
                          <Pencil size={13} />
                        </IconButton>
                      )}
                      {m.url && !m.url.startsWith("data:") && (
                        <a
                          href={m.url}
                          target="_blank"
                          rel="noreferrer"
                          title="Open"
                          style={{
                            width: "28px",
                            height: "28px",
                            borderRadius: "8px",
                            border: "1px solid var(--glass-border)",
                            background: "rgba(255,255,255,0.03)",
                            color: "var(--accent)",
                            display: "grid",
                            placeItems: "center",
                            textDecoration: "none",
                          }}
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}
                      <IconButton
                        title="Remove manual"
                        onClick={() => removeManual(m.id)}
                        style={{
                          border: "1px solid rgba(239, 68, 68, 0.35)",
                          background: "rgba(239, 68, 68, 0.12)",
                          color: "#f87171",
                        }}
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* 2. LAB REPORT QUESTIONS */}
        {section === "report" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <form
              onSubmit={addReportQuestion}
              style={{
                display: "flex",
                gap: "8px",
                padding: "10px",
                borderRadius: "12px",
                background: "var(--pill-bg)",
                border: "1px solid var(--glass-border)",
              }}
            >
              <input
                type="text"
                value={newReportText}
                onChange={(e) => setNewReportText(e.target.value)}
                placeholder="Add a lab report question..."
                style={{
                  flex: 1,
                  height: "34px",
                  padding: "0 10px",
                  borderRadius: "9px",
                  border: "1px solid var(--glass-border)",
                  background: "rgba(15, 23, 42, 0.55)",
                  color: "var(--text-primary)",
                  fontSize: "12px",
                  outline: "none",
                }}
              />
              <button
                type="submit"
                style={{
                  height: "34px",
                  padding: "0 12px",
                  borderRadius: "9px",
                  border: "none",
                  background: "var(--accent)",
                  color: "#0f172a",
                  fontSize: "11.5px",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <Plus size={13} />
                <span>Add</span>
              </button>
            </form>

            {currentReport.length === 0 ? (
              <EmptyState text="No lab report questions saved for this experiment." />
            ) : (
              currentReport.map((item, idx) => {
                const isEditing = editingReportId === item.id;
                return (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      padding: "9px 11px",
                      borderRadius: "12px",
                      background: "var(--pill-bg)",
                      border: "1px solid var(--glass-border)",
                    }}
                  >
                    {isEditing ? (
                      <input
                        type="text"
                        value={draftReportText}
                        autoFocus
                        onChange={(e) => setDraftReportText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitReportEdit(item.id);
                          if (e.key === "Escape") setEditingReportId(null);
                        }}
                        style={{
                          flex: 1,
                          height: "30px",
                          padding: "0 8px",
                          borderRadius: "8px",
                          border: "1px solid var(--accent)",
                          background: "rgba(15, 23, 42, 0.7)",
                          color: "var(--text-primary)",
                          fontSize: "12px",
                          outline: "none",
                        }}
                      />
                    ) : (
                      <span style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--text-primary)" }}>
                        {idx + 1}. {item.text}
                      </span>
                    )}

                    <div style={{ display: "flex", gap: "5px", flexShrink: 0 }}>
                      {isEditing ? (
                        <IconButton
                          title="Save question"
                          onClick={() => commitReportEdit(item.id)}
                          style={{ background: "#22c55e", color: "#0f172a", border: "none" }}
                        >
                          <Check size={14} />
                        </IconButton>
                      ) : (
                        <IconButton
                          title="Edit question"
                          onClick={() => {
                            setEditingReportId(item.id);
                            setDraftReportText(item.text);
                          }}
                        >
                          <Pencil size={13} />
                        </IconButton>
                      )}
                      <IconButton
                        title="Remove question"
                        onClick={() => removeReportQuestion(item.id)}
                        style={{
                          border: "1px solid rgba(239, 68, 68, 0.35)",
                          background: "rgba(239, 68, 68, 0.12)",
                          color: "#f87171",
                        }}
                      >
                        <Trash2 size={13} />
                      </IconButton>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function IconButton({ children, style, ...props }) {
  return (
    <button
      type="button"
      {...props}
      style={{
        width: "28px",
        height: "28px",
        borderRadius: "8px",
        border: "1px solid var(--glass-border)",
        background: "rgba(255,255,255,0.03)",
        color: "var(--text-primary)",
        display: "grid",
        placeItems: "center",
        cursor: "pointer",
        flexShrink: 0,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function EmptyState({ text }) {
  return (
    <div
      style={{
        padding: "18px",
        borderRadius: "12px",
        background: "var(--pill-bg)",
        border: "1px solid var(--glass-border)",
        textAlign: "center",
        fontSize: "12px",
        color: "var(--text-muted)",
      }}
    >
      {text}
    </div>
  );
}