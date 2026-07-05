/**
 * HTTP client for Parsley API routes.
 * The MCP server calls these endpoints over HTTPS rather than
 * accessing Firestore directly (Option B architecture).
 */

import type {
  ConversationSummary,
  ConversationDetail,
  HotLead,
  AnalyticsSummaryResponse,
  SearchResult,
  KnowledgeGap,
  EnrichmentRecord,
  MEDDICSummaryResponse,
  ApiErrorResponse,
} from "./types.js"

const DEFAULT_BASE_URL = "https://www.parsley.id"

export class ApiClient {
  private baseUrl: string
  private apiKey: string

  constructor(apiKey: string, baseUrl?: string) {
    this.apiKey = apiKey
    this.baseUrl = (baseUrl || DEFAULT_BASE_URL).replace(/\/$/, "")
  }

  private async request<T>(path: string, params?: Record<string, string>): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`)
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== "") {
          url.searchParams.set(key, value)
        }
      }
    }

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "X-API-Key": this.apiKey,
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      const body = (await response.json().catch(() => ({
        error: `HTTP ${response.status}`,
      }))) as ApiErrorResponse
      throw new ApiError(response.status, body.error || `HTTP ${response.status}`)
    }

    return response.json() as Promise<T>
  }

  async getConversations(params: {
    days?: number
    lead_quality?: string
    intent_signal?: string
    limit?: number
    client?: string
  }): Promise<ConversationSummary[]> {
    const queryParams: Record<string, string> = {}
    if (params.days) queryParams.days = String(params.days)
    if (params.lead_quality) queryParams.lead_quality = params.lead_quality
    if (params.intent_signal) queryParams.intent_signal = params.intent_signal
    if (params.limit) queryParams.limit = String(params.limit)
    if (params.client) queryParams.client = params.client

    return this.request<ConversationSummary[]>("/api/v1/mcp/conversations", queryParams)
  }

  async getConversationDetail(
    conversationId: string,
    params?: { client?: string }
  ): Promise<ConversationDetail> {
    const queryParams: Record<string, string> = {}
    if (params?.client) queryParams.client = params.client

    return this.request<ConversationDetail>(
      `/api/v1/mcp/conversations/${encodeURIComponent(conversationId)}`,
      queryParams
    )
  }

  async getHotLeads(params: {
    days?: number
    include_warm?: boolean
    client?: string
  }): Promise<HotLead[]> {
    const queryParams: Record<string, string> = {}
    if (params.days) queryParams.days = String(params.days)
    if (params.include_warm !== undefined) queryParams.include_warm = String(params.include_warm)
    if (params.client) queryParams.client = params.client

    return this.request<HotLead[]>("/api/v1/mcp/hot-leads", queryParams)
  }

  async getAnalyticsSummary(params: {
    days?: number
    client?: string
  }): Promise<AnalyticsSummaryResponse> {
    const queryParams: Record<string, string> = {}
    if (params.days) queryParams.days = String(params.days)
    if (params.client) queryParams.client = params.client

    return this.request<AnalyticsSummaryResponse>("/api/v1/mcp/analytics", queryParams)
  }

  async searchByIntent(params: {
    meddic_signals?: string[]
    min_intent_score?: number
    topic?: string
    days?: number
    client?: string
  }): Promise<SearchResult[]> {
    const queryParams: Record<string, string> = {}
    if (params.days) queryParams.days = String(params.days)
    if (params.min_intent_score) queryParams.min_intent_score = String(params.min_intent_score)
    if (params.topic) queryParams.topic = params.topic
    if (params.meddic_signals && params.meddic_signals.length > 0) {
      queryParams.meddic_signals = params.meddic_signals.join(",")
    }
    if (params.client) queryParams.client = params.client

    return this.request<SearchResult[]>("/api/v1/mcp/search", queryParams)
  }

  async getKnowledgeGaps(params: {
    days?: number
    topic?: string
    limit?: number
    client?: string
  }): Promise<KnowledgeGap[]> {
    const queryParams: Record<string, string> = {}
    if (params.days) queryParams.days = String(params.days)
    if (params.topic) queryParams.topic = params.topic
    if (params.limit) queryParams.limit = String(params.limit)
    if (params.client) queryParams.client = params.client

    return this.request<KnowledgeGap[]>("/api/v1/mcp/knowledge-gaps", queryParams)
  }

  async getLeadEnrichment(params: {
    days?: number
    has_company?: boolean
    client?: string
  }): Promise<EnrichmentRecord[]> {
    const queryParams: Record<string, string> = {}
    if (params.days) queryParams.days = String(params.days)
    if (params.has_company !== undefined) queryParams.has_company = String(params.has_company)
    if (params.client) queryParams.client = params.client

    return this.request<EnrichmentRecord[]>("/api/v1/mcp/enrichment", queryParams)
  }

  async getMeddicSummary(params: {
    days?: number
    client?: string
  }): Promise<MEDDICSummaryResponse> {
    const queryParams: Record<string, string> = {}
    if (params.days) queryParams.days = String(params.days)
    if (params.client) queryParams.client = params.client

    return this.request<MEDDICSummaryResponse>("/api/v1/mcp/meddic-summary", queryParams)
  }
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}
