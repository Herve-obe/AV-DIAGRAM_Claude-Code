// Ouverture d'une page web dans le navigateur du système (lien vers la source d'une fiche d'équipement).
import { isTauri } from '@tauri-apps/api/core'

/** Ouvre une adresse HTTPS dans le navigateur du système. Toute autre adresse est ignorée. */
export async function openExternal(url: string): Promise<void> {
  if (!url.startsWith('https://')) return
  if (isTauri()) {
    const { openUrl } = await import('@tauri-apps/plugin-opener')
    await openUrl(url)
  } else window.open(url, '_blank', 'noopener')
}
