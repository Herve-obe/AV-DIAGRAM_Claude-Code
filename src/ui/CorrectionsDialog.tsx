// « Fiches corrigées » : liste des corrections faites sur ce poste, avec leur écart par rapport à la
// fiche livrée, export dans un fichier (à transmettre pour mise à jour de la bibliothèque) et import.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { create } from 'zustand'
import { version } from '../../package.json'
import { LIBRARY_INDEX } from '../library'
import { notifyError, saveContent } from '../io/files'
import { pickFile } from '../io/pickFile'
import { connectorLabel } from '../model/connectors'
import {
  correctionsFile,
  isOutdated,
  localDate,
  parseCorrectionsFile,
  templateChanges,
  type FieldChange,
  type LibraryCorrection,
  type TemplateChange,
} from '../model/libraryCorrections'
import type { PortDef } from '../model/types'
import { useLibrary } from '../store/libraryStore'
import { useUi } from '../store/uiStore'
import { editFiche } from './FicheEditorDialog'
import { Icon } from './Icon'
import { useDialog } from './useDialog'

const state = create<{ open: boolean }>(() => ({ open: false }))
export const openCorrections = () => state.setState({ open: true })

type Translate = (key: string, options?: Record<string, unknown>) => string

/** Valeur d'un champ, dans les mots de l'interface quand il y en a. */
function valueLabel(field: string, value: unknown, t: Translate): string {
  if (value === undefined || value === '') return t('corrections.empty')
  if (typeof value !== 'string') return typeof value === 'number' ? String(value) : JSON.stringify(value)
  if (field === 'connector') return connectorLabel(value)
  if (['signal', 'direction', 'level', 'phantom', 'family'].includes(field)) return t(`${field}.${value}`)
  return value
}

const fieldLine = (c: FieldChange, t: Translate) =>
  t('corrections.change.field', {
    field: t(`corrections.field.${c.field}`, { defaultValue: c.field }),
    before: valueLabel(c.field, c.before, t),
    after: valueLabel(c.field, c.after, t),
  })

const portLabel = (p: PortDef, t: Translate) =>
  `${p.name} (${t(`direction.${p.direction}`)}, ${t(`signal.${p.signal}`)}, ${connectorLabel(p.connector)})`

/** Une modification, en clair. */
export function changeLines(change: TemplateChange, t: Translate): string[] {
  switch (change.kind) {
    case 'field':
      return [fieldLine(change, t)]
    case 'portAdded':
      return [t('corrections.change.portAdded', { port: portLabel(change.port, t) })]
    case 'portRemoved':
      return [t('corrections.change.portRemoved', { port: portLabel(change.port, t) })]
    case 'portChanged':
      return change.fields.map((f) => t('corrections.change.port', { name: change.name, change: fieldLine(f, t) }))
    case 'portsReordered':
      return [t('corrections.change.reordered')]
  }
}

export function CorrectionsDialog() {
  const open = state((s) => s.open)
  if (!open) return null
  return <Corrections onClose={() => state.setState({ open: false })} />
}

function Corrections({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const corrections = useLibrary((s) => s.corrections)
  const expert = useUi((s) => s.mode) === 'expert'
  const [message, setMessage] = useState('')
  const dialogRef = useDialog(true, onClose)
  const sorted = [...corrections].sort((a, b) => name(a).localeCompare(name(b)))

  const exportAll = async () => {
    const date = localDate()
    const content = JSON.stringify(correctionsFile(corrections, version, date), null, 2) + '\n'
    try {
      const saved = await saveContent(`AV-Diagram_corrections-bibliotheque_${date}.json`, content, 'application/json')
      if (saved) setMessage(t('corrections.exported', { count: corrections.length }))
    } catch {
      await notifyError(t('corrections.error.write'))
    }
  }
  const importFile = async () => {
    try {
      const file = await pickFile(['json'])
      if (!file) return
      const parsed = parseCorrectionsFile(new TextDecoder('utf-8').decode(file.data))
      const { added, ignored } = useLibrary.getState().importCorrections(parsed.corrections)
      setMessage(t('corrections.imported', { count: added, ignored: ignored + parsed.rejected }))
    } catch (e) {
      const code = e instanceof Error ? e.message : ''
      await notifyError(t(`corrections.error.${['large', 'version'].includes(code) ? code : 'format'}`))
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="dialog corrections-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="corrections-title"
      >
        <header className="dialog-head">
          <h2 id="corrections-title">
            {t('corrections.title')} <span className="count-chip">{corrections.length}</span>
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label={t('settings.close')}>
            <Icon name="close" />
          </button>
        </header>
        <div className="dialog-body">
          <p className="dialog-hint">{t('corrections.hint')}</p>
          {!expert && <p className="dialog-hint">{t('corrections.expertHint')}</p>}
          {sorted.length === 0 && <p className="empty">{t('corrections.none')}</p>}
          <ul className="corrections-list">
            {sorted.map((c) => {
              const changes = templateChanges(c.original, c.template)
              return (
                <li key={c.id}>
                  <div className="corrections-row">
                    <span className="corrections-name">{name(c)}</span>
                    <span className="dim">{c.date}</span>
                    <button className="btn" onClick={() => editFiche(c.id)}>
                      <Icon name="pencil" size={13} />
                      {t('corrections.edit')}
                    </button>
                    <button className="btn btn-danger" onClick={() => useLibrary.getState().removeCorrection(c.id)}>
                      {t('fiche.revert')}
                    </button>
                  </div>
                  {isOutdated(c, LIBRARY_INDEX.get(c.id)) && (
                    <p className="corrections-warning">{t('corrections.outdated')}</p>
                  )}
                  {c.note && <p className="corrections-note">{c.note}</p>}
                  <details>
                    <summary>{t('fiche.changes', { count: changes.length })}</summary>
                    <ul>
                      {changes
                        .flatMap((change) => changeLines(change, t))
                        .map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                    </ul>
                  </details>
                </li>
              )
            })}
          </ul>
          {message && (
            <p className="dialog-hint" role="status">
              {message}
            </p>
          )}
        </div>
        <footer className="dialog-foot">
          <button className="btn" onClick={() => void importFile()}>
            {t('corrections.import')}
          </button>
          <button className="btn btn-primary" disabled={!corrections.length} onClick={() => void exportAll()}>
            {t('corrections.export')}
          </button>
        </footer>
      </div>
    </div>
  )
}

function name(c: LibraryCorrection): string {
  const tpl = c.template
  return tpl.manufacturer ? `${tpl.manufacturer} ${tpl.model}` : tpl.model
}
