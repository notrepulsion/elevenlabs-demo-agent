const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY
const AGENT_ID = process.env.AGENT_ID
const BASE_URL = 'https://api.elevenlabs.io/v1/convai'

if (!ELEVENLABS_API_KEY) {
  throw new Error('Missing env.ELEVENLABS_API_KEY')
}
if (!AGENT_ID) {
  throw new Error('Missing env.AGENT_ID')
}

export interface StartConversationOptions {
  userPhone: string
  dynamicVariables?: Record<string, any>
}

export interface StartConversationResponse {
  conversation_id: string
  agent_id: string
  [key: string]: any
}

export async function startConversation(
  options: StartConversationOptions
): Promise<StartConversationResponse> {
  const response = await fetch(`${BASE_URL}/conversation`, {
    method: 'POST',
    headers: {
      'xi-api-key': ELEVENLABS_API_KEY!,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      agent_id: AGENT_ID,
      user_id: options.userPhone,
      conversation_config_override: {
        agent: {
          prompt: {
            dynamic_variables: options.dynamicVariables || {}
          }
        }
      }
    })
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to start conversation: ${response.status} ${error}`)
  }

  return response.json()
}

export async function getConversation(conversationId: string) {
  const response = await fetch(
    `${BASE_URL}/conversations/${conversationId}?agent_id=${AGENT_ID}`,
    {
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY!
      }
    }
  )

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to get conversation: ${response.status} ${error}`)
  }

  return response.json()
}

export async function listConversations(limit: number = 50, offset: number = 0) {
  const response = await fetch(
    `${BASE_URL}/conversations?agent_id=${AGENT_ID}&limit=${limit}&offset=${offset}`,
    {
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY!
      }
    }
  )

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to list conversations: ${response.status} ${error}`)
  }

  return response.json()
}

export async function getAgent() {
  const response = await fetch(`https://api.elevenlabs.io/v1/convai/agents/${AGENT_ID}`, {
    headers: {
      'xi-api-key': ELEVENLABS_API_KEY!
    }
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to get agent: ${response.status} ${error}`)
  }

  return response.json()
}
