import nodemailer from 'nodemailer'
import type { Config } from '../config'

export interface MailMessage {
  to: string
  subject: string
  text: string
  html: string
  fromName?: string
  replyTo?: string
}

/** Sends transactional emails. Falls back to a no-op when SMTP is unconfigured or in test mode. */
export interface Mailer {
  readonly enabled: boolean
  send(msg: MailMessage): Promise<void>
}

export function createMailer(config: Config): Mailer {
  if (!config.smtpEnabled) {
    return {
      enabled: false,
      async send() {},
    }
  }

  // Fresh connection per send with strict timeouts so serverless Cloud Run never stalls on frozen idle sockets.
  const transporter = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_PORT === 465,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    auth: {
      user: config.SMTP_USER,
      pass: config.SMTP_PASS,
    },
  })

  return {
    enabled: true,
    async send(msg) {
      await transporter.sendMail({
        from: msg.fromName ? { name: msg.fromName, address: config.emailFrom } : config.emailFrom,
        to: msg.to,
        replyTo: msg.replyTo || undefined,
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      })
    },
  }
}
