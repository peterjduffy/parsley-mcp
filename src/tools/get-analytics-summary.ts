import { z } from "zod"
import { clientParam } from "../lib/params.js"
import type { ApiClient } from "../lib/api-client.js"
import type { AnalyticsSummaryResponse } from "../lib/types.js"

export const GetAnalyticsSummarySchema = z.object({
  days: z.number().min(1).max(365).default(30).describe("Lookback period in days"),
  client: clientParam,
})

export type GetAnalyticsSummaryParams = z.infer<typeof GetAnalyticsSummarySchema>

export function formatAnalyticsSummary(summary: AnalyticsSummaryResponse): string {
  const lines: string[] = [
    `# Analytics Summary (${summary.period.days} days)`,
    `Period: ${summary.period.start} to ${summary.period.end}`,
    "",
    "## Overview",
    `- Profile views: ${summary.profileViews}`,
    `- Total conversations: ${summary.totalConversations}`,
    `- Leads captured: ${summary.leadsCaptured}`,
    `- Conversion rate: ${summary.conversionRate.toFixed(1)}%`,
    `- Knowledge gap rate: ${summary.knowledgeGapRate.toFixed(1)}%`,
    "",
    "## Lead Quality Breakdown",
    `- Hot: ${summary.hotLeads}`,
    `- Warm: ${summary.warmLeads}`,
    `- Cold: ${summary.coldLeads}`,
  ]

  if (summary.topTopics.length > 0) {
    lines.push("")
    lines.push("## Top Topics")
    for (const topic of summary.topTopics) {
      lines.push(`- ${topic.topic}: ${topic.count} (${topic.percentage.toFixed(0)}%)`)
    }
  }

  return lines.join("\n")
}

export async function executeGetAnalyticsSummary(
  client: ApiClient,
  params: GetAnalyticsSummaryParams
): Promise<string> {
  const summary = await client.getAnalyticsSummary(params)
  return formatAnalyticsSummary(summary)
}
