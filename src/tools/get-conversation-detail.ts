import { z } from "zod"
import { clientParam } from "../lib/params.js"
import type { ApiClient } from "../lib/api-client.js"
import type { ConversationDetail } from "../lib/types.js"

export const GetConversationDetailSchema = z.object({
  conversation_id: z.string().describe("The conversation ID to retrieve"),
  client: clientParam,
})

export type GetConversationDetailParams = z.infer<typeof GetConversationDetailSchema>

export function formatConversationDetail(detail: ConversationDetail): string {
  const lines: string[] = []

  // Header
  const visitor = detail.visitorName || "Anonymous"
  const company = detail.visitorCompany ? ` (${detail.visitorCompany})` : ""
  lines.push(`# ${visitor}${company}`)
  lines.push("")

  // Contact info
  if (detail.visitorEmail) {
    lines.push(`**Email:** ${detail.visitorEmail}`)
  }
  lines.push(`**Date:** ${detail.date}`)
  lines.push(`**Lead Quality:** ${detail.leadQuality.toUpperCase()}`)
  lines.push(`**Intent:** ${detail.intentSignal} (score ${detail.intentScore}/5)`)
  lines.push("")

  // MEDDIC signals
  const meddicLabels: Record<string, string> = {
    metrics: "Metrics",
    economicBuyer: "Economic Buyer",
    decisionCriteria: "Decision Criteria",
    decisionProcess: "Decision Process",
    identifyPain: "Identify Pain",
    champion: "Champion",
  }

  const detected: string[] = []
  const missing: string[] = []

  for (const [key, label] of Object.entries(meddicLabels)) {
    const has = detail.meddicSummary[key as keyof typeof detail.meddicSummary]
    if (has) {
      detected.push(label)
    } else {
      missing.push(label)
    }
  }

  lines.push("## MEDDIC Qualification")
  if (detected.length > 0) {
    lines.push(`**Detected:** ${detected.join(", ")}`)
  }
  if (missing.length > 0) {
    lines.push(`**Missing:** ${missing.join(", ")}`)
  }
  lines.push("")

  // Signal evidence
  if (detail.meddicSignals.length > 0) {
    lines.push("### Signal Evidence")
    for (const signal of detail.meddicSignals) {
      const label = signal.type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
      lines.push(`- **${label}** (${signal.confidence}): "${signal.quote}"`)
    }
    lines.push("")
  }

  // Topics
  if (detail.topics.length > 0) {
    lines.push(`**Topics:** ${detail.topics.join(", ")}`)
    lines.push("")
  }

  // Engagement
  if (detail.engagement) {
    lines.push("## Engagement")
    lines.push(
      `- Messages: ${detail.messageCount} (${detail.engagement.visitorMessageCount} from visitor)`
    )
    const mins = Math.round(detail.engagement.sessionDuration / 60)
    lines.push(`- Duration: ${mins > 0 ? `${mins} min` : `${detail.engagement.sessionDuration}s`}`)
    lines.push(`- Return visitor: ${detail.engagement.isReturnVisitor ? "Yes" : "No"}`)
    lines.push("")
  }

  // Enrichment
  if (detail.enrichment) {
    const parts: string[] = []
    if (detail.enrichment.company) parts.push(`Company: ${detail.enrichment.company}`)
    if (detail.enrichment.role) parts.push(`Role: ${detail.enrichment.role}`)
    if (detail.enrichment.timeline) parts.push(`Timeline: ${detail.enrichment.timeline}`)
    if (detail.enrichment.budgetContext) parts.push(`Budget: ${detail.enrichment.budgetContext}`)
    if (parts.length > 0) {
      lines.push("## Lead Enrichment")
      for (const part of parts) lines.push(`- ${part}`)
      lines.push("")
    }
  }

  // Discovery field values (owner-configured intent capture)
  if (detail.discoveryValues.length > 0) {
    lines.push("## Discovery Fields")
    for (const dv of detail.discoveryValues) {
      lines.push(`- ${dv.label}: ${dv.value}`)
    }
    lines.push("")
  }

  // Knowledge gaps
  if (detail.knowledgeGaps.length > 0) {
    lines.push("## Unanswered Questions")
    for (const gap of detail.knowledgeGaps) {
      lines.push(`- ${gap}`)
    }
    lines.push("")
  }

  return lines.join("\n")
}

export async function executeGetConversationDetail(
  client: ApiClient,
  params: GetConversationDetailParams
): Promise<string> {
  const detail = await client.getConversationDetail(params.conversation_id, {
    client: params.client,
  })
  return formatConversationDetail(detail)
}
