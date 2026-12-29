/**
 * ProdSens (1st Place INPC 2026) shift simulation scenarios & architecture pipeline.
 * Baseline values come directly from Table 4.1 of the winning INPC 2026 paper (450-min shift).
 */
export type ShiftScenario = {
  id: string;
  label: string;
  plannedMin: number;
  downtimeMin: number;
  idealCycleMin: number;
  actualOutput: number;
  defectUnits: number;
  sensorStatus: "RUNNING" | "IDLE" | "DOWNTIME";
  primaryLoss: string;
  alert: string;
};

export const scenarios: ShiftScenario[] = [
  {
    id: "paper-sim",
    label: "Paper Shift",
    plannedMin: 450,
    downtimeMin: 50,
    idealCycleMin: 1,
    actualOutput: 340,
    defectUnits: 17,
    sensorStatus: "RUNNING",
    primaryLoss: "Performance loss (60 min) exceeds downtime (50 min)",
    alert: "OEE 71.8%: inspect speed drop on line 01",
  },
  {
    id: "stoppage",
    label: "Stoppage Alert",
    plannedMin: 450,
    downtimeMin: 115,
    idealCycleMin: 1,
    actualOutput: 310,
    defectUnits: 12,
    sensorStatus: "DOWNTIME",
    primaryLoss: "Availability loss (115 min) from unplanned stoppages",
    alert: "ESP32 current/vibration drop detected: maintenance alert sent",
  },
  {
    id: "defect-spike",
    label: "Defect Spike",
    plannedMin: 450,
    downtimeMin: 25,
    idealCycleMin: 1,
    actualOutput: 412,
    defectUnits: 54,
    sensorStatus: "RUNNING",
    primaryLoss: "Quality loss (54 reject snapshots) from over-speeding",
    alert: "YOLO reject rate 13.1%: quality threshold breached",
  },
  {
    id: "target",
    label: "Target Line",
    plannedMin: 450,
    downtimeMin: 18,
    idealCycleMin: 1,
    actualOutput: 405,
    defectUnits: 8,
    sensorStatus: "RUNNING",
    primaryLoss: "Balanced flow, with all three OEE factors above target",
    alert: "All sensors nominal: world-class OEE achieved",
  },
];

export function computeOee(s: ShiftScenario) {
  const operatingMin = Math.max(1, s.plannedMin - s.downtimeMin);
  const goodUnits = Math.max(0, s.actualOutput - s.defectUnits);
  const availability = (operatingMin / s.plannedMin) * 100;
  const performance = Math.min(100, ((s.idealCycleMin * s.actualOutput) / operatingMin) * 100);
  const quality = s.actualOutput > 0 ? (goodUnits / s.actualOutput) * 100 : 0;
  const oee = (availability / 100) * (performance / 100) * (quality / 100) * 100;
  return {
    operatingMin,
    goodUnits,
    availability: availability.toFixed(1),
    performance: performance.toFixed(1),
    quality: quality.toFixed(1),
    oee: oee.toFixed(1),
  };
}

export const pipelineEndpoints = [
  { method: "POST", path: "/api/esp32/telemetry", desc: "Stream current & vibration status" },
  { method: "POST", path: "/api/vision/yolo-event", desc: "Log counted output & defect snapshot" },
  { method: "GET", path: "/api/oee/shift-live", desc: "Compute real-time Availability, Performance, Quality" },
  { method: "POST", path: "/api/hse/whatsapp-alert", desc: "Dispatch instant PPE / downtime alert" },
  { method: "GET", path: "/api/downtime/pareto", desc: "Aggregate root-cause stoppage logs" },
  { method: "GET", path: "/api/qc/defects", desc: "Retrieve timestamped visual defect gallery" },
] as const;

export const systemTables = [
  "machine_status",
  "esp32_nodes",
  "yolo_events",
  "defect_shots",
  "oee_shifts",
  "downtime_logs",
  "ppe_audits",
  "capa_tickets",
] as const;
