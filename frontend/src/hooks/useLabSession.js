import { useState, useCallback } from "react";

const API = "http://127.0.0.1:8000/api";

export function useLabSession() {
  const [user, setUser] = useState(null);
  const [inventory, setInventory] = useState({
    chemicals: [],
    apparatus: [],
    experiments: [],
    division_map: {},
  });
  const [session, setSession] = useState(null);
  const [mode, setMode] = useState("syllabus");
  const [selectedExpId, setSelectedExpId] = useState("exp_01_edta_hardness");
  const [telemetry, setTelemetry] = useState([]);
  const [curvePoints, setCurvePoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [startTime, setStartTime] = useState(Date.now());

  const logEvent = useCallback(
    (action, extra = {}) => {
      const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(1));
      setTelemetry((prev) => [
        ...prev,
        {
          timestamp_sec: elapsed,
          action,
          chemical_id: extra.chemical_id || null,
          volume_ml: extra.volume_ml || null,
          vessel_id: extra.vessel_id || "flask",
          is_error: Boolean(extra.is_error),
          note: extra.note || null,
        },
      ]);
    },
    [startTime]
  );

  const startSession = useCallback(async (targetMode, expId) => {
    const res = await fetch(`${API}/session/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: targetMode, experiment_id: expId }),
    }).then((r) => r.json());

    setSession(res);
    setTelemetry([]);
    setStartTime(Date.now());
    setCurvePoints([
      {
        vol: 0,
        ph: res.flask.ph,
        cond: res.flask.conductance_ms,
        emf: res.flask.emf_mv,
      },
    ]);
    return res;
  }, []);

  const refreshInventory = useCallback(async () => {
    const inv = await fetch(`${API}/inventory`).then((r) => r.json());
    setInventory(inv);
    return inv;
  }, []);

  const loginWithPrn = useCallback(
    async ({ prn, studentName, facultyPasscode }) => {
      setLoading(true);
      setError("");
      try {
        const authRes = await fetch(`${API}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prn,
            student_name: studentName,
            faculty_passcode: facultyPasscode || null,
          }),
        });
        if (!authRes.ok) throw new Error("Authentication failed");
        const profile = await authRes.json();
        setUser(profile);

        const inv = await refreshInventory();
        const firstExpId =
          profile.allowed_experiment_ids && profile.allowed_experiment_ids.length > 0
            ? profile.allowed_experiment_ids[0]
            : inv.experiments[0]?.id || "exp_01_edta_hardness";

        setSelectedExpId(firstExpId);
        setMode("syllabus");
        await startSession("syllabus", firstExpId);
      } catch (e) {
        setError(e.message || "Failed to fetch");
      } finally {
        setLoading(false);
      }
    },
    [refreshInventory, startSession]
  );

  const switchMode = useCallback(
    async (newMode) => {
      setMode(newMode);
      await startSession(newMode, selectedExpId);
    },
    [selectedExpId, startSession]
  );

  const selectExperiment = useCallback(
    async (expId) => {
      setSelectedExpId(expId);
      await startSession(mode, expId);
    },
    [mode, startSession]
  );

  const loadBurette = useCallback(
    async (chemicalId) => {
      if (!session) return;
      const res = await fetch(`${API}/session/burette/load`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: session.session_id, chemical_id: chemicalId }),
      }).then((r) => r.json());

      setSession((prev) => ({
        ...prev,
        burette_chemical_id: res.burette_chemical_id,
        burette_remaining_ml: res.burette_remaining_ml,
      }));
      logEvent("FILL_BURETTE", { chemical_id: chemicalId, volume_ml: 50.0, vessel_id: "burette" });
    },
    [session, logEvent]
  );

  const dispense = useCallback(
    async ({ chemicalId, volumeMl, customConcentration = null, fromBurette = false, actionLabel = "DISPENSE" }) => {
      if (!session) return null;
      const res = await fetch(`${API}/session/dispense`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: session.session_id,
          chemical_id: chemicalId || "",
          volume_ml: volumeMl,
          custom_concentration: customConcentration,
          from_burette: fromBurette,
        }),
      }).then((r) => r.json());

      setSession((prev) => ({
        ...prev,
        burette_chemical_id: res.burette_chemical_id,
        burette_remaining_ml: res.burette_remaining_ml,
        flask: res.flask,
      }));

      const usedMl = res.burette_chemical_id
        ? Number((50.0 - res.burette_remaining_ml).toFixed(2))
        : 0;
      setCurvePoints((prev) => [
        ...prev,
        {
          vol: usedMl,
          ph: res.flask.ph,
          cond: res.flask.conductance_ms,
          emf: res.flask.emf_mv,
        },
      ]);

      const warnings = res.flask?.warnings || [];
      const hasError = warnings.length > 0;
      logEvent(actionLabel, {
        chemical_id: chemicalId,
        volume_ml: volumeMl,
        vessel_id: "flask",
        is_error: hasError,
        note: hasError ? warnings[warnings.length - 1] : null,
      });

      return res;
    },
    [session, logEvent]
  );

  const toggleBurner = useCallback(
    async (burnerOn, deltaC = 15.0) => {
      if (!session) return;
      const res = await fetch(`${API}/session/heat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: session.session_id,
          burner_on: burnerOn,
          delta_c: deltaC,
        }),
      }).then((r) => r.json());

      setSession((prev) => ({ ...prev, flask: res.flask }));
      if (burnerOn) logEvent("HEAT_BUNSEN", { note: `Heated to ${res.flask.temperature_c}°C` });
    },
    [session, logEvent]
  );

  const resetBench = useCallback(async () => {
    if (!session) return;
    const res = await fetch(`${API}/session/reset?session_id=${session.session_id}`, {
      method: "POST",
    }).then((r) => r.json());

    setSession((prev) => ({
      ...prev,
      part: 1,
      burette_chemical_id: res.burette_chemical_id,
      burette_remaining_ml: res.burette_remaining_ml,
      flask: res.flask,
    }));
    setTelemetry([]);
    setCurvePoints([{ vol: 0, ph: res.flask.ph, cond: res.flask.conductance_ms, emf: res.flask.emf_mv }]);
    setStartTime(Date.now());
  }, [session]);

  const switchPart = useCallback(
    async (partNum) => {
      if (!session) return;
      const res = await fetch(`${API}/session/set_part?session_id=${session.session_id}&part=${partNum}`, {
        method: "POST",
      }).then((r) => r.json());

      setSession((prev) => ({
        ...prev,
        part: res.part,
        burette_chemical_id: res.burette_chemical_id,
        burette_remaining_ml: res.burette_remaining_ml,
        flask: res.flask,
      }));
      setCurvePoints([{ vol: 0, ph: res.flask.ph, cond: res.flask.conductance_ms, emf: res.flask.emf_mv }]);
      logEvent(`SWITCH_PART_${partNum}`, { note: `Switched to Part ${partNum}` });
    },
    [session, logEvent]
  );

  const generateViva = useCallback(
    async (recordedBuretteMl, part1BuretteMl = null) => {
      if (!session) return null;
      return fetch(`${API}/session/viva`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: session.session_id,
          recorded_burette_ml: recordedBuretteMl,
          part1_burette_ml: part1BuretteMl,
          telemetry,
        }),
      }).then((r) => r.json());
    },
    [session, telemetry]
  );

  return {
    user,
    setUser,
    inventory,
    session,
    mode,
    selectedExpId,
    telemetry,
    curvePoints,
    loading,
    error,
    loginWithPrn,
    refreshInventory,
    switchMode,
    selectExperiment,
    loadBurette,
    dispense,
    toggleBurner,
    resetBench,
    switchPart,
    generateViva,
  };
}