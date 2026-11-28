import { contextBridge, ipcRenderer } from 'electron'
import type { Data } from '../shared/types'
import { IPC } from '../shared/ipc'

const api = {
  load: (): Promise<Data | null> => ipcRenderer.invoke(IPC.load),
  save: (data: Data): Promise<void> => ipcRenderer.invoke(IPC.save, data),
  pickPhoto: (gavetaId: string): Promise<string | null> => ipcRenderer.invoke(IPC.pickPhoto, gavetaId),
}

export type Api = typeof api
contextBridge.exposeInMainWorld('api', api)
