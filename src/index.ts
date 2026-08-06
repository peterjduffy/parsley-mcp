#!/usr/bin/env node

/**
 * Parsley MCP Server
 *
 * Exposes buyer intent signals, MEDDIC qualification data, and lead
 * intelligence from Parsley to AI assistants via the Model Context Protocol.
 *
 * Architecture: Option B - calls Parsley API routes over HTTPS.
 * Auth: API key passed via PARSLEY_API_KEY env var.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { ApiClient, ApiError } from "./lib/api-client.js"
import { GetConversationsSchema, executeGetConversations } from "./tools/get-conversations.js"
import {
  GetConversationDetailSchema,
  executeGetConversationDetail,
} from "./tools/get-conversation-detail.js"
import { GetHotLeadsSchema, executeGetHotLeads } from "./tools/get-hot-leads.js"
import {
  GetAnalyticsSummarySchema,
  executeGetAnalyticsSummary,
} from "./tools/get-analytics-summary.js"
import { SearchByIntentSchema, executeSearchByIntent } from "./tools/search-by-intent.js"
import { GetKnowledgeGapsSchema, executeGetKnowledgeGaps } from "./tools/get-knowledge-gaps.js"
import { GetLeadEnrichmentSchema, executeGetLeadEnrichment } from "./tools/get-lead-enrichment.js"
import { GetMeddicSummarySchema, executeGetMeddicSummary } from "./tools/get-meddic-summary.js"
import { registerPrompts } from "./prompts.js"

// Read config from environment
const apiKey = process.env.PARSLEY_API_KEY
const baseUrl = process.env.PARSLEY_BASE_URL // Optional, defaults to https://www.parsley.id

if (!apiKey) {
  console.error(
    "Error: PARSLEY_API_KEY environment variable is required.\n" +
      "Generate one at https://www.parsley.id/hub/api-keys"
  )
  process.exit(1)
}

const client = new ApiClient(apiKey, baseUrl)

// Validate the API key on startup by calling /api/v1/me
let hasBusiness = false
try {
  const meResponse = await fetch(
    `${(baseUrl || "https://www.parsley.id").replace(/\/$/, "")}/api/v1/me`,
    {
      headers: { "X-API-Key": apiKey, Accept: "application/json" },
    }
  )
  if (!meResponse.ok) {
    console.error("Error: Invalid or revoked API key.")
    process.exit(1)
  }
  const me = (await meResponse.json()) as { tier: string }
  // /api/v1/me returns "paid" | "free"; "business" / "enterprise" are legacy values
  hasBusiness = me.tier === "paid" || me.tier === "business" || me.tier === "enterprise"
} catch (err) {
  console.error("Error: Could not connect to Parsley API.", err)
  process.exit(1)
}

// Create MCP server
const server = new McpServer({
  name: "parsley",
  version: "0.2.1",
})

// Helper: wrap tool execution with error handling
function wrapTool<T>(
  fn: (client: ApiClient, params: T) => Promise<string>,
  requiresBusiness: boolean
) {
  return async (params: T) => {
    if (requiresBusiness && !hasBusiness) {
      return {
        content: [
          {
            type: "text" as const,
            text: "This tool needs conversation balance. Top up at https://www.parsley.id/pricing to access it.",
          },
        ],
      }
    }

    try {
      const text = await fn(client, params)
      return { content: [{ type: "text" as const, text }] }
    } catch (err) {
      const message =
        err instanceof ApiError
          ? `API error (${err.status}): ${err.message}`
          : `Error: ${err instanceof Error ? err.message : String(err)}`
      return { content: [{ type: "text" as const, text: message }] }
    }
  }
}

// Register tools
//
// Every tool is a read-only GET against the Parsley API, scoped to the caller's
// own org - nothing is mutated and no third-party service is reached, so the
// domain is closed. Titles and annotations are required by the Claude
// connectors directory; keep them in sync with parsley's app/api/mcp/route.ts.
const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const

server.registerTool(
  "get_conversations",
  {
    title: "List conversations",
    description:
      "List recent chatbot conversations with filtering by lead quality, intent signal, and date range. Returns visitor info, lead quality, intent signals, MEDDIC signal count, and topics.",
    inputSchema: GetConversationsSchema.shape,
    annotations: READ_ONLY,
  },
  wrapTool(executeGetConversations, true)
)

server.registerTool(
  "get_conversation_detail",
  {
    title: "Get conversation detail",
    description:
      "Get full details of a single conversation including all MEDDIC signals with evidence quotes, engagement metrics, lead enrichment data, unanswered questions, and any owner-configured discovery field values captured during the chat (e.g. company size, current tooling, hiring status).",
    inputSchema: GetConversationDetailSchema.shape,
    annotations: READ_ONLY,
  },
  wrapTool(executeGetConversationDetail, true)
)

server.registerTool(
  "get_hot_leads",
  {
    title: "Get hot leads",
    description:
      "Get all hot and warm leads with MEDDIC evidence. The morning briefing tool - shows who is showing buying intent and what they asked about.",
    inputSchema: GetHotLeadsSchema.shape,
    annotations: READ_ONLY,
  },
  wrapTool(executeGetHotLeads, true)
)

server.registerTool(
  "get_analytics_summary",
  {
    title: "Get analytics summary",
    description:
      "Dashboard-level overview: profile views, conversation counts, lead quality breakdown, top topics, conversion rate, and knowledge gap rate.",
    inputSchema: GetAnalyticsSummarySchema.shape,
    annotations: READ_ONLY,
  },
  wrapTool(executeGetAnalyticsSummary, false) // Free tier has access
)

server.registerTool(
  "search_by_intent",
  {
    title: "Search by intent",
    description:
      "Find conversations matching specific intent criteria: MEDDIC signals, minimum intent score, and topic. Returns matching conversations with relevance context.",
    inputSchema: SearchByIntentSchema.shape,
    annotations: READ_ONLY,
  },
  wrapTool(executeSearchByIntent, true)
)

server.registerTool(
  "get_knowledge_gaps",
  {
    title: "Get knowledge gaps",
    description:
      "Surface unanswered questions from chatbot conversations, grouped by topic and sorted by frequency. Content strategy gold - shows what visitors are asking that you can't answer yet.",
    inputSchema: GetKnowledgeGapsSchema.shape,
    annotations: READ_ONLY,
  },
  wrapTool(executeGetKnowledgeGaps, true)
)

server.registerTool(
  "get_lead_enrichment",
  {
    title: "Get lead enrichment",
    description:
      "Get extracted company, role, timeline, and budget context from conversations. Filter to conversations with identified companies.",
    inputSchema: GetLeadEnrichmentSchema.shape,
    annotations: READ_ONLY,
  },
  wrapTool(executeGetLeadEnrichment, true)
)

server.registerTool(
  "get_meddic_summary",
  {
    title: "Get MEDDIC summary",
    description:
      "Aggregate MEDDIC signal distribution across all conversations. Shows per-signal counts, percentages, top signal combinations, and total qualified leads (2+ signals).",
    inputSchema: GetMeddicSummarySchema.shape,
    annotations: READ_ONLY,
  },
  wrapTool(executeGetMeddicSummary, true)
)

// Register prompts
registerPrompts(server, hasBusiness)

// Start server
const transport = new StdioServerTransport()
await server.connect(transport)
