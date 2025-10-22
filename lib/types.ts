export interface Conversation {
  id: string
  conversation_id: string
  agent_id: string
  agent_name: string | null
  user_phone: string | null
  started_at: string
  duration_secs: number | null
  message_count: number | null
  status: string | null
  call_successful: 'success' | 'failure' | 'unknown' | null
  transcript_summary: string | null
  call_summary_title: string | null
  full_transcript: any | null
  audio_url: string | null
  metadata: any | null
  created_at: string
  updated_at: string
}

export interface EvaluationResult {
  id: string
  conversation_id: string
  criterion_name: string
  result: 'success' | 'failure' | 'unknown'
  rationale: string | null
  created_at: string
}

export interface CollectedData {
  id: string
  conversation_id: string
  field_name: string
  field_value: string | null
  data_type: 'string' | 'integer' | 'boolean' | 'number' | null
  created_at: string
}

export interface UserContext {
  id: string
  user_id: string
  phone_number: string
  full_name: string | null
  email: string | null
  conversation_count: number
  last_conversation_id: string | null
  last_check_in: string | null
  last_check_out: string | null
  last_booking_type: string | null
  preferred_language: string | null
  memory_summary: string | null
  preferences: any
  created_at: string
  updated_at: string
}

export interface ConversationWithDetails extends Conversation {
  evaluation_results: EvaluationResult[]
  collected_data: CollectedData[]
}

export interface ElevenLabsWebhookPayload {
  type: 'post_call_transcription' | 'post_call_audio' | 'call_initiation_failure'
  event_timestamp: number
  data: {
    agent_id: string
    conversation_id: string
    status: string
    user_id?: string
    transcript?: Array<{
      role: 'agent' | 'user'
      message: string
      time_in_call_secs: number
      tool_calls?: any
      tool_results?: any
    }>
    metadata?: {
      start_time_unix_secs: number
      call_duration_secs: number
      cost?: number
    }
    analysis?: {
      evaluation_criteria_results: Record<string, {
        result: 'success' | 'failure' | 'unknown'
        rationale: string
      }>
      data_collection_results: Record<string, any>
      call_successful: 'success' | 'failure' | 'unknown'
      transcript_summary: string
    }
    conversation_initiation_client_data?: {
      conversation_config_override?: any
      custom_llm_extra_body?: any
      dynamic_variables?: Record<string, any>
    }
  }
}

export interface AnalyticsStats {
  total_calls: number
  total_bookings: number
  total_leads: number
  booking_rate: number
  lead_capture_rate: number
  avg_duration_secs: number
  avg_satisfaction: number
  calls_by_day: Array<{
    date: string
    count: number
  }>
  evaluation_success_rates: Record<string, number>
  top_special_requests: Array<{
    request: string
    count: number
  }>
}

export interface DynamicVariables {
  is_returning_guest?: boolean
  guest_name?: string
  conversation_count?: number
  last_visit_dates?: string
  last_booking_type?: string
  special_preferences?: string
  memory_context?: string
}
