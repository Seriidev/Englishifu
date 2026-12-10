import fs from 'node:fs'
import path from 'node:path'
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

loadEnvFile('.env')
loadEnvFile('.env.local')

function quoteIdent(name) {
  return `"${String(name).replace(/"/g, '""')}"`
}

function pad(n) {
  return String(n).padStart(2, '0')
}

function stamp() {
  const d = new Date()
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

function copyDir(from, to) {
  if (!fs.existsSync(from)) return false
  fs.cpSync(from, to, { recursive: true })
  return true
}

const url =
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.DATABASE_URL

if (!url) {
  console.error('POSTGRES_URL is missing. Check frontend/.env')
  process.exit(1)
}

const client = new pg.Client({
  connectionString: url,
  ssl: /localhost|127\.0\.0\.1|::1/.test(url) ? false : { rejectUnauthorized: false },
  options: '-c client_encoding=UTF8',
})

await client.connect()

const folder = path.join(root, 'data', 'backups', `englishcore-${stamp()}`)
fs.mkdirSync(folder, { recursive: true })

try {
  const encoding = await client.query('SHOW server_encoding')
  const { rows: tables } = await client.query(`
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  `)

  const lines = [
    '-- englishcore-dump v1',
    `-- created: ${new Date().toISOString()}`,
    `-- source-encoding: ${encoding.rows[0].server_encoding}`,
    '-- Data only. Restore with: npm run db:restore -- <this-folder>',
    '',
  ]

  let inserts = 0
  for (const { tablename } of tables) {
    const rel = `public.${quoteIdent(tablename)}`
    const { rows: cols } = await client.query(
      `
        SELECT attname AS name, format_type(atttypid, atttypmod) AS type
        FROM pg_attribute
        WHERE attrelid = $1::regclass
          AND attnum > 0
          AND NOT attisdropped
        ORDER BY attnum
      `,
      [rel],
    )
    if (cols.length === 0) continue
    for (const col of cols) {
      if (!/^[\w\s.[\]"(),]+$/.test(col.type)) {
        throw new Error(`Refusing to dump column ${tablename}.${col.name}: unexpected type ${col.type}`)
      }
    }

    const colList = cols.map((col) => quoteIdent(col.name)).join(', ')
    const valueExpr = cols
      .map((col) => {
        const ident = quoteIdent(col.name)
        return `CASE WHEN t.${ident} IS NULL THEN 'NULL' ELSE quote_literal(t.${ident}::text) || '::${col.type}' END`
      })
      .join(` || ', ' || `)

    const dumped = await client.query(`
      SELECT 'INSERT INTO ${rel} (${colList}) VALUES (' || ${valueExpr} || ');' AS stmt
      FROM ${rel} AS t
    `)
    lines.push(`-- ${tablename}: ${dumped.rows.length}`)
    for (const row of dumped.rows) lines.push(row.stmt)
    lines.push('')
    inserts += dumped.rows.length
    console.log(`[backup] ${tablename}: ${dumped.rows.length}`)
  }

  const { rows: sequences } = await client.query(`
    SELECT
      s.relname AS sequence,
      t.relname AS table_name,
      a.attname AS column_name
    FROM pg_class s
    JOIN pg_namespace n ON n.oid = s.relnamespace
    JOIN pg_depend d ON d.objid = s.oid AND d.deptype = 'a'
    JOIN pg_class t ON t.oid = d.refobjid
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = d.refobjsubid AND NOT a.attisdropped
    WHERE s.relkind = 'S' AND n.nspname = 'public'
  `)

  for (const seq of sequences) {
    const { rows } = await client.query(
      `SELECT MAX(${quoteIdent(seq.column_name)}) AS max FROM public.${quoteIdent(seq.table_name)}`,
    )
    const max = rows[0]?.max
    const seqName = `public.${quoteIdent(seq.sequence)}`.replace(/'/g, "''")
    if (max == null) {
      lines.push(`SELECT setval('${seqName}', 1, false);`)
    } else if (/^\d+$/.test(String(max))) {
      lines.push(`SELECT setval('${seqName}', ${max}, true);`)
    }
  }
  lines.push('')

  const sqlPath = path.join(folder, 'englishcore.sql')
  fs.writeFileSync(sqlPath, lines.join('\n'), 'utf8')

  const uploadsFrom = path.join(root, 'public', 'uploads')
  const uploadsCopied = copyDir(uploadsFrom, path.join(folder, 'uploads'))

  const readme = `Englishcore — копия базы для переноса на сервер
Создана: ${new Date().toISOString()}
Строк данных: ${inserts}
Файлы (аватары, PDF, сертификаты): ${uploadsCopied ? 'папка uploads' : 'нет'}

На новом сервере:
1. Поставь проект и скопируй эту папку на него.
2. В frontend/.env поставь POSTGRES_URL нового сервера.
3. SESSION_SECRET скопируй тот же, что в старом frontend/.env.
   Если секрет другой, аккаунты останутся, но всем нужно войти заново.
4. В папке frontend выполни:
   npm run db:restore -- ${path.basename(folder)}
   Если база на сервере уже не пустая:
   npm run db:restore -- ${path.basename(folder)} --replace

Папку data/pg с этого компьютера на Linux-сервер не копируй.
Переносится этот SQL-файл и uploads.
`
  fs.writeFileSync(path.join(folder, 'README.txt'), readme, 'utf8')

  console.log('')
  console.log('Копия готова:', folder)
  console.log('Строк данных:', inserts)
  console.log('Когда купишь сервер, перенеси эту папку и выполни npm run db:restore.')
} finally {
  await client.end()
}
