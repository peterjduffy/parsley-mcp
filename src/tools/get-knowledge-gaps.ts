import { z } from "zod"
import { clientParam } from "../lib/params.js"
import type { ApiClient } from "../lib/api-client.js"
import type { KnowledgeGap } from "../lib/types.js"

export const GetKnowledgeGapsSchema = z.object({
  days: z.number().min(1).max(365).default(30).describe("Lookback period in days"),
  topic: z.string().optional().describe("Filter by topic keyword"),
  limit: z.number().min(1).max(50).default(20).describe("Maximum results to return"),
  client: clientParam,
})

export type GetKnowledgeGapsParams = z.infer<typeof GetKnowledgeGapsSchema>

export function formatKnowledgeGaps(gaps: KnowledgeGap[]): string {
  if (gaps.length === 0) {
    return "No knowledge gaps found for the specified period. Your chatbot is answering everything!"
  }

  const lines: string[] = [`Found ${gaps.length} unanswered question(s):\n`]

  // Group by topic
  const byTopic = new Map<string, KnowledgeGap[]>()
  for (const gap of gaps) {
    const topicKey = gap.topics.length > 0 ? gap.topics[0] : "Uncategorised"
    const existing = byTopic.get(topicKey) || []
    existing.push(gap)
    byTopic.set(topicKey, existing)
  }

  for (const [topic, topicGaps] of byTopic) {
    lines.push(`## ${topic}\n`)
    for (const gap of topicGaps) {
      const freq = gap.frequency > 1 ? ` (asked ${gap.frequency}x)` : ""
      lines.push(`- "${gap.question}"${freq}`)
      lines.push(`  Last asked: ${gap.lastAsked}`)
    }
    lines.push("")
  }

  return lines.join("\n")
}

export async function executeGetKnowledgeGaps(
  client: ApiClient,
  params: GetKnowledgeGapsParams
): Promise<string> {
  const gaps = await client.getKnowledgeGaps(params)
  return formatKnowledgeGaps(gaps)
}
