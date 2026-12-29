"use client";

import { useId, useState } from "react";
import { computeOee, scenarios } from "@/lib/prodsens";
import s from "./ProdSensGate.module.css";

/** Interactive 4-layer OEE shift simulator based on the winning INPC 2026 ProdSens paper. */
export function ProdSensGate({ wide = false }: { wide?: boolean }) {
  const [selectedId, setSelectedId] = useState(scenarios[0].id);
  const id = useId();
  const active = scenarios.find((item) => item.id === selectedId) ?? scenarios[0];
  const m = computeOee(active);

  const rows = [
    {
      label: "ESP32 Sensor Fusion (Current + Vibration)",
      code: `Status: ${active.sensorStatus} · Operating ${m.operatingMin}/${active.plannedMin} min`,
      val: `${m.availability}%`,
      tag: "Availability",
      ok: Number(m.availability) >= 85,
    },
    {
      label: "YOLO Computer Vision Counter",
      code: `Output: ${active.actualOutput} units · Ideal cycle ${active.idealCycleMin} min/unit`,
      val: `${m.performance}%`,
      tag: "Performance",
      ok: Number(m.performance) >= 85,
    },
    {
      label: "YOLO Visual Defect Inspector",
      code: `Good: ${m.goodUnits} units · Reject snapshots: ${active.defectUnits}`,
      val: `${m.quality}%`,
      tag: "Quality",
      ok: Number(m.quality) >= 94,
    },
    {
      label: "Composite OEE Score (A × P × Q)",
      code: active.primaryLoss,
      val: `${m.oee}%`,
      tag: Number(m.oee) >= 80 ? "On Target" : "Loss Detected",
      ok: Number(m.oee) >= 80,
    },
    {
      label: "Laravel REST API + MySQL Alert",
      code: active.alert,
      val: active.sensorStatus === "DOWNTIME" ? "ALERT" : "LIVE",
      tag: "Telemetry",
      ok: active.sensorStatus !== "DOWNTIME" && Number(m.quality) >= 90,
    },
  ];

  return (
    <div className={s.gate}>
      <fieldset className={s.callers}>
        <legend>Simulate a 450-min shift on ProdSens</legend>
        <div className={s.options}>
          {scenarios.map((sc) => (
            <label key={sc.id}>
              <input
                type="radio"
                name={id}
                value={sc.id}
                checked={selectedId === sc.id}
                onChange={() => setSelectedId(sc.id)}
              />
              <span>{sc.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="sr" role="status">
        {active.label}: OEE {m.oee}% (Availability {m.availability}%, Performance {m.performance}%, Quality {m.quality}%)
      </p>
      <ul className={wide ? `${s.list} ${s.wide}` : s.list}>
        {rows.map((r) => (
          <li key={r.label} data-open={r.ok}>
            <span className={s.does}>
              {r.label}
              <code>{r.code}</code>
            </span>
            <span className={s.code}>
              <b>{r.val}</b> {r.tag}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
