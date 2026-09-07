/**
 * SyncChain Serviços — seed Studio Lili Bartz (manicure solo)
 *
 * Pré-requisito: usuário já registrado no app.
 * Uso:
 *   node scripts/seed-studio-lili.js
 *   node scripts/seed-studio-lili.js --email=voce@email.com
 *   node scripts/seed-studio-lili.js --slug=studio-lili-bartz
 */

'use strict'

const { Client } = require('pg')
const fs = require('fs')
const path = require('path')

function loadEnv() {
  const envPath = path.join(__dirname, '..', '.env')
  if (!fs.existsSync(envPath)) return
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 0) continue
    const key = t.slice(0, i).trim()
    let val = t.slice(i + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
  }
}

function arg(name) {
  const prefix = `--${name}=`
  const hit = process.argv.find((a) => a.startsWith(prefix))
  return hit ? hit.slice(prefix.length) : null
}

loadEnv()

const DATABASE_URL = process.env.DATABASE_URL
if (!DATABASE_URL) {
  console.error('DATABASE_URL não definido. Copie .env.example → .env e preencha.')
  process.exit(1)
}

const TARGET_EMAIL = arg('email')
const TARGET_SLUG = arg('slug') || 'studio-lili-bartz'
const BIZ_NAME = 'Studio Lili Bartz'
const SEED_TAG = '[seed-demo]'
const ALIAS_SLUGS = ['studio-lili-bartz', 'luna-unhas', 'studio-luna', 'lili-bartz']

async function main() {
  const db = new Client({
    connectionString: DATABASE_URL,
    ssl: DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
  })
  await db.connect()

  try {
    let business
    if (TARGET_EMAIL) {
      const r = await db.query(
        `select b.*
         from public.businesses b
         join auth.users u on u.id = b.owner_id
         where lower(u.email) = lower($1)
         order by b.created_at asc
         limit 1`,
        [TARGET_EMAIL]
      )
      business = r.rows[0]
      if (!business) {
        throw new Error(`Nenhum negócio para o e-mail ${TARGET_EMAIL}. Registre-se antes.`)
      }
    } else {
      const bySlug = await db.query(
        `select * from public.businesses where slug = any($1::text[])
         order by case slug when $2 then 0 else 1 end limit 1`,
        [ALIAS_SLUGS, TARGET_SLUG]
      )
      business = bySlug.rows[0]
      if (!business) {
        const first = await db.query(
          `select * from public.businesses order by created_at asc limit 1`
        )
        business = first.rows[0]
      }
      if (!business) {
        throw new Error(
          'Nenhum negócio no banco. Abra o app, registre Studio Lili Bartz e rode de novo.'
        )
      }
    }

    const bizId = business.id
    console.log(`→ Negócio alvo: ${business.name} (${business.slug}) id=${bizId}`)

    await db.query(
      `update public.businesses set
         name = $2,
         slug = $3,
         type = 'salon',
         timezone = 'America/Sao_Paulo',
         currency = 'BRL',
         brand_color = '#0a4a5a',
         notification_language = 'pt',
         onboarding_completed = true,
         enabled_modules = array['bookings','crm','pos','inventory','notifications']::text[],
         updated_at = now()
       where id = $1`,
      [bizId, BIZ_NAME, TARGET_SLUG]
    )
    console.log(`✓ ${BIZ_NAME} · manicure solo · slug ${TARGET_SLUG}`)

    await db.query(
      `insert into public.business_hours (business_id, day_of_week, is_open, open_time, close_time)
       select $1::uuid, d::smallint, (d between 2 and 6), '09:00', '18:00'
       from generate_series(0, 6) as d
       on conflict (business_id, day_of_week) do update set
         is_open = excluded.is_open,
         open_time = excluded.open_time,
         close_time = excluded.close_time`,
      [bizId]
    )

    async function upsertEmployee(name, role) {
      const found = await db.query(
        `select id from public.employees where business_id = $1 and name = $2 limit 1`,
        [bizId, name]
      )
      if (found.rows[0]) {
        await db.query(
          `update public.employees set role = $2, is_active = true where id = $1`,
          [found.rows[0].id, role]
        )
        return found.rows[0].id
      }
      const ins = await db.query(
        `insert into public.employees (business_id, name, role, is_active)
         values ($1, $2, $3, true) returning id`,
        [bizId, name, role]
      )
      return ins.rows[0].id
    }

    const liliId = await upsertEmployee('Lili', 'owner')
    await db.query(
      `update public.employees set is_active = false
       where business_id = $1 and name <> 'Lili'`,
      [bizId]
    )
    console.log('✓ Profissional solo: Lili')

    async function upsertService(name, price, duration, category) {
      const found = await db.query(
        `select id from public.services where business_id = $1 and name = $2 limit 1`,
        [bizId, name]
      )
      if (found.rows[0]) {
        await db.query(
          `update public.services set price = $2, duration_min = $3, category = $4, is_active = true where id = $1`,
          [found.rows[0].id, price, duration, category]
        )
        return found.rows[0].id
      }
      const ins = await db.query(
        `insert into public.services (business_id, name, price, duration_min, category, is_active)
         values ($1, $2, $3, $4, $5, true) returning id`,
        [bizId, name, price, duration, category]
      )
      return ins.rows[0].id
    }

    await db.query(
      `update public.services set is_active = false
       where business_id = $1 and name not in ('Manicure', 'Pedicure', 'Blindagem em gel')`,
      [bizId]
    )

    const manicureId = await upsertService('Manicure', 55, 45, 'Unhas')
    const pedicureId = await upsertService('Pedicure', 70, 50, 'Unhas')
    const gelId = await upsertService('Blindagem em gel', 90, 60, 'Unhas')
    console.log('✓ Serviços: Manicure R$55 · Pedicure R$70 · Blindagem R$90')

    const phone = '11988880001'
    let clientId
    const clientFound = await db.query(
      `select id from public.clients where business_id = $1 and phone = $2 limit 1`,
      [bizId, phone]
    )
    if (clientFound.rows[0]) {
      clientId = clientFound.rows[0].id
      await db.query(
        `update public.clients set
           name = 'Mariana Silva',
           whatsapp_number = $2,
           notes = 'prefere rosa nude · unha curta',
           tags = array['VIP','recorrente']::text[]
         where id = $1`,
        [clientId, phone]
      )
    } else {
      const ins = await db.query(
        `insert into public.clients (business_id, name, phone, whatsapp_number, notes, tags)
         values ($1, 'Mariana Silva', $2, $2, 'prefere rosa nude · unha curta', array['VIP','recorrente']::text[])
         returning id`,
        [bizId, phone]
      )
      clientId = ins.rows[0].id
    }
    console.log('✓ Cliente demo: Mariana Silva')

    const prodName = 'Esmalte Lili Nude 9ml'
    const prodFound = await db.query(
      `select id from public.inventory_items where business_id = $1 and (name = $2 or sku = 'ESM-LILI-9') limit 1`,
      [bizId, prodName]
    )
    if (prodFound.rows[0]) {
      await db.query(
        `update public.inventory_items set
           name = $2, quantity = 8, sell_price = 28, cost_price = 12, category = 'Esmaltes', unit = 'pcs',
           sku = 'ESM-LILI-9', low_stock_threshold = 2, updated_at = now()
         where id = $1`,
        [prodFound.rows[0].id, prodName]
      )
    } else {
      await db.query(
        `insert into public.inventory_items
           (business_id, name, sku, category, unit, quantity, low_stock_threshold, cost_price, sell_price)
         values ($1, $2, 'ESM-LILI-9', 'Esmaltes', 'pcs', 8, 2, 12, 28)`,
        [bizId, prodName]
      )
    }
    await db.query(
      `update public.inventory_items set quantity = 0
       where business_id = $1 and (name like 'Leave-in%' or name like 'Esmalte Luna%')`,
      [bizId]
    )
    console.log(`✓ Estoque: ${prodName}`)

    await db.query(
      `delete from public.transactions where business_id = $1 and receipt_number like 'SEED-%'`,
      [bizId]
    )
    await db.query(
      `delete from public.appointments where business_id = $1 and notes = $2`,
      [bizId, SEED_TAG]
    )

    const pastStart = await db.query(
      `select ((timezone('America/Sao_Paulo', now())::date - 14) + time '14:00')
              at time zone 'America/Sao_Paulo' as starts_at`
    )
    const pastStarts = pastStart.rows[0].starts_at
    const pastEnds = new Date(new Date(pastStarts).getTime() + 45 * 60 * 1000)
    const pastAppt = await db.query(
      `insert into public.appointments
         (business_id, client_id, employee_id, service_id, starts_at, ends_at, status, price, notes, source)
       values ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::timestamptz, $6::timestamptz, 'completed', 55, $7, 'manual')
       returning id`,
      [bizId, clientId, liliId, manicureId, pastStarts, pastEnds, SEED_TAG]
    )
    await db.query(
      `insert into public.transactions
         (business_id, appointment_id, client_id, employee_id, amount, payment_method, status, items, receipt_number)
       values ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 55, 'transfer', 'completed', $5::jsonb, $6)`,
      [
        bizId,
        pastAppt.rows[0].id,
        clientId,
        liliId,
        JSON.stringify([{ type: 'service', name: 'Manicure', price: 55, qty: 1, seed: 'seed-demo' }]),
        `SEED-PAST-${Date.now()}`,
      ]
    )

    const todayAppt = await db.query(
      `insert into public.appointments
         (business_id, client_id, employee_id, service_id, starts_at, ends_at, status, price, notes, source)
       values (
         $1::uuid, $2::uuid, $3::uuid, $4::uuid,
         ((timezone('America/Sao_Paulo', now())::date) + time '15:00') at time zone 'America/Sao_Paulo',
         ((timezone('America/Sao_Paulo', now())::date) + time '16:00') at time zone 'America/Sao_Paulo',
         'confirmed', 90, $5, 'online'
       )
       returning id, starts_at`,
      [bizId, clientId, liliId, gelId, SEED_TAG]
    )
    console.log(`✓ Agenda hoje: Mariana · Blindagem @ 15:00 SP`)
    console.log(`  Booking: /book/${TARGET_SLUG}`)
    void pedicureId
    void todayAppt

    console.log('')
    console.log(`Demo ${BIZ_NAME} pronta.`)
  } finally {
    await db.end()
  }
}

main().catch((err) => {
  console.error('Seed falhou:', err.message || err)
  process.exit(1)
})
