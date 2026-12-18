// Dossier d'enregistrement de ce poste (application de bureau) : dossier proposé par défaut pour
// Enregistrer et Ouvrir, et, si on le souhaite, copie automatique du projet en .avd à chaque modification.
import { create } from 'zustand'

const KEY = 'avd.saveFolder'

interface SaveFolderState {
  dir: string | null
  /** Copie automatique du projet ouvert dans le dossier */
  autoCopy: boolean
  /** Sauvegardes de sécurité tournantes (sous-dossier Sauvegardes) */
  backups: boolean
  /** Délai minimal entre deux sauvegardes, en minutes */
  backupEvery: number
  /** Nombre de sauvegardes gardées par projet (la plus ancienne est remplacée) */
  backupCount: number
  lastBackup: { at: string; path: string } | null
  /** Fichier de chaque projet dans le dossier (deux projets du même nom ne s'écrasent pas) */
  files: Record<string, string>
  /** Fichier .avd de chaque projet (chemin complet) : Ctrl+S y enregistre sans redemander */
  projectFiles: Record<string, string>
  setProjectFile: (projectId: string, path: string) => void
  /** Dernière copie réussie (ISO) ou message d'erreur, pour l'affichage */
  lastCopy: { at: string; path: string } | null
  lastError: string | null
  /** Projets enregistrés dans un fichier .avd pendant cette session (guide du mode débutant) */
  savedToFile: string[]
  markSavedToFile: (projectId: string) => void
  setDir: (dir: string | null) => void
  setAutoCopy: (on: boolean) => void
  setFile: (projectId: string, name: string) => void
  setCopyResult: (r: { at: string; path: string } | null, error?: string | null) => void
  setBackups: (patch: Partial<Pick<SaveFolderState, 'backups' | 'backupEvery' | 'backupCount'>>) => void
  setBackupResult: (r: { at: string; path: string } | null, error?: string | null) => void
}

type Stored = Pick<
  SaveFolderState,
  'dir' | 'autoCopy' | 'files' | 'projectFiles' | 'backups' | 'backupEvery' | 'backupCount'
>
const DEFAULTS = { backups: true, backupEvery: 5, backupCount: 10 }

function read(): Stored {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (v && typeof v === 'object') {
      return {
        dir: typeof v.dir === 'string' ? v.dir : null,
        autoCopy: v.autoCopy !== false,
        files: v.files ?? {},
        projectFiles: v.projectFiles ?? {},
        backups: v.backups !== false,
        backupEvery: Number(v.backupEvery) > 0 ? Number(v.backupEvery) : DEFAULTS.backupEvery,
        backupCount: Number(v.backupCount) > 0 ? Number(v.backupCount) : DEFAULTS.backupCount,
      }
    }
  } catch {
    // stockage indisponible
  }
  return { dir: null, autoCopy: true, files: {}, projectFiles: {}, ...DEFAULTS }
}

export const useSaveFolder = create<SaveFolderState>((set, get) => {
  const persist = () => {
    const { dir, autoCopy, files, projectFiles, backups, backupEvery, backupCount } = get()
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ dir, autoCopy, files, projectFiles, backups, backupEvery, backupCount }),
      )
    } catch {
      // stockage indisponible : le réglage vaut pour la session
    }
  }
  return {
    ...read(),
    lastCopy: null,
    lastBackup: null,
    lastError: null,
    savedToFile: [],
    markSavedToFile: (id) => {
      if (!get().savedToFile.includes(id)) set({ savedToFile: [...get().savedToFile, id] })
    },
    // Nouveau dossier : les noms de fichiers mémorisés ne valent plus
    setDir: (dir) => {
      set({ dir, files: {}, lastCopy: null, lastError: null })
      persist()
    },
    setAutoCopy: (autoCopy) => {
      set({ autoCopy })
      persist()
    },
    setProjectFile: (projectId, path) => {
      set({ projectFiles: { ...get().projectFiles, [projectId]: path } })
      persist()
    },
    setFile: (projectId, name) => {
      set({ files: { ...get().files, [projectId]: name } })
      persist()
    },
    setCopyResult: (lastCopy, error = null) => set({ lastCopy, lastError: error }),
    setBackups: (patch) => {
      set(patch)
      persist()
    },
    setBackupResult: (lastBackup, error = null) =>
      set(lastBackup ? { lastBackup, lastError: null } : { lastError: error }),
  }
})
