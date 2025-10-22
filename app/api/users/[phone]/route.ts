import { NextRequest, NextResponse } from 'next/server'
import { getUserByPhone } from '@/lib/memory'
import { supabase } from '@/lib/supabase'

export async function GET(
  request: NextRequest,
  { params }: { params: { phone: string } }
) {
  try {
    const phone = params.phone
    const user = await getUserByPhone(phone)

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const { data: conversations } = await supabase
      .from('conversations')
      .select('*')
      .eq('user_phone', phone)
      .order('started_at', { ascending: false })

    return NextResponse.json({
      user,
      conversations: conversations || [],
      conversation_count: conversations?.length || 0
    })
  } catch (error) {
    console.error('Error fetching user:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
