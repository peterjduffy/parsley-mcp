import { z } from "zod"
import { clientParam } from "../lib/params.js"
import type { ApiClient } from "../lib/api-client.js"
import type { HotLead } from "../lib/types.js"

export const GetHotLeadsSchema = z.object({
  days: z.number().min(1).max(365).default(7).describe("Lookback period in days"),
  include_warm: z.boolean().default(true).describe("Include warm leads alongside hot leads"),
  client: clientParam,
})

export type GetHotLeadsParams = z.infer<typeof GetHotLeadsSchema>

export function formatHotLeads(leads: HotLead[]): string {
  if (leads.length === 0) {
    return "No hot or warm leads found for the specified period."
  }

  const hot = leads.filter((l) => l.leadQuality === "hot")
  const warm = leads.filter((l) => l.leadQuality === "warm")

  const lines: string[] = []

  if (hot.length > 0) {
    lines.push(`## Hot Leads (${hot.length})\n`)
    for (const lead of hot) {
      lines.push(formatLead(lead))
    }
  }

  if (warm.length > 0) {
    lines.push(`## Warm Leads (${warm.length})\n`)
    for (const lead of warm) {
      lines.push(formatLead(lead))
    }
  }

  return lines.join("\n")
}

function formatLead(lead: HotLead): string {
  const visitor = lead.visitorName || "Anonymous"
  const company = lead.visitorCompany ? ` (${lead.visitorCompany})` : ""
  const email = lead.visitorEmail ? ` - ${lead.visitorEmail}` : ""
  const topics = lead.topics.length > 0 ? lead.topics.join(", ") : "general"

  const parts: string[] = [
    `- **${visitor}${company}**${email}`,
    `  Date: ${lead.date} | Intent: ${lead.intentSignal}`,
    `  Topics: ${topics}`,
  ]

  if (lead.meddicSignals.length > 0) {
    const signalTypes = [...new Set(lead.meddicSignals.map((s) => s.type))]
    parts.push(`  MEDDIC: ${signalTypes.join(", ")}`)

    for (const signal of lead.meddicSignals) {
      const label = signal.type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
      parts.push(`    - ${label}: "${signal.quote}"`)
    }
  }

  parts.push(`  ID: ${lead.id}`)
  parts.push("")

  return parts.join("\n")
}

export async function executeGetHotLeads(
  client: ApiClient,
  params: GetHotLeadsParams
): Promise<string> {
  const leads = await client.getHotLeads(params)
  return formatHotLeads(leads)
}
