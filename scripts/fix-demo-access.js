/**
 * Fix demo owner email to a browser-valid address and print access map.
 * node scripts/fix-demo-access.js
 */
'use strict'
const fs = require('fs')
const path = require('path')
const { Client } = require('pg')

function loadEnv() {
  for (const line of fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 0) continue
    const k = t.slice(0, i).trim()
    let v = t.slice(i + 1).trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    process.env[k] = process.env[k] || v
  }
}

loadEnv()

const OLD = 'lili@studio-lili-bartz.local'
const NEW = 'lili@studiolilibartz.com'
const PASS = 'LiliDemo2026!'
const OWNER = '271350d9-10aa-4d3c-b126-e8e818035fcc'

async function main() {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  }

  // Update auth user email
  const res = await fetch(`${base}/auth/v1/admin/users/${OWNER}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ email: NEW, email_confirm: true, password: PASS }),
  })
  const body = await res.json()
  if (!res.ok) {
    console.error('AUTH_UPDATE_FAIL', res.status, body)
  } else {
    console.log('AUTH_EMAIL_OK', NEW)
  }

  // Ensure inventory bucket
  const br = await fetch(`${base}/storage/v1/bucket`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ id: 'inventory', name: 'inventory', public: true }),
  })
  const bj = await br.json().catch(() => ({}))
  console.log('BUCKET', br.status, bj?.name || bj?.message || bj?.error || 'ok')

  const db = new Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
  await db.connect()
  const b = await db.query(
    `select name, slug, onboarding_completed, enabled_modules from businesses where slug='studio-lili-bartz'`
  )
  console.log('BIZ', JSON.stringify(b.rows[0]))
  await db.end()

  console.log('')
  console.log('LOGIN_EMAIL=' + NEW)
  console.log('LOGIN_PASS=' + PASS)
  console.log('BOOK_PATH=/book/studio-lili-bartz')
  console.log('OWNER_PATHS=/login /dashboard /booking /crm /pos /inventory /settings')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
