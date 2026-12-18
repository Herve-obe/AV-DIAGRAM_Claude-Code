// Correction d'une fiche de la bibliothèque livrée : identité, caractéristiques et prises (une ligne
// par prise). La correction s'applique sur ce poste et s'exporte depuis « Fiches corrigées ».
// Les blocs déjà posés sur un schéma gardent leurs prises : la fiche sert aux blocs posés ensuite.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { create } from 'zustand'
import { LIBRARY_INDEX } from '../library'
import { DOMAIN_FAMILIES } from '../library/domains'
import { CONNECTORS } from '../model/connectors'
import {
  buildCorrection,
  isCorrectable,
  localDate,
  newPortId,
  sameTemplate,
  templateChanges,
} from '../model/libraryCorrections'
import { SIGNAL_FAMILIES, type SignalFamily } from '../model/signals'
import type { EquipmentFamily, EquipmentTemplate, Level, PortDef, PortDirection } from '../model/types'
import { useLibrary } from '../store/libraryStore'
import { Icon } from './Icon'
import { useDialog } from './useDialog'

const state = create<{ id: string | null }>(() => ({ id: null }))

/** Ouvre l'éditeur sur une fiche livrée (sans effet sur un bloc générique ou un modèle perso). */
export function editFiche(id: string) {
  const fiche = LIBRARY_INDEX.get(id)
  if (fiche && isCorrectable(fiche)) state.setState({ id })
}

const LEVELS: Level[] = ['mic', 'instrument', 'phono', 'line+4', 'line-10', 'speaker', 'none']
const DIRECTIONS: PortDirection[] = ['in', 'out', 'bidir']
const FAMILIES = [...new Set(Object.values(DOMAIN_FAMILIES).flat())]
const NUMBERS = ['powerW', 'weightKg', 'rackU', 'depthMm'] as const
type NumberField = (typeof NUMBERS)[number]

/** Champ vide : valeur non renseignée. Une saisie qui n'est pas un nombre reste NaN et sera refusée. */
const optNumber = (text: string) => (text.trim() === '' ? undefined : Number(text.replace(',', '.')))

export function FicheEditorDialog() {
  const id = state((s) => s.id)
  const shipped = id ? LIBRARY_INDEX.get(id) : undefined
  if (!id || !shipped) return null
  return <Editor key={id} shipped={shipped} onClose={() => state.setState({ id: null })} />
}

function Editor({ shipped, onClose }: { shipped: EquipmentTemplate; onClose: () => void }) {
  const { t } = useTranslation()
  const existing = useLibrary((s) => s.corrections.find((c) => c.id === shipped.id))
  const [draft, setDraft] = useState<EquipmentTemplate>(existing?.template ?? shipped)
  const [numbers, setNumbers] = useState<Record<NumberField, string>>(
    () => Object.fromEntries(NUMBERS.map((k) => [k, String(draft[k] ?? '')])) as Record<NumberField, string>,
  )
  const [note, setNote] = useState(existing?.note ?? '')
  const [errors, setErrors] = useState<string[]>([])
  // Ouvert au-dessus de « Fiches corrigées » : Échap ne ferme que l'éditeur
  const dialogRef = useDialog(true, onClose, { capture: true })

  const edited: EquipmentTemplate = useMemo(() => {
    const next = { ...draft, model: draft.model.trim(), manufacturer: draft.manufacturer?.trim() || undefined }
    for (const k of NUMBERS) {
      const value = optNumber(numbers[k])
      if (value === undefined) delete next[k]
      else next[k] = value
    }
    // Un champ vidé disparaît de la fiche au lieu d'y rester sans valeur
    next.ports = draft.ports.map(
      (p) =>
        Object.fromEntries(
          Object.entries({ ...p, name: p.name.trim(), format: p.format?.trim() || undefined }).filter(
            ([, value]) => value !== undefined,
          ),
        ) as unknown as PortDef,
    )
    if (next.manufacturer === undefined) delete next.manufacturer
    return next
  }, [draft, numbers])
  const changes = useMemo(() => templateChanges(shipped, edited), [shipped, edited])
  const changedPorts = new Set(
    changes.flatMap((c) => (c.kind === 'portChanged' ? [c.id] : c.kind === 'portAdded' ? [c.port.id] : [])),
  )
  const removed = changes.flatMap((c) => (c.kind === 'portRemoved' ? [c.port] : []))

  const patchPort = (portId: string, patch: Partial<PortDef>) =>
    setDraft((d) => ({ ...d, ports: d.ports.map((p) => (p.id === portId ? { ...p, ...patch } : p)) }))
  const addPort = () =>
    setDraft((d) => {
      // La nouvelle prise reprend le signal et le connecteur de la dernière : on en ajoute souvent une série
      const last = d.ports[d.ports.length - 1]
      const port: PortDef = {
        id: newPortId([...d.ports, ...shipped.ports]),
        name: t('ports.newName'),
        direction: last?.direction ?? 'in',
        signal: last?.signal ?? 'audioAnalog',
        connector: last?.connector ?? CONNECTORS[0].id,
        ...(last?.level ? { level: last.level } : {}),
      }
      return { ...d, ports: [...d.ports, port] }
    })
  /** Remet une prise supprimée à sa place d'origine, avant les prises ajoutées. */
  const restorePort = (port: PortDef) =>
    setDraft((d) => {
      const order = shipped.ports.map((p) => p.id)
      const rank = order.indexOf(port.id)
      const at = d.ports.findIndex((p) => order.indexOf(p.id) === -1 || order.indexOf(p.id) > rank)
      const ports = [...d.ports]
      ports.splice(at === -1 ? ports.length : at, 0, port)
      return { ...d, ports }
    })

  const save = () => {
    const problems: string[] = []
    if (edited.ports.some((p) => !p.name)) problems.push(t('fiche.error.portName'))
    if (NUMBERS.some((k) => edited[k] !== undefined && !(Number.isFinite(edited[k]) && edited[k]! >= 0)))
      problems.push(t('fiche.error.number'))
    if (!edited.model) problems.push(t('fiche.error.model'))
    if (!edited.ports.length && !edited.slots?.length) problems.push(t('fiche.error.noPort'))
    const { correction, errors: invalid } = buildCorrection(shipped, edited, note, localDate())
    if (problems.length || invalid.length) {
      setErrors(problems.length ? problems : [t('fiche.error.invalid'), ...invalid])
      return
    }
    // Revenue à la fiche livrée : il n'y a plus rien à corriger
    if (correction) useLibrary.getState().saveCorrection(correction)
    else if (existing) useLibrary.getState().removeCorrection(shipped.id)
    onClose()
  }
  const revert = () => {
    useLibrary.getState().removeCorrection(shipped.id)
    onClose()
  }

  const name = shipped.manufacturer ? `${shipped.manufacturer} ${shipped.model}` : shipped.model
  const unchanged = existing ? sameTemplate(existing.template, edited) && note.trim() === (existing.note ?? '') : false
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="dialog fiche-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fiche-title"
      >
        <header className="dialog-head">
          <h2 id="fiche-title">{t('fiche.title', { name })}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={t('settings.close')}>
            <Icon name="close" />
          </button>
        </header>
        <div className="dialog-body">
          <p className="dialog-hint">{t('fiche.hint')}</p>
          <div className="field-grid">
            <div className="field">
              <label htmlFor="fiche-manufacturer">{t('fiche.manufacturer')}</label>
              <input
                id="fiche-manufacturer"
                value={draft.manufacturer ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d, manufacturer: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="fiche-model">{t('fiche.model')}</label>
              <input
                id="fiche-model"
                value={draft.model}
                onChange={(e) => setDraft((d) => ({ ...d, model: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="fiche-family">{t('fiche.family')}</label>
              <select
                id="fiche-family"
                value={draft.family}
                disabled={draft.family === 'module'}
                onChange={(e) => setDraft((d) => ({ ...d, family: e.target.value as EquipmentFamily }))}
              >
                {FAMILIES.filter((f) => f !== 'module' || draft.family === 'module').map((f) => (
                  <option key={f} value={f}>
                    {t(`family.${f}`)}
                  </option>
                ))}
              </select>
            </div>
            {NUMBERS.map((k) => (
              <div className="field" key={k}>
                <label htmlFor={`fiche-${k}`}>{t(`fiche.${k}`)}</label>
                <input
                  id={`fiche-${k}`}
                  inputMode="decimal"
                  value={numbers[k]}
                  placeholder={t('fiche.unknown')}
                  onChange={(e) => setNumbers((n) => ({ ...n, [k]: e.target.value }))}
                />
              </div>
            ))}
          </div>

          <table className="fiche-ports">
            <thead>
              <tr>
                <th>{t('ports.name')}</th>
                <th>{t('ports.direction')}</th>
                <th>{t('ports.signal')}</th>
                <th>{t('ports.connector')}</th>
                <th>{t('ports.level')}</th>
                <th>{t('ports.phantom')}</th>
                <th>{t('fiche.channels')}</th>
                <th>{t('ports.format')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {draft.ports.map((p) => {
                const label = (key: string) => `${t(key)} : ${p.name}`
                return (
                  <tr key={p.id} className={changedPorts.has(p.id) ? 'is-changed' : undefined}>
                    <td>
                      <input
                        aria-label={label('ports.name')}
                        value={p.name}
                        onChange={(e) => patchPort(p.id, { name: e.target.value })}
                      />
                    </td>
                    <td>
                      <select
                        aria-label={label('ports.direction')}
                        value={p.direction}
                        onChange={(e) => patchPort(p.id, { direction: e.target.value as PortDirection })}
                      >
                        {DIRECTIONS.map((d) => (
                          <option key={d} value={d}>
                            {t(`direction.${d}`)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        aria-label={label('ports.signal')}
                        value={p.signal}
                        onChange={(e) => patchPort(p.id, { signal: e.target.value as SignalFamily })}
                      >
                        {SIGNAL_FAMILIES.map((s) => (
                          <option key={s} value={s}>
                            {t(`signal.${s}`)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        aria-label={label('ports.connector')}
                        value={p.connector}
                        onChange={(e) => patchPort(p.id, { connector: e.target.value })}
                      >
                        {CONNECTORS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      {p.signal === 'audioAnalog' || p.level ? (
                        <select
                          aria-label={label('ports.level')}
                          value={p.level ?? ''}
                          onChange={(e) =>
                            patchPort(p.id, { level: (e.target.value || undefined) as Level | undefined })
                          }
                        >
                          <option value="">{t('fiche.unknown')}</option>
                          {LEVELS.map((l) => (
                            <option key={l} value={l}>
                              {t(`level.${l}`)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="dim">{t('fiche.notApplicable')}</span>
                      )}
                    </td>
                    <td>
                      {p.signal === 'audioAnalog' || p.phantom ? (
                        <select
                          aria-label={label('ports.phantom')}
                          value={p.phantom ?? ''}
                          onChange={(e) =>
                            patchPort(p.id, { phantom: (e.target.value || undefined) as PortDef['phantom'] })
                          }
                        >
                          <option value="">{t('phantom.unknown')}</option>
                          <option value="required">{t('phantom.required')}</option>
                          <option value="supplied">{t('phantom.supplied')}</option>
                          <option value="none">{t('phantom.none')}</option>
                        </select>
                      ) : (
                        <span className="dim">{t('fiche.notApplicable')}</span>
                      )}
                    </td>
                    <td>
                      <input
                        aria-label={label('fiche.channels')}
                        type="number"
                        min={1}
                        value={p.channels ?? ''}
                        onChange={(e) =>
                          patchPort(p.id, {
                            channels:
                              e.target.value === '' ? undefined : Math.max(1, Math.round(Number(e.target.value))),
                          })
                        }
                      />
                    </td>
                    <td>
                      <input
                        aria-label={label('ports.format')}
                        value={p.format ?? ''}
                        onChange={(e) => patchPort(p.id, { format: e.target.value })}
                      />
                    </td>
                    <td>
                      <button
                        className="icon-btn small"
                        onClick={() => setDraft((d) => ({ ...d, ports: d.ports.filter((x) => x.id !== p.id) }))}
                        aria-label={label('ports.remove')}
                        title={t('ports.remove')}
                      >
                        <Icon name="trash" size={13} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div className="fiche-add">
            <button className="btn" onClick={addPort}>
              <Icon name="plus" size={14} />
              {t('ports.add')}
            </button>
            <span className="dim" aria-live="polite">
              {t('fiche.changes', { count: changes.length })}
            </span>
          </div>
          {removed.length > 0 && (
            <ul className="fiche-removed">
              {removed.map((p) => (
                <li key={p.id}>
                  {t('fiche.removed', { name: p.name })}
                  <button className="link-btn" onClick={() => restorePort(p)}>
                    {t('fiche.restorePort')}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="field">
            <label htmlFor="fiche-note">{t('fiche.note')}</label>
            <textarea
              id="fiche-note"
              rows={3}
              value={note}
              placeholder={t('fiche.notePlaceholder')}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          {errors.length > 0 && (
            <ul className="generic-errors" role="alert">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </div>
        <footer className="dialog-foot">
          {existing && (
            <button className="btn btn-danger" onClick={revert}>
              {t('fiche.revert')}
            </button>
          )}
          <button className="btn" onClick={onClose}>
            {t('generic.cancel')}
          </button>
          <button className="btn btn-primary" onClick={save} disabled={existing ? unchanged : changes.length === 0}>
            {t('fiche.save')}
          </button>
        </footer>
      </div>
    </div>
  )
}
