import nodemailer from 'nodemailer'
import { loadEnv } from './env.js'

const env = loadEnv()

function getTransport () {
  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    const error = new Error('Email is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS.')
    error.code = 'EMAIL_NOT_CONFIGURED'
    throw error
  }

  return nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass
    }
  })
}

export async function sendMail ({ to, subject, text }) {
  const transporter = getTransport()
  await transporter.sendMail({
    from: env.smtpFrom || env.smtpUser,
    to,
    subject,
    text
  })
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
