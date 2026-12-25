import nodemailer from 'nodemailer'
import { loadEnv } from './env.js'

const env = loadEnv()

function senderAddress () {
  return env.smtpFrom || env.smtpUser
}

function senderEmail () {
  const from = senderAddress() || ''
  const match = from.match(/<([^>]+)>/)
  return (match ? match[1] : from).trim()
}

function notConfigured (message) {
  const error = new Error(message)
  error.code = 'EMAIL_NOT_CONFIGURED'
  return error
}

function getTransport () {
  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    throw notConfigured('Email is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS.')
  }

  return nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass
    }
  })
}

function smtpFailureMessage (error) {
  const timedOut = error?.code === 'ETIMEDOUT' ||
    error?.code === 'ESOCKET' ||
    error?.code === 'ECONNECTION' ||
    /timeout/i.test(error?.message || '')

  if (timedOut && process.env.RENDER) {
    return 'Connection timeout: Render free web services block SMTP ports 25, 465, and 587. Set BREVO_API_KEY, or upgrade this service to a paid plan.'
  }

  return error.message
}

async function sendViaBrevo ({ to, subject, text }) {
  if (!senderEmail()) {
    throw notConfigured('Email is not configured. Set SMTP_FROM or SMTP_USER.')
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': env.brevoApiKey
    },
    body: JSON.stringify({
      sender: { email: senderEmail(), name: 'Knows' },
      to: [{ email: to }],
      subject,
      textContent: text
    })
  })

  if (!response.ok) {
    const detail = await response.text()
    const error = new Error(`Brevo email failed (${response.status}): ${detail}`)
    error.code = 'EMAIL_SEND_FAILED'
    throw error
  }
}

async function sendViaSmtp ({ to, subject, text }) {
  try {
    const transporter = getTransport()
    await transporter.sendMail({
      from: senderAddress(),
      to,
      subject,
      text
    })
  } catch (error) {
    if (error.code === 'EMAIL_NOT_CONFIGURED') throw error
    const wrapped = new Error(smtpFailureMessage(error))
    wrapped.code = 'EMAIL_SEND_FAILED'
    throw wrapped
  }
}

export async function sendMail ({ to, subject, text }) {
  try {
    if (env.brevoApiKey) {
      await sendViaBrevo({ to, subject, text })
      return
    }

    await sendViaSmtp({ to, subject, text })
  } catch (error) {
    console.error('Failed to send email:', error.message)
    throw error
  }
}

export async function sendVerificationEmail (email, token) {
  const url = `${env.appUrl}/verify-email?token=${encodeURIComponent(token)}`
  await sendMail({
    to: email,
    subject: 'Verify your Knows email',
    text: `Verify your email by opening this link or pasting the token in the app:\n\n${url}\n\nToken: ${token}`
  })
}

export async function sendPasswordResetEmail (email, token) {
  const url = `${env.appUrl}/reset-password?token=${encodeURIComponent(token)}`
  await sendMail({
    to: email,
    subject: 'Reset your Knows password',
    text: `Reset your password by opening this link or pasting the token in the app:\n\n${url}\n\nToken: ${token}`
  })
}
