import crypto from 'crypto'

export function validateHMACSignature(
  signatureHeader: string | null,
  requestBody: string,
  secret: string
): boolean {
  if (!signatureHeader) {
    console.error('HMAC validation failed: Missing signature header')
    return false
  }

  try {
    const parts = signatureHeader.split(',')
    if (parts.length !== 2) {
      console.error('HMAC validation failed: Invalid signature format')
      return false
    }

    const timestampPart = parts[0].trim()
    const signaturePart = parts[1].trim()

    if (!timestampPart.startsWith('t=') || !signaturePart.startsWith('v0=')) {
      console.error('HMAC validation failed: Invalid signature components')
      return false
    }

    const timestamp = timestampPart.substring(2)
    const providedSignature = signaturePart.substring(3)

    const timestampInt = parseInt(timestamp, 10)
    if (isNaN(timestampInt)) {
      console.error('HMAC validation failed: Invalid timestamp')
      return false
    }

    const currentTimestamp = Math.floor(Date.now() / 1000)
    const toleranceSeconds = 1800

    if (currentTimestamp - timestampInt > toleranceSeconds) {
      console.error('HMAC validation failed: Request timestamp too old', {
        current: currentTimestamp,
        received: timestampInt,
        diff: currentTimestamp - timestampInt
      })
      return false
    }

    const message = `${timestamp}.${requestBody}`
    const hmac = crypto.createHmac('sha256', secret)
    hmac.update(message)
    const expectedSignature = hmac.digest('hex')

    const isValid = crypto.timingSafeEqual(
      Buffer.from(providedSignature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    )

    if (!isValid) {
      console.error('HMAC validation failed: Signature mismatch')
    }

    return isValid
  } catch (error) {
    console.error('HMAC validation error:', error)
    return false
  }
}

export function generateHMACSignature(requestBody: string, secret: string): string {
  const timestamp = Math.floor(Date.now() / 1000)
  const message = `${timestamp}.${requestBody}`
  const hmac = crypto.createHmac('sha256', secret)
  hmac.update(message)
  const signature = hmac.digest('hex')
  
  return `t=${timestamp},v0=${signature}`
}
