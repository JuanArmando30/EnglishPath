import { db } from "../db/database.js";

export type MasteryStatus = "to_learn" | "developing" | "mastered";

/**
 * Reglas del sistema de dominio (configurables).
 * Un tema NO se marca como dominado por completar una lección: exige
 *  - un mínimo de evidencias evaluadas,
 *  - al menos una evidencia de tipo "evaluación" (quiz de unidad, examen) con buen resultado,
 *  - desempeño consistente en las evidencias recientes,
 *  - evidencias en al menos dos días distintos (retención, no solo memoria de corto plazo).
 */
export const MASTERY_RULES = {
  minEvidence: 3,
  recentWindow: 3,
  recentAverage: 80,
  recentMinimum: 60,
  assessmentMinScore: 80,
  minDistinctDays: 2,
};

export interface Evidence {
  score: number; // 0..100
  source: "practice" | "assessment";
  created_at: string; // ISO-8601
}

export function computeStatus(evidence: Evidence[], rules = MASTERY_RULES): { status: MasteryStatus; recentAvg: number; reasons: string[] } {
  if (evidence.length === 0) return { status: "to_learn", recentAvg: 0, reasons: ["Aún no hay evidencias"] };
  const sorted = [...evidence].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const recent = sorted.slice(-rules.recentWindow);
  const recentAvg = recent.reduce((s, e) => s + e.score, 0) / recent.length;
  const days = new Set(sorted.map((e) => e.created_at.slice(0, 10)));
  const reasons: string[] = [];
  if (sorted.length < rules.minEvidence) reasons.push(`Necesitas al menos ${rules.minEvidence} actividades evaluadas (llevas ${sorted.length}).`);
  if (!sorted.some((e) => e.source === "assessment" && e.score >= rules.assessmentMinScore))
    reasons.push(`Aprueba una evaluación de unidad con ${rules.assessmentMinScore}% o más.`);
  if (recentAvg < rules.recentAverage) reasons.push(`El promedio reciente debe ser ≥ ${rules.recentAverage}% (actual ${Math.round(recentAvg)}%).`);
  if (recent.some((e) => e.score < rules.recentMinimum)) reasons.push(`Ningún resultado reciente debe estar por debajo de ${rules.recentMinimum}%.`);
  if (days.size < rules.minDistinctDays) reasons.push(`Demuestra el dominio en al menos ${rules.minDistinctDays} días distintos.`);
  return { status: reasons.length === 0 ? "mastered" : "developing", recentAvg, reasons };
}

export async function addEvidence(userId: number, itemType: "grammar" | "competency", itemId: string, score: number, source: "practice" | "assessment", attemptId: number | null) {
  await db.run("INSERT INTO mastery_evidence (user_id, item_type, item_id, score, source, attempt_id) VALUES (?,?,?,?,?,?)", userId, itemType, itemId, score, source, attemptId);
  await refreshMastery(userId, itemType, itemId);
}

export async function getEvidence(userId: number, itemType: string, itemId: string): Promise<Evidence[]> {
  return db.all<Evidence>("SELECT score, source, created_at FROM mastery_evidence WHERE user_id=? AND item_type=? AND item_id=? ORDER BY created_at, id", userId, itemType, itemId);
}

export async function refreshMastery(userId: number, itemType: string, itemId: string) {
  const ev = await getEvidence(userId, itemType, itemId);
  const { status, recentAvg } = computeStatus(ev);
  await db.run(
    `INSERT INTO mastery (user_id, item_type, item_id, status, evidence_count, recent_avg, updated_at)
     VALUES (?,?,?,?,?,?,now())
     ON CONFLICT (user_id, item_type, item_id) DO UPDATE SET status=excluded.status, evidence_count=excluded.evidence_count,
       recent_avg=excluded.recent_avg, updated_at=excluded.updated_at`,
    userId, itemType, itemId, status, ev.length, recentAvg,
  );
}

export async function masteryMap(userId: number, itemType: string): Promise<Map<string, { status: MasteryStatus; evidence_count: number; recent_avg: number }>> {
  const rows = await db.all<{ item_id: string; status: MasteryStatus; evidence_count: number; recent_avg: number }>(
    "SELECT item_id, status, evidence_count, recent_avg FROM mastery WHERE user_id=? AND item_type=?", userId, itemType,
  );
  return new Map(rows.map((r) => [r.item_id, r]));
}
