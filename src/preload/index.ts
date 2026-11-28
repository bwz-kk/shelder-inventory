import { contextBridge, ipcRenderer } from 'electron'
import type { Inventory } from '../shared/types'
import { IPC } from '../shared/ipc'

const api = {
  load: (): Promise<Inventory | null> => ipcRenderer.invoke(IPC.load),
  save: (inventory: Inventory): Promise<void> => ipcRenderer.invoke(IPC.save, inventory),
  pickPhoto: (drawerId: string): Promise<string | null> => ipcRenderer.invoke(IPC.pickPhoto, drawerId),
}

export type Api = typeof api
contextBridge.exposeInMainWorld('api', api)
