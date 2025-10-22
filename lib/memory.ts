import { supabase } from './supabase'
import type { UserContext, DynamicVariables, ElevenLabsWebhookPayload } from './types'

export async function getOrCreateUserContext(phone: string): Promise<UserContext> {
  const normalizedPhone = normalizePhoneNumber(phone)
  
  const { data: existing, error: fetchError } = await supabase
    .from('user_contexts')
    .select('*')
    .eq('phone_number', normalizedPhone)
    .single()

  if (existing && !fetchError) {
    return existing as UserContext
  }

  const { data: newContext, error: insertError } = await supabase
    .from('user_contexts')
    .insert({
      user_id: normalizedPhone,
      phone_number: normalizedPhone,
      conversation_count: 0,
      memory_summary: '',
      preferences: {}
    })
    .select()
    .single()

  if (insertError) {
    throw new Error(`Failed to create user context: ${insertError.message}`)
  }

  return newContext as UserContext
}

export async function updateUserMemory(
  webhookData: ElevenLabsWebhookPayload
): Promise<void> {
  const collectedData = webhookData.data.analysis?.data_collection_results || {}
  const phone = collectedData.customer_phone

  if (!phone) {
    console.log('No phone number in collected data, skipping memory update')
    return
  }

  const normalizedPhone = normalizePhoneNumber(phone)

  const existingContext = await getOrCreateUserContext(normalizedPhone)
  
  const memorySummary = generateMemorySummary(collectedData, existingContext)

  const { error } = await supabase
    .from('user_contexts')
    .update({
      full_name: collectedData.customer_name || existingContext.full_name,
      email: collectedData.customer_email || existingContext.email,
      conversation_count: (existingContext.conversation_count || 0) + 1,
      last_conversation_id: webhookData.data.conversation_id,
      last_check_in: collectedData.check_in_date || existingContext.last_check_in,
      last_check_out: collectedData.check_out_date || existingContext.last_check_out,
      last_booking_type: collectedData.booking_type || existingContext.last_booking_type,
      preferred_language: detectLanguage(webhookData) || existingContext.preferred_language,
      memory_summary: memorySummary,
      updated_at: new Date().toISOString()
    })
    .eq('phone_number', normalizedPhone)

  if (error) {
    console.error('Failed to update user memory:', error)
    throw new Error(`Failed to update user memory: ${error.message}`)
  }

  console.log(`Updated memory for user ${normalizedPhone}`)
}

export async function prepareMemoryContext(phone: string): Promise<DynamicVariables> {
  const normalizedPhone = normalizePhoneNumber(phone)
  const context = await getOrCreateUserContext(normalizedPhone)

  const isReturning = (context.conversation_count || 0) > 0

  return {
    is_returning_guest: isReturning,
    guest_name: context.full_name || '',
    conversation_count: context.conversation_count || 0,
    last_visit_dates: formatDateRange(context.last_check_in, context.last_check_out),
    last_booking_type: context.last_booking_type || '',
    special_preferences: extractSpecialPreferences(context),
    memory_context: context.memory_summary || ''
  }
}

function normalizePhoneNumber(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '')
  
  if (cleaned.startsWith('+91')) {
    return cleaned
  }
  
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return `+${cleaned}`
  }
  
  if (cleaned.length === 10) {
    return `+91${cleaned}`
  }
  
  return cleaned
}

function generateMemorySummary(
  collectedData: Record<string, any>,
  existingContext: UserContext
): string {
  const lines: string[] = []

  if (collectedData.customer_name) {
    lines.push(`Guest: ${collectedData.customer_name}`)
  } else if (existingContext.full_name) {
    lines.push(`Guest: ${existingContext.full_name}`)
  }

  const totalCalls = (existingContext.conversation_count || 0) + 1
  lines.push(`Total Calls: ${totalCalls}`)

  if (collectedData.check_in_date && collectedData.check_out_date) {
    lines.push(`Last Visit: ${collectedData.check_in_date} to ${collectedData.check_out_date}`)
  } else if (existingContext.last_check_in && existingContext.last_check_out) {
    lines.push(`Last Visit: ${existingContext.last_check_in} to ${existingContext.last_check_out}`)
  }

  if (collectedData.booking_type) {
    lines.push(`Type: ${collectedData.booking_type}`)
  } else if (existingContext.last_booking_type) {
    lines.push(`Type: ${existingContext.last_booking_type}`)
  }

  if (collectedData.special_requests) {
    lines.push(`Preferences: ${collectedData.special_requests}`)
  }

  if (collectedData.lead_quality) {
    lines.push(`Lead Quality: ${collectedData.lead_quality}`)
  }

  return lines.join('\n')
}

function formatDateRange(checkIn: string | null, checkOut: string | null): string {
  if (!checkIn && !checkOut) return ''
  if (checkIn && checkOut) return `${checkIn} to ${checkOut}`
  if (checkIn) return `${checkIn}`
  return ''
}

function extractSpecialPreferences(context: UserContext): string {
  const prefs: string[] = []
  
  if (context.memory_summary && context.memory_summary.includes('Preferences:')) {
    const match = context.memory_summary.match(/Preferences: (.+)/)
    if (match) prefs.push(match[1])
  }

  return prefs.join(', ')
}

function detectLanguage(webhookData: ElevenLabsWebhookPayload): string | null {
  const transcript = webhookData.data.transcript
  if (!transcript || transcript.length === 0) return null

  const userMessages = transcript
    .filter(msg => msg.role === 'user')
    .map(msg => msg.message)
    .join(' ')

  const hindiPattern = /[\u0900-\u097F]/
  const hasHindi = hindiPattern.test(userMessages)

  return hasHindi ? 'hindi' : 'english'
}

export async function getUserByPhone(phone: string): Promise<UserContext | null> {
  const normalizedPhone = normalizePhoneNumber(phone)
  
  const { data, error } = await supabase
    .from('user_contexts')
    .select('*')
    .eq('phone_number', normalizedPhone)
    .single()

  if (error || !data) {
    return null
  }

  return data as UserContext
}

export async function searchUsers(query: string): Promise<UserContext[]> {
  const { data, error } = await supabase
    .from('user_contexts')
    .select('*')
    .or(`full_name.ilike.%${query}%,phone_number.ilike.%${query}%,email.ilike.%${query}%`)
    .order('updated_at', { ascending: false })
    .limit(20)

  if (error) {
    console.error('Failed to search users:', error)
    return []
  }

  return (data || []) as UserContext[]
}
