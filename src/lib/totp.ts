import * as OTPAuth from 'otpauth'
import QRCode from 'qrcode'

export function generateTotpSecret(): string {
  const totp = new OTPAuth.TOTP({ issuer: 'OdosVolley Admin', label: 'admin', algorithm: 'SHA1', digits: 6, period: 30 })
  return totp.secret.base32
}

export async function generateQRCode(secret: string, username: string): Promise<string> {
  const totp = new OTPAuth.TOTP({
    issuer: 'OdosVolley Admin', label: username, algorithm: 'SHA1', digits: 6, period: 30,
    secret: OTPAuth.Secret.fromBase32(secret),
  })
  return QRCode.toDataURL(totp.toString())
}

export function verifyTotpToken(secret: string, token: string): boolean {
  const totp = new OTPAuth.TOTP({
    issuer: 'OdosVolley Admin', label: 'admin', algorithm: 'SHA1', digits: 6, period: 30,
    secret: OTPAuth.Secret.fromBase32(secret),
  })
  return totp.validate({ token, window: 2 }) !== null
}
