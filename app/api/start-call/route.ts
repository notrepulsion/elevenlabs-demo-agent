import { NextRequest, NextResponse } from 'next/server'
import { startConversation } from '@/lib/elevenlabs'
import { prepareMemoryContext } from '@/lib/memory'

export async function POST(request: NextRequest) {
  try {
    const { phone } = await request.json()

    if (!phone) {
      return NextResponse.json(
        { error: 'Phone number is required' },
        { status: 400 }
      )
    }

    console.log(`[Start Call] Preparing memory context for ${phone}`)
    const dynamicVariables = await prepareMemoryContext(phone)
    
    console.log(`[Start Call] Starting conversation with memory:`, dynamicVariables)
    const conversation = await startConversation({
      userPhone: phone,
      dynamicVariables
    })

    console.log(`[Start Call] Conversation started: ${conversation.conversation_id}`)

    return NextResponse.json({
      success: true,
      conversation_id: conversation.conversation_id,
      is_returning_guest: dynamicVariables.is_returning_guest,
      guest_name: dynamicVariables.guest_name
    })
  } catch (error) {
    console.error('[Start Call] Error:', error)
    return NextResponse.json(
      { 
        error: 'Failed to start conversation',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
