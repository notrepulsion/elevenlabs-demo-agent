import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const from_date = searchParams.get('from_date')
    const to_date = searchParams.get('to_date')

    let conversationsQuery = supabase
      .from('conversations')
      .select('*')

    if (from_date) {
      conversationsQuery = conversationsQuery.gte('started_at', from_date)
    }
    if (to_date) {
      conversationsQuery = conversationsQuery.lte('started_at', to_date)
    }

    const { data: conversations } = await conversationsQuery

    const totalCalls = conversations?.length || 0
    const successfulCalls = conversations?.filter(c => c.call_successful === 'success').length || 0

    const { data: collectedData } = await supabase
      .from('collected_data')
      .select('*')
      .in('conversation_id', conversations?.map(c => c.conversation_id) || [])

    const bookings = collectedData?.filter(d => 
      d.field_name === 'booking_type' && 
      ['room_stay', 'day_outing', 'event'].includes(d.field_value || '')
    ).length || 0

    const leads = collectedData?.filter(d => d.field_name === 'customer_phone').length || 0

    const { data: evaluations } = await supabase
      .from('evaluation_results')
      .select('*')
      .in('conversation_id', conversations?.map(c => c.conversation_id) || [])

    const evaluationSuccessRates: Record<string, number> = {}
    const criteriaNames = ['booking_completed', 'lead_captured', 'customer_satisfied', 'language_mirrored', 'followup_scheduled']
    
    criteriaNames.forEach(criterion => {
      const criterionEvals = evaluations?.filter(e => e.criterion_name === criterion) || []
      const successCount = criterionEvals.filter(e => e.result === 'success').length
      evaluationSuccessRates[criterion] = criterionEvals.length > 0 
        ? (successCount / criterionEvals.length) * 100 
        : 0
    })

    const specialRequests = collectedData
      ?.filter(d => d.field_name === 'special_requests' && d.field_value)
      .map(d => d.field_value!)
      .filter(v => v)

    const requestCounts: Record<string, number> = {}
    specialRequests?.forEach(request => {
      requestCounts[request] = (requestCounts[request] || 0) + 1
    })

    const topRequests = Object.entries(requestCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([request, count]) => ({ request, count }))

    const avgDuration = conversations && conversations.length > 0
      ? conversations.reduce((sum, c) => sum + (c.duration_secs || 0), 0) / conversations.length
      : 0

    return NextResponse.json({
      total_calls: totalCalls,
      total_bookings: bookings,
      total_leads: leads,
      booking_rate: totalCalls > 0 ? (bookings / totalCalls) * 100 : 0,
      lead_capture_rate: totalCalls > 0 ? (leads / totalCalls) * 100 : 0,
      avg_duration_secs: Math.round(avgDuration),
      avg_satisfaction: evaluationSuccessRates['customer_satisfied'] || 0,
      evaluation_success_rates: evaluationSuccessRates,
      top_special_requests: topRequests,
      calls_by_day: generateCallsByDay(conversations || [])
    })
  } catch (error) {
    console.error('Error fetching analytics:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

function generateCallsByDay(conversations: any[]) {
  const dayCount: Record<string, number> = {}
  
  conversations.forEach(conv => {
    const date = new Date(conv.started_at).toISOString().split('T')[0]
    dayCount[date] = (dayCount[date] || 0) + 1
  })

  return Object.entries(dayCount)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }))
}
