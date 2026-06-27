import nodemailer from 'nodemailer'

function createTransporter() {
  const port = Number(process.env.SMTP_PORT ?? 587)
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  })
}

export async function sendOtpEmail(to: string, code: string): Promise<void> {
  if (!process.env.SMTP_HOST) {
    console.warn('[email] SMTP not configured — OTP code:', code)
    return
  }
  await createTransporter().sendMail({
    from: `"Ibos Volley Admin" <${process.env.SMTP_USER}>`,
    to,
    subject: 'Code de connexion — Ibos Volley Admin',
    html: `<p>Votre code de connexion : <strong style="font-size:24px">${code}</strong></p><p>Valable 10 minutes.</p>`,
  })
}

export async function sendContactEmail(opts: {
  firstname: string
  lastname: string
  email: string
  phone?: string
  subject: string
  message: string
  team?: string
}): Promise<void> {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    throw new Error('SMTP non configuré')
  }
  const dest = process.env.CONTACT_EMAIL ?? process.env.SMTP_USER
  const row = (label: string, value: string) => `
    <tr>
      <td style="padding:10px 16px;background:#f8fafc;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;white-space:nowrap;width:1%">${label}</td>
      <td style="padding:10px 16px;background:#ffffff;border-bottom:1px solid #e2e8f0;color:#1e293b;font-size:14px">${value}</td>
    </tr>`
  await createTransporter().sendMail({
    from: `"Ibos Volley" <${process.env.SMTP_USER}>`,
    to: dest,
    replyTo: `"${opts.firstname} ${opts.lastname}" <${opts.email}>`,
    subject: `✉️ [Ibos Volley] ${opts.subject}`,
    html: `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 16px">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#1e3a6e 0%,#2563eb 100%);padding:32px 36px;border-radius:12px 12px 0 0">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <div style="color:#93c5fd;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;margin-bottom:6px">Nouveau message reçu</div>
                  <div style="color:#ffffff;font-size:22px;font-weight:700;line-height:1.2">Formulaire de contact</div>
                  <div style="color:#bfdbfe;font-size:14px;margin-top:4px">Ibos Volley — ibosvolley.fr</div>
                </td>
                <td align="right" style="padding-left:16px">
                  <div style="background:rgba(255,255,255,.15);border-radius:50%;width:56px;height:56px;display:flex;align-items:center;justify-content:center;font-size:28px;line-height:56px;text-align:center">🏐</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="background:#ffffff;padding:0;border-left:1px solid #e2e8f0;border-right:1px solid #e2e8f0">

            <!-- Coordonnées -->
            <div style="padding:24px 36px 8px">
              <div style="font-size:11px;font-weight:700;color:#2563eb;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:12px">Coordonnées</div>
            </div>
            <table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e2e8f0">
              ${row('Prénom', opts.firstname)}
              ${row('Nom', opts.lastname)}
              ${row('Email', `<a href="mailto:${opts.email}" style="color:#2563eb;text-decoration:none">${opts.email}</a>`)}
              ${opts.phone ? row('Téléphone', `<a href="tel:${opts.phone}" style="color:#2563eb;text-decoration:none">${opts.phone}</a>`) : ''}
              ${opts.team ? row('Équipe', opts.team) : ''}
            </table>

            <!-- Sujet -->
            <div style="padding:24px 36px 8px">
              <div style="font-size:11px;font-weight:700;color:#2563eb;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:12px">Sujet</div>
              <div style="background:#f8fafc;border-left:3px solid #2563eb;padding:12px 16px;border-radius:0 6px 6px 0;color:#1e293b;font-size:15px;font-weight:600">${opts.subject}</div>
            </div>

            <!-- Message -->
            <div style="padding:16px 36px 32px">
              <div style="font-size:11px;font-weight:700;color:#2563eb;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:12px">Message</div>
              <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:20px;color:#374151;font-size:14px;line-height:1.7;white-space:pre-wrap">${opts.message}</div>
            </div>

          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#1e293b;padding:20px 36px;border-radius:0 0 12px 12px">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <div style="color:#94a3b8;font-size:12px">Ibos Volley · Gymnase Pierre Comet · 12 Rue de la Halle · 65420 Ibos</div>
                  <div style="color:#64748b;font-size:11px;margin-top:4px">Répondez directement à cet email pour contacter ${opts.firstname} ${opts.lastname}</div>
                </td>
                <td align="right">
                  <div style="color:#475569;font-size:11px">${new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
  })
}
