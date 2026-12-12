import { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } from 'electron'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isHttpLink, type Inventory } from '../shared/types'
import { isNewerVersion, isOwnPhotoFile, migrate, photoFileName, referencedPhotos, type PhotoOwner } from '../shared/model'
import { IPC, PHOTO_SCHEME } from '../shared/ipc'

// Portable .exe: data lives beside the .exe. Dev / unpacked: Electron's userData folder.
const baseDir = process.env.PORTABLE_EXECUTABLE_DIR ?? app.getPath('userData')
const dataDir = join(baseDir, 'gavetas-dados')
const photoDir = join(dataDir, 'fotos')
const dataFile = join(dataDir, 'data.json')
mkdirSync(photoDir, { recursive: true })

protocol.registerSchemesAsPrivileged([{ scheme: PHOTO_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } }])

// Photo cleanup deletes files, so it runs only once a real inventory has loaded and no unreadable data.json is
// kept aside: after a fresh seed, an empty inventory would otherwise mark every photo as unused.
let cleanupAllowed = false
const hasCorruptFile = () => readdirSync(dataDir).some((f) => f.startsWith('data.corrompido-'))

ipcMain.handle(IPC.load, () => {
  if (!existsSync(dataFile)) {
    cleanupAllowed = !hasCorruptFile()
    return null
  }
  let raw: unknown
  let inventory: Inventory | null = null
  try {
    raw = JSON.parse(readFileSync(dataFile, 'utf8'))
    inventory = migrate(raw)
  } catch {}
  // From a newer app: leave data.json and every photo untouched, and let the window show the error.
  if (isNewerVersion(raw)) throw new Error('data.json é de uma versão mais nova do app. Use a versão mais recente.')
  if (!inventory) {
    // Unreadable or unrecognized: keep the file instead of letting the app overwrite it with a fresh seed.
    renameSync(dataFile, join(dataDir, `data.corrompido-${Date.now()}.json`))
    return null // cleanupAllowed stays false while the renamed file exists
  }
  cleanupAllowed = !hasCorruptFile()
  // Migrated: keep the original once per old version (data.v1-backup.json … data.v3-backup.json). The new shape reaches disk on the next save.
  if (inventory !== raw) {
    const backupFile = join(dataDir, `data.v${(raw as { version?: number }).version ?? 1}-backup.json`)
    if (!existsSync(backupFile)) copyFileSync(dataFile, backupFile)
  }
  return inventory
})

ipcMain.handle(IPC.save, (_e, inventory: unknown) => {
  const { units, projects } = (inventory ?? {}) as { units?: unknown; projects?: unknown }
  if (!inventory || typeof inventory !== 'object' || (inventory as { version?: unknown }).version !== 4 || !Array.isArray(units) || !Array.isArray(projects)) {
    throw new Error('invalid data')
  }
  const tmp = dataFile + '.tmp'
  writeFileSync(tmp, JSON.stringify(inventory, null, 2))
  renameSync(tmp, dataFile) // atomic replace: a crash mid-write never leaves a half file
  // Delete photos no drawer, item or project references (removed photo, deleted item/drawer/unit/project). Never fails the save.
  if (cleanupAllowed) try {
    const keep = referencedPhotos(units, projects)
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

ipcMain.handle(IPC.pickPhoto, async (e, owner: PhotoOwner, id: string) => {
  if (owner !== 'drawer' && owner !== 'item' && owner !== 'project') throw new Error('invalid owner')
  if (!/^[\w-]+$/.test(id)) throw new Error('invalid id')
  const win = BrowserWindow.fromWebContents(e.sender)!
  const res = await dialog.showOpenDialog(win, {
    title: { drawer: 'Escolher foto da gaveta', item: 'Escolher foto do item', project: 'Escolher foto do projeto' }[owner],
    properties: ['openFile'],
    filters: [{ name: 'Imagens', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'] }],
  })
  if (res.canceled || !res.filePaths[0]) return null
  for (const f of readdirSync(photoDir)) if (isOwnPhotoFile(owner, id, f)) unlinkSync(join(photoDir, f))
  const name = photoFileName(owner, id, extname(res.filePaths[0]).toLowerCase())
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
