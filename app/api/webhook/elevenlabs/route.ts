import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { validateHMACSignature } from '@/lib/hmac'
import { updateUserMemory } from '@/lib/memory'
import type { ElevenLabsWebhookPayload } from '@/lib/types'

const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET

if (!WEBHOOK_SECRET) {
  console.error('CRITICAL: WEBHOOK_SECRET not configured!')
}

export async function POST(request: NextRequest) {
  console.log('[Webhook] Received POST request from ElevenLabs')
  
  try {
    const signature = request.headers.get('elevenlabs-signature')
    const rawBody = await request.text()

    if (!WEBHOOK_SECRET) {
      console.error('[Webhook] WEBHOOK_SECRET not configured, rejecting request')
      return NextResponse.json(
        { error: 'Webhook not configured' },
        { status: 500 }
      )
    }

    const isValid = validateHMACSignature(signature, rawBody, WEBHOOK_SECRET)
    
    if (!isValid) {
      console.error('[Webhook] HMAC validation failed')
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 401 }
      )
    }

    console.log('[Webhook] HMAC signature validated successfully')

    const webhookData: ElevenLabsWebhookPayload = JSON.parse(rawBody)
    
    console.log(`[Webhook] Processing ${webhookData.type} for conversation ${webhookData.data.conversation_id}`)

    if (webhookData.type === 'post_call_transcription') {
      await handleTranscriptionWebhook(webhookData)
    } else if (webhookData.type === 'post_call_audio') {
      await handleAudioWebhook(webhookData)
    } else if (webhookData.type === 'call_initiation_failure') {
      await handleCallFailureWebhook(webhookData)
    } else {
      console.log(`[Webhook] Unknown webhook type: ${webhookData.type}`)
    }

    console.log('[Webhook] Processing completed successfully')
    
    return NextResponse.json({ status: 'ok' })
  } catch (error) {
    console.error('[Webhook] Error processing webhook:', error)
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

async function handleTranscriptionWebhook(webhookData: ElevenLabsWebhookPayload) {
  const { data } = webhookData
  
  console.log(`[Webhook] Storing conversation ${data.conversation_id}`)

  await supabase.from('conversations').insert({
    conversation_id: data.conversation_id,
    agent_id: data.agent_id,
    agent_name: 'Singhana Haveli - Production Ready',
    user_phone: extractPhoneFromData(data),
    started_at: new Date(data.metadata?.start_time_unix_secs! * 1000).toISOString(),
    duration_secs: data.metadata?.call_duration_secs,
    message_count: data.transcript?.length || 0,
    status: data.status,
    call_successful: data.analysis?.call_successful || null,
    transcript_summary: data.analysis?.transcript_summary || null,
    call_summary_title: 'Voice Call',
    full_transcript: data.transcript || null,
    audio_url: null,
    metadata: data.metadata || {}
  })

  console.log(`[Webhook] Conversation stored successfully`)

  if (data.analysis?.evaluation_criteria_results) {
    console.log(`[Webhook] Storing evaluation results`)
    
    const evaluationRows = Object.entries(data.analysis.evaluation_criteria_results).map(
      ([criterion, result]) => ({
        conversation_id: data.conversation_id,
        criterion_name: criterion,
        result: result.result,
        rationale: result.rationale
      })
    )

    if (evaluationRows.length > 0) {
      const { error: evalError } = await supabase
        .from('evaluation_results')
        .insert(evaluationRows)

      if (evalError) {
        console.error('[Webhook] Failed to store evaluation results:', evalError)
      } else {
        console.log(`[Webhook] Stored ${evaluationRows.length} evaluation results`)
      }
    }
  }

  if (data.analysis?.data_collection_results) {
    console.log(`[Webhook] Storing collected data`)
    
    const collectedDataRows = Object.entries(data.analysis.data_collection_results)
      .filter(([_, value]) => value !== null && value !== undefined)
      .map(([fieldName, fieldValue]) => ({
        conversation_id: data.conversation_id,
        field_name: fieldName,
        field_value: String(fieldValue),
        data_type: detectDataType(fieldValue)
      }))

    if (collectedDataRows.length > 0) {
      const { error: dataError } = await supabase
        .from('collected_data')
        .insert(collectedDataRows)

      if (dataError) {
        console.error('[Webhook] Failed to store collected data:', dataError)
      } else {
        console.log(`[Webhook] Stored ${collectedDataRows.length} collected data fields`)
      }
    }
  }

  try {
    console.log(`[Webhook] Updating user memory`)
    await updateUserMemory(webhookData)
    console.log(`[Webhook] User memory updated successfully`)
  } catch (memoryError) {
    console.error('[Webhook] Failed to update user memory:', memoryError)
  }
}

async function handleAudioWebhook(webhookData: ElevenLabsWebhookPayload) {
  const { data } = webhookData
  
  console.log(`[Webhook] Handling audio webhook for ${data.conversation_id}`)

  const audioData = (data as any).full_audio
  
  if (audioData) {
    const { error } = await supabase
      .from('conversations')
      .update({ audio_url: `data:audio/mp3;base64,${audioData}` })
      .eq('conversation_id', data.conversation_id)

    if (error) {
      console.error('[Webhook] Failed to update audio URL:', error)
    } else {
      console.log(`[Webhook] Audio data stored for ${data.conversation_id}`)
    }
  }
}

async function handleCallFailureWebhook(webhookData: ElevenLabsWebhookPayload) {
  const { data } = webhookData
  
  console.log(`[Webhook] Call initiation failed for ${data.conversation_id}`)

  await supabase.from('conversations').insert({
    conversation_id: data.conversation_id,
    agent_id: data.agent_id,
    agent_name: 'Singhana Haveli - Production Ready',
    user_phone: extractPhoneFromData(data),
    started_at: new Date(webhookData.event_timestamp * 1000).toISOString(),
    duration_secs: 0,
    message_count: 0,
    status: 'failed',
    call_successful: 'failure',
    transcript_summary: 'Call initiation failed',
    call_summary_title: 'Failed Call',
    full_transcript: null,
    audio_url: null,
    metadata: data
  })

  console.log(`[Webhook] Call failure recorded`)
}

function extractPhoneFromData(data: any): string | null {
  if (data.user_id) return data.user_id
  
  if (data.analysis?.data_collection_results?.customer_phone) {
    return data.analysis.data_collection_results.customer_phone
  }
  
  if (data.conversation_initiation_client_data?.dynamic_variables?.phone_number) {
    return data.conversation_initiation_client_data.dynamic_variables.phone_number
  }
  
  return null
}

function detectDataType(value: any): 'string' | 'integer' | 'boolean' | 'number' {
  if (typeof value === 'boolean') return 'boolean'
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'integer' : 'number'
  }
  return 'string'
}

export async function GET() {
  return NextResponse.json({ 
    status: 'ok',
    message: 'Singhana Haveli Voice Agent Webhook Endpoint',
    timestamp: new Date().toISOString()
  })
}
