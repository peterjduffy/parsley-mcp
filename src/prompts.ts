/**
 * MCP Prompts - predefined workflow templates that appear in Claude's prompt picker.
 *
 * Prompts instruct Claude which Parsley tools to call (and optionally which CRM
 * MCP tools to cross-reference), then how to synthesise results into actionable output.
 *
 * Cross-MCP prompts are CRM-agnostic - they work with any CRM that has an MCP server.
 */

import { z } from "zod"
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"

export function registerPrompts(server: McpServer, hasBusiness: boolean) {
  // 1. Morning Briefing (cross-MCP)
  server.prompt(
    "morning_briefing",
    "Start your day with a summary of hot leads, intent signals, and follow-up priorities.",
    { days: z.string().default("7").describe("Lookback period in days") },
    (args) => {
      if (!hasBusiness) {
        return {
          messages: [
            {
              role: "user" as const,
              content: {
                type: "text" as const,
                text: "This prompt needs conversation balance. Top up at https://www.parsley.id/pricing to access it.",
              },
            },
          ],
        }
      }

      const days = args.days || "7"

      return {
        description: "Morning briefing - hot leads and follow-up priorities",
        messages: [
          {
            role: "user" as const,
            content: {
              type: "text" as const,
              text: `Use the Parsley \`get_hot_leads\` tool to fetch hot and warm leads from the last ${days} days.

For each lead, summarise:
- Who they are (name, company if known)
- What they asked about (topics)
- Which MEDDIC signals were detected and the evidence quotes
- Their lead quality (hot/warm) and intent signal

If a CRM MCP is also connected (e.g. Attio, HubSpot, Salesforce, Copper, Pipedrive), check whether each lead has been contacted or has a recent activity in the CRM. Flag any hot or warm leads that haven't been contacted.

End with a prioritised action list: who to contact first and why, based on lead quality, MEDDIC qualification strength, and recency.`,
            },
          },
        ],
      }
    }
  )

  // 2. Stale Leads Check (cross-MCP)
  server.prompt(
    "stale_leads_check",
    "Find hot leads that haven't been followed up in your CRM.",
    {
      days: z
        .string()
        .default("3")
        .describe("Leads older than this many days without CRM activity are flagged"),
    },
    (args) => {
      if (!hasBusiness) {
        return {
          messages: [
            {
              role: "user" as const,
              content: {
                type: "text" as const,
                text: "This prompt needs conversation balance. Top up at https://www.parsley.id/pricing to access it.",
              },
            },
          ],
        }
      }

      const days = args.days || "3"

      return {
        description: "Find qualified leads with no CRM follow-up",
        messages: [
          {
            role: "user" as const,
            content: {
              type: "text" as const,
              text: `Use Parsley \`get_hot_leads\` with include_warm=true to fetch qualified leads from the last 14 days.

For each lead, use the connected CRM MCP to check the contact's last activity or last contacted date.

Flag any lead where:
(a) the lead quality is hot or warm, AND
(b) the CRM shows no activity in the last ${days} days, OR the contact doesn't exist in the CRM yet.

Present results as an urgent follow-up list. For each stale lead, include:
- Their name/company and lead quality
- What they asked about on Parsley (topics and key MEDDIC signals)
- How many days since their Parsley conversation
- CRM status (no record found, or last activity date)

If no CRM MCP is connected, explain that this prompt requires both Parsley and a CRM MCP to be connected, and suggest they check their MCP configuration.`,
            },
          },
        ],
      }
    }
  )

  // 3. Coaching Gaps (Parsley only)
  server.prompt(
    "coaching_gaps",
    "Identify leads with MEDDIC gaps and suggest questions to fill them.",
    { days: z.string().default("30").describe("Lookback period in days") },
    (args) => {
      if (!hasBusiness) {
        return {
          messages: [
            {
              role: "user" as const,
              content: {
                type: "text" as const,
                text: "This prompt needs conversation balance. Top up at https://www.parsley.id/pricing to access it.",
              },
            },
          ],
        }
      }

      const days = args.days || "30"

      return {
        description: "MEDDIC coaching brief - gaps and suggested questions",
        messages: [
          {
            role: "user" as const,
            content: {
              type: "text" as const,
              text: `Use Parsley \`get_conversations\` filtered to hot and warm leads from the last ${days} days.

For each conversation found, use \`get_conversation_detail\` to check which MEDDIC signals are detected and which are missing.

For each missing MEDDIC signal, suggest a natural follow-up question the sales rep could ask to uncover that signal. The questions should feel conversational, not interrogative.

MEDDIC signal types and what to ask:
- **Metrics**: "What does success look like for you? How would you measure the ROI?"
- **Economic Buyer**: "Who else would need to sign off on this decision?"
- **Decision Criteria**: "What are the must-haves vs nice-to-haves for your team?"
- **Decision Process**: "Walk me through your typical evaluation process - what are the steps?"
- **Identify Pain**: "What's the biggest challenge you're facing with your current setup?"
- **Champion**: "Is there someone on your team who's championing this internally?"

Format as a coaching brief:
- Lead name and company
- Current signals detected (with evidence quotes)
- Missing signals
- Suggested follow-up questions for each gap`,
            },
          },
        ],
      }
    }
  )

  // 4. Content Opportunities (Parsley only)
  server.prompt(
    "content_opportunities",
    "What are visitors asking that you can't answer? Surface content gaps.",
    {
      days: z.string().default("30").describe("Lookback period in days"),
      limit: z.string().default("10").describe("Maximum number of gaps to analyse"),
    },
    (args) => {
      if (!hasBusiness) {
        return {
          messages: [
            {
              role: "user" as const,
              content: {
                type: "text" as const,
                text: "This prompt needs conversation balance. Top up at https://www.parsley.id/pricing to access it.",
              },
            },
          ],
        }
      }

      const days = args.days || "30"
      const limit = args.limit || "10"

      return {
        description: "Content gap analysis from unanswered chatbot questions",
        messages: [
          {
            role: "user" as const,
            content: {
              type: "text" as const,
              text: `Use Parsley \`get_knowledge_gaps\` to fetch the top ${limit} unanswered questions from the last ${days} days.

Group the results by topic. For each cluster of related questions, suggest:

1. **Blog post title** - a blog post that would answer these questions and drive organic traffic
2. **Chatbot knowledge doc** - a document to upload to the Parsley chatbot so it can answer these questions in future
3. **FAQ entry** - a concise FAQ entry for the marketing site

Prioritise by frequency - the most-asked unanswered questions first. For each suggestion, explain why this content would be valuable based on the visitor questions.`,
            },
          },
        ],
      }
    }
  )

  // 5. Deal Prep (optional cross-MCP)
  server.prompt(
    "deal_prep",
    "Brief me before a call - what has this person or company asked about?",
    {
      company_or_name: z.string().describe("Company name or person's name to search for"),
    },
    (args) => {
      if (!hasBusiness) {
        return {
          messages: [
            {
              role: "user" as const,
              content: {
                type: "text" as const,
                text: "This prompt needs conversation balance. Top up at https://www.parsley.id/pricing to access it.",
              },
            },
          ],
        }
      }

      const target = args.company_or_name

      return {
        description: `Pre-call briefing for ${target}`,
        messages: [
          {
            role: "user" as const,
            content: {
              type: "text" as const,
              text: `I have an upcoming call with "${target}". Help me prepare.

Use Parsley \`search_by_intent\` with topic="${target}" to find related conversations. Also use \`get_lead_enrichment\` with has_company=true to check for company matches.

For each matching conversation, use \`get_conversation_detail\` to pull the full context.

Summarise:
- **What they asked about** - topics and specific questions
- **MEDDIC signals detected** - with evidence quotes showing what they said
- **Pain points or objections** - anything that suggests concerns or blockers
- **Qualification level** - overall lead quality and intent score
- **Enrichment data** - company, role, timeline, budget context if available

If a CRM MCP is also connected, pull the deal stage, recent activity, and any notes from the CRM record.

End with:
1. **Key talking points** for the call
2. **Potential objections** to prepare for
3. **Suggested next steps** based on their qualification level and gaps`,
            },
          },
        ],
      }
    }
  )
}
