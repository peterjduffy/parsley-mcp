import { z } from "zod"
import { clientParam } from "../lib/params.js"
import type { ApiClient } from "../lib/api-client.js"
import type { ConversationSummary } from "../lib/types.js"

export const GetConversationsSchema = z.object({
  days: z.number().min(1).max(365).default(30).describe("Lookback period in days"),
  lead_quality: z
    .enum(["hot", "warm", "cold"])
    .optional()
    .describe("Filter by lead quality: hot, warm, or cold"),
  intent_signal: z
    .enum(["high_intent", "evaluation", "research", "support"])
    .optional()
    .describe("Filter by intent signal"),
  limit: z.number().min(1).max(50).default(20).describe("Maximum results to return"),
  client: clientParam,
})

export type GetConversationsParams = z.infer<typeof GetConversationsSchema>

export function formatConversations(conversations: ConversationSummary[]): string {
  if (conversations.length === 0) {
    return "No conversations found for the specified filters."
  }

  const lines: string[] = [`Found ${conversations.length} conversation(s):\n`]

  for (const conv of conversations) {
    const visitor = conv.visitorName || "Anonymous"
    const company = conv.visitorCompany ? ` (${conv.visitorCompany})` : ""
    const quality = conv.leadQuality.toUpperCase()
    const signals =
      conv.meddicSignalCount > 0 ? `${conv.meddicSignalCount} MEDDIC signals` : "no MEDDIC signals"
    const topics = conv.topics.length > 0 ? conv.topics.join(", ") : "general"

    lines.push(`- **${visitor}${company}** [${quality}]`)
    lines.push(`  Date: ${conv.date} | Intent: ${conv.intentSignal} | ${signals}`)
    const discovery = conv.hasDiscoveryValues ? " | Discovery fields captured" : ""
    lines.push(`  Messages: ${conv.messageCount} | Topics: ${topics}${discovery}`)
    lines.push(`  ID: ${conv.id}`)
    lines.push("")
  }

  return lines.join("\n")
}

export async function executeGetConversations(
  client: ApiClient,
  params: GetConversationsParams
): Promise<string> {
  const conversations = await client.getConversations(params)
  return formatConversations(conversations)
}
