import React, { useEffect, useState } from "react";
import { X, CheckCircle2, XCircle } from "lucide-react";

export default function VivaModal({ vivaData, onClose }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setAnswers({});
    setSubmitted(false);
  }, [vivaData]);

  if (!vivaData) return null;

  const questions = Array.isArray(vivaData) ? vivaData : vivaData.questions || [];
  const score = questions.reduce(
    (acc, q, idx) => (answers[idx] === q.correct_index ? acc + 1 : acc),
    0
  );

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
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
          position: "relative",
          width: "min(600px, 94vw)",
          maxHeight: "86vh",
          overflowY: "auto",
          padding: "20px",
          borderRadius: "18px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "-2px",
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: "15px",
              fontWeight: 800,
              color: "var(--text-primary)",
              letterSpacing: "0.02em",
            }}
          >
            Viva
          </h2>
          <button
            type="button"
            onClick={onClose}
            title="Close"
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "9px",
              border: "1px solid var(--glass-border)",
              background: "var(--pill-bg)",
              color: "var(--text-secondary)",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <X size={14} />
          </button>
        </div>

        {questions.map((q, qIdx) => (
          <div
            key={q.id ?? qIdx}
            style={{
              padding: "14px",
              borderRadius: "14px",
              background: "var(--pill-bg)",
              border: "1px solid var(--glass-border)",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <div style={{ fontSize: "13px", fontWeight: 600, lineHeight: 1.4, color: "var(--text-primary)" }}>
              {qIdx + 1}. {q.question}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {(q.options || []).map((opt, optIdx) => {
                const selected = answers[qIdx] === optIdx;
                const isCorrect = optIdx === q.correct_index;

                let bg = "rgba(255, 255, 255, 0.03)";
                let borderColor = "var(--glass-border)";

                if (submitted) {
                  if (isCorrect) {
                    bg = "rgba(16, 185, 129, 0.2)";
                    borderColor = "rgba(16, 185, 129, 0.55)";
                  } else if (selected) {
                    bg = "rgba(239, 68, 68, 0.2)";
                    borderColor = "rgba(239, 68, 68, 0.55)";
                  }
                } else if (selected) {
                  bg = "var(--accent-soft)";
                  borderColor = "var(--accent)";
                }

                return (
                  <button
                    key={optIdx}
                    type="button"
                    disabled={submitted}
                    onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                    style={{
                      textAlign: "left",
                      padding: "9px 12px",
                      borderRadius: "10px",
                      border: `1px solid ${borderColor}`,
                      background: bg,
                      color: "var(--text-primary)",
                      fontSize: "12.5px",
                      cursor: submitted ? "default" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <span>{opt}</span>
                    {submitted && isCorrect && <CheckCircle2 size={15} color="#10b981" style={{ flexShrink: 0 }} />}
                    {submitted && selected && !isCorrect && <XCircle size={15} color="#ef4444" style={{ flexShrink: 0 }} />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div
          style={{
            display: "flex",
            justifyContent: submitted ? "space-between" : "flex-end",
            alignItems: "center",
            paddingTop: "4px",
          }}
        >
          {submitted ? (
            <>
              <div className="tabular-nums" style={{ fontSize: "15px", fontWeight: 800, color: "var(--accent)" }}>
                Score: {score} / {questions.length}
              </div>
              <button
                type="button"
                onClick={onClose}
                style={{
                  border: "1px solid var(--glass-border)",
                  cursor: "pointer",
                  padding: "9px 18px",
                  borderRadius: "11px",
                  background: "var(--pill-bg)",
                  color: "var(--text-primary)",
                  fontWeight: 700,
                  fontSize: "12.5px",
                }}
              >
                Close
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setSubmitted(true)}
              style={{
                border: "none",
                cursor: "pointer",
                padding: "9px 22px",
                borderRadius: "11px",
                background: "var(--accent)",
                color: "#0f172a",
                fontWeight: 800,
                fontSize: "12.5px",
              }}
            >
              Submit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}