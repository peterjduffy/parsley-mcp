import { z } from "zod"
import { clientParam } from "../lib/params.js"
import type { ApiClient } from "../lib/api-client.js"
import type { MEDDICSummaryResponse } from "../lib/types.js"

export const GetMeddicSummarySchema = z.object({
  days: z.number().min(1).max(365).default(30).describe("Lookback period in days"),
  client: clientParam,
})

export type GetMeddicSummaryParams = z.infer<typeof GetMeddicSummarySchema>

const SIGNAL_LABELS: Record<string, string> = {
  metrics: "Metrics",
  economic_buyer: "Economic Buyer",
  decision_criteria: "Decision Criteria",
  decision_process: "Decision Process",
  identify_pain: "Identify Pain",
  champion: "Champion",
}

export function formatMeddicSummary(summary: MEDDICSummaryResponse): string {
  const lines: string[] = []

  lines.push("# MEDDIC Signal Distribution\n")
  lines.push(
    `**Period:** ${summary.period.start} to ${summary.period.end} (${summary.period.days} days)`
  )
  lines.push(`**Total conversations:** ${summary.totalConversations}`)
  lines.push(
    `**Qualified (2+ signals):** ${summary.qualifiedCount} (${summary.qualifiedPercentage}%)\n`
  )

  // Signal breakdown
  lines.push("## Per-Signal Breakdown\n")
  lines.push("| Signal | Count | % of Conversations |")
  lines.push("|--------|-------|--------------------|")

  for (const signal of summary.signals) {
    const label = SIGNAL_LABELS[signal.signal] || signal.signal
    lines.push(`| ${label} | ${signal.count} | ${signal.percentage}% |`)
  }
  lines.push("")

  // Top combinations
  if (summary.topCombinations.length > 0) {
    lines.push("## Top Signal Combinations\n")
    for (const combo of summary.topCombinations) {
      const labels = combo.combination
        .split(" + ")
        .map((s) => SIGNAL_LABELS[s] || s)
        .join(" + ")
      lines.push(`- ${labels} (${combo.count}x)`)
    }
    lines.push("")
  }

  return lines.join("\n")
}

export async function executeGetMeddicSummary(
  client: ApiClient,
  params: GetMeddicSummaryParams
): Promise<string> {
  const summary = await client.getMeddicSummary(params)
  return formatMeddicSummary(summary)
}
