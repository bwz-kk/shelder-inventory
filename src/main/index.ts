import { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } from 'electron'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isHttpLink, type Inventory } from '../shared/types'
import { migrate } from '../shared/model'
import { IPC, PHOTO_SCHEME } from '../shared/ipc'

// Portable .exe: data lives beside the .exe. Dev / unpacked: Electron's userData folder.
const baseDir = process.env.PORTABLE_EXECUTABLE_DIR ?? app.getPath('userData')
const dataDir = join(baseDir, 'gavetas-dados')
const photoDir = join(dataDir, 'fotos')
const dataFile = join(dataDir, 'data.json')
const backupFile = join(dataDir, 'data.v1-backup.json')
mkdirSync(photoDir, { recursive: true })

protocol.registerSchemesAsPrivileged([{ scheme: PHOTO_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } }])

ipcMain.handle(IPC.load, () => {
  if (!existsSync(dataFile)) return null
  let raw: unknown
  let inventory: Inventory | null = null
  try {
    raw = JSON.parse(readFileSync(dataFile, 'utf8'))
    inventory = migrate(raw)
  } catch {}
  if (!inventory) {
    // Unreadable or unrecognized: keep the file instead of letting the app overwrite it with a fresh seed.
    renameSync(dataFile, join(dataDir, `data.corrompido-${Date.now()}.json`))
    return null
  }
  // Migrated: keep the original once. The new shape reaches disk on the next save.
  if (inventory !== raw && !existsSync(backupFile)) copyFileSync(dataFile, backupFile)
  return inventory
})

ipcMain.handle(IPC.save, (_e, inventory: unknown) => {
  const units = (inventory as { units?: unknown } | null)?.units
  if (!inventory || typeof inventory !== 'object' || (inventory as { version?: unknown }).version !== 2 || !Array.isArray(units)) {
    throw new Error('invalid data')
  }
  const tmp = dataFile + '.tmp'
  writeFileSync(tmp, JSON.stringify(inventory, null, 2))
  renameSync(tmp, dataFile) // atomic replace: a crash mid-write never leaves a half file
  // Delete photos no drawer references (removed photo, deleted drawer/unit). Never fails the save.
  try {
    const keep = new Set<unknown>()
    for (const u of units) {
      const drawers = (u as { drawers?: unknown } | null)?.drawers
      if (Array.isArray(drawers)) for (const d of drawers) keep.add((d as { photo?: unknown } | null)?.photo)
    }
    for (const f of readdirSync(photoDir)) {
      if (keep.has(f)) continue
      const p = join(photoDir, f) // readdir names are plain basenames, so p stays inside photoDir
      const s = statSync(p)
      // ponytail: 60s grace so a just-picked photo whose save hasn't arrived survives; track pending picks if saves can lag longer
      // max of all three: Windows CopyFile keeps the source's mtime, so mtime alone can look old.
      if (s.isFile() && Date.now() - Math.max(s.mtimeMs, s.ctimeMs, s.birthtimeMs) > 60_000) unlinkSync(p)
    }
  } catch (err) {
    console.error('photo cleanup failed', err)
  }
})

ipcMain.handle(IPC.pickPhoto, async (e, drawerId: string) => {
  if (!/^[\w-]+$/.test(drawerId)) throw new Error('invalid id')
  const win = BrowserWindow.fromWebContents(e.sender)!
  const res = await dialog.showOpenDialog(win, {
    title: 'Escolher foto da gaveta',
    properties: ['openFile'],
    filters: [{ name: 'Imagens', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'] }],
  })
  if (res.canceled || !res.filePaths[0]) return null
  const own = new RegExp(`^${drawerId.replace(/-/g, '\\-')}-\\d+(\\.\\w+)?$`)
  for (const f of readdirSync(photoDir)) if (own.test(f)) unlinkSync(join(photoDir, f))
  const name = `${drawerId}-${Date.now()}${extname(res.filePaths[0]).toLowerCase()}`
  copyFileSync(res.filePaths[0], join(photoDir, name))
  return name
})

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: 'Inventário de Gavetas Infinitas 2000',
    autoHideMenuBar: true,
    backgroundColor: '#4fc3f7',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  // Links in item notes (datasheets) open in the real browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isHttpLink(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadFile(join(__dirname, '../renderer/index.html'))
}

app.whenReady().then(() => {
  // foto://img/<file> serves only files from fotos/; basename blocks ../ traversal.
  protocol.handle(PHOTO_SCHEME, (req) => net.fetch(pathToFileURL(join(photoDir, basename(new URL(req.url).pathname))).toString()))
  createWindow()
})

app.on('window-all-closed', () => app.quit())
