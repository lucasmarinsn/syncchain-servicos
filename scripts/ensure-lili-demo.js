/**
 * One-shot: ensure Studio Lili Bartz business exists for a given owner UUID, then seed.
 * Usage: node scripts/ensure-lili-demo.js <owner_uuid> <email>
 */
'use strict'

const { Client } = require('pg')
const { spawnSync } = require('child_process')
const fs = require('fs')
const path = require('path')

function loadEnv() {
  const envPath = path.join(__dirname, '..', '.env')
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 0) continue
    const k = t.slice(0, i).trim()
    let v = t.slice(i + 1).trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    if (!process.env[k]) process.env[k] = v
  }
}

loadEnv()

const ownerId = process.argv[2]
const email = process.argv[3] || 'lili@studio-lili-bartz.local'
if (!ownerId) {
  console.error('Usage: node scripts/ensure-lili-demo.js <owner_uuid> [email]')
  process.exit(1)
}

async function main() {
  const db = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  })
  await db.connect()
  try {
    let b = await db.query('select id, slug from businesses where owner_id = $1', [ownerId])
    if (!b.rows[0]) {
      b = await db.query(
        `insert into businesses (
           owner_id, name, slug, type, timezone, currency, brand_color,
           notification_language, onboarding_completed, enabled_modules
         ) values (
           $1, 'Studio Lili Bartz', 'studio-lili-bartz', 'salon',
           'America/Sao_Paulo', 'BRL', '#0a4a5a', 'pt', true,
           array['bookings','crm','pos','inventory','notifications']
         ) returning id, slug`,
        [ownerId]
      )
      console.log('BIZ_CREATED', b.rows[0].id)
      await db.query(
        `insert into employees (business_id, name, role, is_active)
         values ($1, 'Lili', 'owner', true)
         on conflict do nothing`,
        [b.rows[0].id]
      ).catch(() =>
        db.query(
          `insert into employees (business_id, name, role, is_active) values ($1, 'Lili', 'owner', true)`,
          [b.rows[0].id]
        )
      )
    } else {
      await db.query(
        `update businesses set
           name = 'Studio Lili Bartz',
           slug = 'studio-lili-bartz',
           onboarding_completed = true,
           timezone = 'America/Sao_Paulo',
           currency = 'BRL',
           brand_color = '#0a4a5a',
           notification_language = 'pt'
         where id = $1`,
        [b.rows[0].id]
      )
      console.log('BIZ_UPDATED', b.rows[0].id)
    }
  } finally {
    await db.end()
  }

  const seed = spawnSync(process.execPath, [path.join(__dirname, 'seed-studio-lili.js'), `--email=${email}`], {
    stdio: 'inherit',
    env: process.env,
  })
  process.exit(seed.status || 0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
