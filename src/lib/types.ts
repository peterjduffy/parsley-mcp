/**
 * MCP Server types - mirrors main app types for MCP responses.
 * Kept minimal: only what the MCP tools need to return.
 */

export type LeadQuality = "hot" | "warm" | "cold"
export type ConversationIntentSignal = "high_intent" | "evaluation" | "research" | "support"
export type MEDDICSignalType =
  | "metrics"
  | "economic_buyer"
  | "decision_criteria"
  | "decision_process"
  | "identify_pain"
  | "champion"

export interface MEDDICSignalDetail {
  type: MEDDICSignalType
  quote: string
  messageIndex: number
  confidence: "high" | "medium"
}

export interface ConversationSummary {
  id: string
  visitorName: string | null
  visitorCompany: string | null
  leadQuality: LeadQuality
  intentSignal: ConversationIntentSignal
  meddicSignalCount: number
  messageCount: number
  date: string
  topics: string[]
  hasDiscoveryValues: boolean
}

export interface DiscoveryValue {
  fieldId: string
  label: string
  value: string
  capturedAt: string
}

export interface ConversationDetail {
  id: string
  visitorName: string | null
  visitorCompany: string | null
  visitorEmail: string | null
  leadQuality: LeadQuality
  intentSignal: ConversationIntentSignal
  intentScore: number
  meddicSignals: MEDDICSignalDetail[]
  meddicSummary: {
    metrics: boolean
    economicBuyer: boolean
    decisionCriteria: boolean
    decisionProcess: boolean
    identifyPain: boolean
    champion: boolean
  }
  topics: string[]
  messageCount: number
  engagement: {
    visitorMessageCount: number
    sessionDuration: number
    isReturnVisitor: boolean
  } | null
  enrichment: {
    company: string | null
    role: string | null
    timeline: string | null
    budgetContext: string | null
  } | null
  knowledgeGaps: string[]
  discoveryValues: DiscoveryValue[]
  date: string
}

export interface HotLead {
  id: string
  visitorName: string | null
  visitorCompany: string | null
  visitorEmail: string | null
  leadQuality: LeadQuality
  intentSignal: ConversationIntentSignal
  meddicSignals: MEDDICSignalDetail[]
  topics: string[]
  date: string
}

export interface AnalyticsSummaryResponse {
  profileViews: number
  totalConversations: number
  hotLeads: number
  warmLeads: number
  coldLeads: number
  topTopics: Array<{ topic: string; count: number; percentage: number }>
  leadsCaptured: number
  conversionRate: number
  knowledgeGapRate: number
  period: { days: number; start: string; end: string }
}

export interface AuthContext {
  userId: string
  organisationId: string | null
  hasBusiness: boolean
}

export interface SearchResult {
  id: string
  visitorName: string | null
  visitorCompany: string | null
  leadQuality: LeadQuality
  intentSignal: ConversationIntentSignal
  intentScore: number
  meddicSignals: MEDDICSignalDetail[]
  topics: string[]
  messageCount: number
  date: string
  matchedCriteria: string[]
}

export interface KnowledgeGap {
  question: string
  frequency: number
  topics: string[]
  lastAsked: string
}

export interface EnrichmentRecord {
  conversationId: string
  company: string | null
  role: string | null
  timeline: string | null
  budgetContext: string | null
  leadQuality: LeadQuality
  intentSignal: ConversationIntentSignal
  date: string
}

export interface MEDDICSummaryResponse {
  totalConversations: number
  qualifiedCount: number
  qualifiedPercentage: number
  signals: Array<{ signal: string; count: number; percentage: number }>
  topCombinations: Array<{ combination: string; count: number }>
  period: { days: number; start: string; end: string }
}

export interface ApiErrorResponse {
  error: string
}
