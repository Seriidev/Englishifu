import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function loadEnvFile(fileName) {
  const filePath = path.join(root, fileName)
  if (!fs.existsSync(filePath)) return
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq < 0) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) process.env[key] = value
  }
}

function quoteIdent(name) {
  return `"${String(name).replace(/"/g, '""')}"`
}

function runMigrate() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'scripts', 'db-migrate.mjs')], {
      cwd: root,
      stdio: 'inherit',
    })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error('db:migrate failed'))
    })
  })
}

loadEnvFile('.env')
loadEnvFile('.env.local')

const args = process.argv.slice(2)
const replace = args.includes('--replace')
const folderArg = args.find((arg) => !arg.startsWith('--'))

if (!folderArg) {
  console.error('Укажи папку копии: npm run db:restore -- data/backups/englishcore-...')
  process.exit(1)
}

const folder = path.resolve(root, folderArg)
const sqlPath = path.join(folder, 'englishcore.sql')
if (!fs.existsSync(sqlPath)) {
  console.error('В папке нет englishcore.sql:', folder)
  process.exit(1)
}

const sql = fs.readFileSync(sqlPath, 'utf8')
if (!sql.startsWith('-- englishcore-dump v1')) {
  console.error('Это не копия Englishcore:', sqlPath)
  process.exit(1)
}

const url =
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.DATABASE_URL

if (!url) {
  console.error('POSTGRES_URL is missing. Check frontend/.env')
  process.exit(1)
}

console.log('Создаю таблицы, если их ещё нет…')
await runMigrate()

const client = new pg.Client({
  connectionString: url,
  ssl: /localhost|127\.0\.0\.1|::1/.test(url) ? false : { rejectUnauthorized: false },
  options: '-c client_encoding=UTF8',
})
await client.connect()

let skipRestore = false
try {
  const existing = await client.query(`
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'app_users'
  `)
  if (existing.rows.length > 0) {
    const { rows } = await client.query('SELECT count(*)::int AS n FROM app_users')
    if (rows[0].n > 0 && !replace) {
      console.error(
        `В этой базе уже есть пользователи (${rows[0].n}). Восстановление их заменит.`,
      )
      console.error('Если это нужная копия, запусти ещё раз с --replace')
      skipRestore = true
      process.exitCode = 1
    }
  }

  if (!skipRestore) {
  const { rows: tables } = await client.query(`
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  `)
  const tableList = tables.map((row) => `public.${quoteIdent(row.tablename)}`).join(', ')

  await client.query('BEGIN')
  await client.query('SET session_replication_role = replica')
  if (tableList) {
    await client.query(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE`)
  }
  await client.query(sql)
  await client.query('SET session_replication_role = origin')
  await client.query('COMMIT')

  const uploadsFrom = path.join(folder, 'uploads')
  if (fs.existsSync(uploadsFrom)) {
    const uploadsTo = path.join(root, 'public', 'uploads')
    fs.mkdirSync(uploadsTo, { recursive: true })
    fs.cpSync(uploadsFrom, uploadsTo, { recursive: true })
    console.log('Файлы uploads скопированы.')
  }

  const { rows } = await client.query('SELECT count(*)::int AS n FROM app_users')
  console.log(`База восстановлена. Пользователей: ${rows[0].n}`)
  console.log('SESSION_SECRET на новом сервере должен совпадать со старым .env.')
  }
} catch (err) {
  try {
    await client.query('ROLLBACK')
  } catch {
    /* already closed */
  }
  console.error(err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  await client.end()
}
