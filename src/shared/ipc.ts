export const IPC = { load: 'data:load', save: 'data:save', pickPhoto: 'photo:pick' } as const

export const PHOTO_SCHEME = 'foto'

export const photoUrl = (name: string): string => `${PHOTO_SCHEME}://img/${name}`
