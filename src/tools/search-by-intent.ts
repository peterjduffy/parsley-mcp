import { z } from "zod"
import { clientParam } from "../lib/params.js"
import type { ApiClient } from "../lib/api-client.js"
import type { SearchResult } from "../lib/types.js"

export const SearchByIntentSchema = z.object({
  meddic_signals: z
    .array(
      z.enum([
        "metrics",
        "economic_buyer",
        "decision_criteria",
        "decision_process",
        "identify_pain",
        "champion",
      ])
    )
    .optional()
    .describe("MEDDIC signal types to require, e.g. ['economic_buyer', 'identify_pain']"),
  min_intent_score: z.number().min(1).max(5).optional().describe("Minimum intent score (1-5)"),
  topic: z.string().optional().describe("Filter by topic keyword"),
  days: z.number().min(1).max(365).default(30).describe("Lookback period in days"),
  client: clientParam,
})

export type SearchByIntentParams = z.infer<typeof SearchByIntentSchema>

export function formatSearchResults(results: SearchResult[]): string {
  if (results.length === 0) {
    return "No conversations match the specified intent criteria."
  }

  const lines: string[] = [`Found ${results.length} matching conversation(s):\n`]

  for (const result of results) {
    const visitor = result.visitorName || "Anonymous"
    const company = result.visitorCompany ? ` (${result.visitorCompany})` : ""
    const quality = result.leadQuality.toUpperCase()

    lines.push(`- **${visitor}${company}** [${quality}]`)
    lines.push(
      `  Date: ${result.date} | Intent: ${result.intentSignal} (score ${result.intentScore}/5)`
    )
    lines.push(
      `  Messages: ${result.messageCount} | Topics: ${result.topics.join(", ") || "general"}`
    )

    if (result.matchedCriteria.length > 0) {
      lines.push(`  Matched: ${result.matchedCriteria.join("; ")}`)
    }

    if (result.meddicSignals.length > 0) {
      const signalTypes = [...new Set(result.meddicSignals.map((s) => s.type))]
      lines.push(`  MEDDIC: ${signalTypes.join(", ")}`)

      for (const signal of result.meddicSignals) {
        const label = signal.type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
        lines.push(`    - ${label}: "${signal.quote}"`)
      }
    }

    lines.push(`  ID: ${result.id}`)
    lines.push("")
  }

  return lines.join("\n")
}

export async function executeSearchByIntent(
  client: ApiClient,
  params: SearchByIntentParams
): Promise<string> {
  const results = await client.searchByIntent(params)
  return formatSearchResults(results)
}
