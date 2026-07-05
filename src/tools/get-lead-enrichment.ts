import { z } from "zod"
import { clientParam } from "../lib/params.js"
import type { ApiClient } from "../lib/api-client.js"
import type { EnrichmentRecord } from "../lib/types.js"

export const GetLeadEnrichmentSchema = z.object({
  days: z.number().min(1).max(365).default(30).describe("Lookback period in days"),
  has_company: z
    .boolean()
    .default(false)
    .describe("Only return conversations where a company was identified"),
  client: clientParam,
})

export type GetLeadEnrichmentParams = z.infer<typeof GetLeadEnrichmentSchema>

export function formatLeadEnrichment(records: EnrichmentRecord[]): string {
  if (records.length === 0) {
    return "No enrichment data found for the specified period."
  }

  const lines: string[] = [`Found ${records.length} conversation(s) with enrichment data:\n`]

  for (const record of records) {
    const company = record.company || "Unknown company"
    const quality = record.leadQuality.toUpperCase()

    lines.push(`- **${company}** [${quality}]`)

    const details: string[] = []
    if (record.role) details.push(`Role: ${record.role}`)
    if (record.timeline) details.push(`Timeline: ${record.timeline}`)
    if (record.budgetContext) details.push(`Budget: ${record.budgetContext}`)

    if (details.length > 0) {
      lines.push(`  ${details.join(" | ")}`)
    }

    lines.push(`  Date: ${record.date} | Intent: ${record.intentSignal}`)
    lines.push(`  Conversation ID: ${record.conversationId}`)
    lines.push("")
  }

  return lines.join("\n")
}

export async function executeGetLeadEnrichment(
  client: ApiClient,
  params: GetLeadEnrichmentParams
): Promise<string> {
  const records = await client.getLeadEnrichment(params)
  return formatLeadEnrichment(records)
}
