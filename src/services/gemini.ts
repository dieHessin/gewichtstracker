/**
 * Sends day summary to Gemini and returns coach feedback (max 3 sentences).
 */
export interface DaySummary {
  trend7Text: string
  waterToday: number
  waterGoal: number
  meals: string
  budgetUsed: number
  budgetLimit: number
}

const SYSTEM_PROMPT = `Du bist ein strenger aber motivierender Ernährungs-Coach. Analysiere diesen Tag.
Regeln: C ist schlecht. B+B (Mittag und Abend beide B) ist schlecht. Wasser muss voll sein.
Gib maximal 3 Sätze Feedback. Lobe gute Entscheidungen (A), warne bei Fehlern. Antworte nur auf Deutsch.`

export async function getDayAnalysis(summary: DaySummary): Promise<string> {
  const key = import.meta.env.VITE_GEMINI_API_KEY
  if (!key) {
    throw new Error('VITE_GEMINI_API_KEY fehlt in der Konfiguration.')
  }

  const userPrompt = `Gewichtstrend (7 Tage): ${summary.trend7Text}
Wasser heute: ${summary.waterToday} / ${summary.waterGoal} L
Mahlzeiten: ${summary.meals}
Budget-Status: ${summary.budgetUsed} von ${summary.budgetLimit}

${SYSTEM_PROMPT}`

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: userPrompt }] }],
        generationConfig: {
          maxOutputTokens: 200,
          temperature: 0.7,
        },
      }),
    }
  )

  if (!res.ok) {
    const err = await res.text()
    throw new Error(err || `API Fehler: ${res.status}`)
  }

  const data = await res.json()
  const text =
    data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
    'Kein Feedback erhalten.'
  return text
}
