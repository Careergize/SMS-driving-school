import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

export class SessionConfigurationError extends Error {
  constructor(message) {
    super(message)
    this.code = 'SMS_SESSION_CONFIGURATION'
  }
}

function sessionKey() {
  const secret = process.env.SMS_SESSION_SECRET
  if (!secret) {
    if (process.env.VERCEL) throw new SessionConfigurationError('Set SMS_SESSION_SECRET before enabling staff sign-in on Vercel.')
    return null
  }
  if (secret.length < 32) throw new SessionConfigurationError('SMS_SESSION_SECRET must contain at least 32 characters.')
  return createHash('sha256').update(secret).digest()
}

export function validateSessionConfiguration() {
  sessionKey()
}

export function sealSession(session) {
  const key = sessionKey()
  if (!key) return randomBytes(32).toString('hex')
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const body = Buffer.concat([cipher.update(JSON.stringify({
    apiToken: session.apiToken, username: session.username, expiry: session.expiry, role: session.role,
  }), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')
}

export function openSession(token, now = Date.now()) {
  if (!token || token.length > 3800) return undefined
  try {
    const key = sessionKey()
    if (!key) return undefined
    const data = Buffer.from(token, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12))
    decipher.setAuthTag(data.subarray(12, 28))
    const session = JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8'))
    if (typeof session.apiToken !== 'string' || !session.apiToken || typeof session.username !== 'string'
      || !Number.isFinite(session.expiry) || session.expiry <= now) return undefined
    return session
  } catch { return undefined }
}
