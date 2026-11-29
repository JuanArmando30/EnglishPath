/**
 * Repetición espaciada basada en SM-2.
 * quality: 0 = no la recordé, 3 = difícil, 4 = bien, 5 = fácil.
 */
export interface CardState {
  ease: number;
  interval_days: number;
  repetitions: number;
  lapses: number;
}

export function schedule(card: CardState, quality: number): CardState {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let { ease, interval_days, repetitions, lapses } = card;
  if (q < 3) {
    repetitions = 0;
    interval_days = 0.0069; // ~10 minutos: vuelve a aparecer en la misma sesión
    lapses += 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) interval_days = 1;
    else if (repetitions === 2) interval_days = 3;
    else interval_days = Math.round(interval_days * ease * 10) / 10;
  }
  ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  return { ease: Math.round(ease * 100) / 100, interval_days, repetitions, lapses };
}

/** Estado de dominio de una palabra a partir de su tarjeta. */
export function wordStatus(card: { repetitions: number; interval_days: number; review_count: number; correct_count: number } | undefined) {
  if (!card || card.review_count === 0) return "to_learn" as const;
  const accuracy = card.correct_count / card.review_count;
  if (card.repetitions >= 4 && card.interval_days >= 14 && accuracy >= 0.75) return "mastered" as const;
  return "developing" as const;
}
