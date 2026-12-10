import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { ensureLocalPostgres } from './local-postgres.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const port = 5173

function portInUse(target) {
  return new Promise((resolve) => {
    const server = net.createServer()
    server.once('error', () => resolve(true))
    server.once('listening', () => {
      server.close(() => resolve(false))
    })
    server.listen(target, '127.0.0.1')
  })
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
      else reject(new Error('Миграции не применились. Сайт не запущен.'))
    })
  })
}

function cloudflaredPath() {
  const name = process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared'
  return path.join(root, '.cache', name)
}

function runCommand(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'inherit', windowsHide: true })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`${cmd} завершился с кодом ${code}`))
    })
  })
}

async function ensureCloudflared() {
  const dest = cloudflaredPath()
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1_000_000) return dest
  if (process.platform !== 'win32') {
    throw new Error('Скачивание cloudflared настроено для Windows. Поставь cloudflared и запусти ещё раз.')
  }
  const arch = process.arch === 'arm64' ? 'arm64' : 'amd64'
  const url = `https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-${arch}.exe`
  const tmp = `${dest}.download`
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  console.log('Скачиваю туннель, чтобы сайт открывался из интернета…')
  await runCommand('curl.exe', [
    '-L',
    '--fail',
    '--silent',
    '--show-error',
    '--retry',
    '2',
    '--connect-timeout',
    '20',
    '-o',
    tmp,
    url,
  ])
  fs.renameSync(tmp, dest)
  return dest
}

if (await portInUse(port)) {
  console.error('Порт 5173 уже занят. Останови npm run dev в другом окне и запусти npm run home ещё раз.')
  process.exit(1)
}

console.log('Поднимаю базу на этом компьютере…')
await ensureLocalPostgres()
await runMigrate()

const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
const vite = spawn(process.execPath, [viteBin, '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: root,
  env: { ...process.env, HOME_SERVER: '1' },
  stdio: ['inherit', 'pipe', 'pipe'],
})

let tunnel = null
let tunnelStarting = false
let announced = false
let shuttingDown = false

function shutdown(code = 0) {
  if (shuttingDown) return
  shuttingDown = true
  if (tunnel && !tunnel.killed) tunnel.kill()
  if (vite && !vite.killed) vite.kill()
  setTimeout(() => process.exit(code), 300)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

function watchReady(stream) {
  let text = ''
  stream.on('data', (chunk) => {
    const piece = chunk.toString()
    process.stdout.write(piece)
    text += piece
    if (text.includes(`127.0.0.1:${port}`) && !tunnelStarting) {
      text = ''
      void startTunnel()
    }
  })
}

watchReady(vite.stdout)
watchReady(vite.stderr)

vite.on('exit', (code) => {
  if (!shuttingDown) {
    console.error('Сервер остановился.')
    shutdown(code || 1)
  }
})

async function startTunnel() {
  if (tunnelStarting || shuttingDown) return
  tunnelStarting = true
  let bin
  try {
    bin = await ensureCloudflared()
  } catch (err) {
    console.error(err instanceof Error ? err.message : err)
    console.error(`Сайт пока только на этом компьютере: http://127.0.0.1:${port}`)
    return
  }

  for (let attempt = 1; attempt <= 3 && !announced && !shuttingDown; attempt += 1) {
    const failed = await openTunnel(bin)
    if (announced || shuttingDown) return
    if (attempt < 3 && failed) {
      console.log('Туннель не открылся, пробую ещё раз через несколько секунд…')
      await new Promise((resolve) => setTimeout(resolve, 8000))
    }
  }
  if (!announced) {
    console.error(`Снаружи сайт сейчас не открывается. На этом компьютере: http://127.0.0.1:${port}`)
  }
}

function openTunnel(bin) {
  return new Promise((resolve) => {
    tunnel = spawn(bin, ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate'], {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })

    const onChunk = (chunk) => {
      const piece = chunk.toString()
      process.stdout.write(piece)
      const match = piece.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i)
      if (!match || announced) return
      announced = true
      const publicUrl = match[0]
      fs.mkdirSync(path.join(root, 'data'), { recursive: true })
      fs.writeFileSync(path.join(root, 'data', 'home-url.txt'), `${publicUrl}\n`, 'utf8')
      console.log('')
      console.log('Сайт открыт, пока этот компьютер включён и это окно не закрыто:')
      console.log(publicUrl)
      console.log('Адрес меняется после каждого перезапуска. База остаётся на диске.')
      console.log('Копия для будущего сервера: npm run db:backup')
      console.log('')
    }
    tunnel.stdout.on('data', onChunk)
    tunnel.stderr.on('data', onChunk)
    tunnel.on('exit', () => {
      if (!shuttingDown && !announced) {
        console.error('Туннель закрылся.')
      }
      resolve(!announced)
    })
  })
}
