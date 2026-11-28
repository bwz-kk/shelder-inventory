import { contextBridge, ipcRenderer } from 'electron'
import type { Inventory } from '../shared/types'
import type { PhotoOwner } from '../shared/model'
import { IPC } from '../shared/ipc'

const api = {
  load: (): Promise<Inventory | null> => ipcRenderer.invoke(IPC.load),
  save: (inventory: Inventory): Promise<void> => ipcRenderer.invoke(IPC.save, inventory),
  pickPhoto: (owner: PhotoOwner, id: string): Promise<string | null> => ipcRenderer.invoke(IPC.pickPhoto, owner, id),
}

export type Api = typeof api
contextBridge.exposeInMainWorld('api', api)
