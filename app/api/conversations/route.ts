import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    const status = searchParams.get('status')
    const call_successful = searchParams.get('call_successful')
    const phone = searchParams.get('phone')
    const from_date = searchParams.get('from_date')
    const to_date = searchParams.get('to_date')

    let query = supabase
      .from('conversations')
      .select(`
        *,
        evaluation_results(*),
        collected_data(*)
      `)
      .order('started_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status) {
      query = query.eq('status', status)
    }

    if (call_successful) {
      query = query.eq('call_successful', call_successful)
    }

    if (phone) {
      query = query.eq('user_phone', phone)
    }

    if (from_date) {
      query = query.gte('started_at', from_date)
    }

    if (to_date) {
      query = query.lte('started_at', to_date)
    }

    const { data, error, count } = await query

    if (error) {
      console.error('Error fetching conversations:', error)
      return NextResponse.json(
        { error: 'Failed to fetch conversations' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      conversations: data || [],
      total: count,
      limit,
      offset
    })
  } catch (error) {
    console.error('Error in conversations API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
