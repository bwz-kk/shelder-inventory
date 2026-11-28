import { contextBridge, ipcRenderer } from 'electron'
import type { Data } from '../shared/types'

const api = {
  load: (): Promise<Data | null> => ipcRenderer.invoke('data:load'),
  save: (data: Data): Promise<void> => ipcRenderer.invoke('data:save', data),
  pickPhoto: (gavetaId: string): Promise<string | null> => ipcRenderer.invoke('photo:pick', gavetaId),
}

export type Api = typeof api
contextBridge.exposeInMainWorld('api', api)
