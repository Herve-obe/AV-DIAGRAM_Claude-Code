import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { create } from 'zustand'
import { useEditing } from '../collab/useEditing'
import type { CadImport } from '../io/cad'
import { CAD_UNITS } from '../model/floorPlan'
import { readCad } from '../io/cadRead'
import { notifyError } from '../io/files'
import { cadText, pickFile } from '../io/pickFile'
import { addSheet } from '../model/project'
import { updateFloorPlan } from '../model/floorPlan'
import { useProject } from '../store/projectStore'
import { useUi } from '../store/uiStore'
import { openCadSynoptic } from './PdfImportDialog'
import { Icon } from './Icon'
import { useDialog } from './useDialog'
import { cancelDwg, convertDwg } from '../io/dwg'

interface State {
  file: { name: string; text: string } | null
  dwg: Uint8Array | null
  converting: boolean
  projectId: string
  sheetId: string
  unit: string
  result: CadImport | null
  busy: boolean
  error: string
  mode: 'background' | 'synoptic'
}
const state = create<State>(() => ({
  file: null,
  dwg: null,
  converting: false,
  projectId: '',
  sheetId: '',
  unit: '',
  result: null,
  busy: false,
  error: '',
  mode: 'background',
}))
let generation = 0
const close = () => {
  generation++
  if (state.getState().converting) void cancelDwg().catch(() => {})
  state.setState({ file: null, dwg: null, converting: false, result: null, busy: false })
}
async function analyse(unit: string) {
  const { file } = state.getState()
  if (!file || !unit) return
  const token = ++generation
  state.setState({ unit, busy: true, result: null, error: '' })
  try {
    const result = await readCad(file.text, file.name, Number(unit))
    if (generation === token) state.setState({ result, busy: false })
  } catch (e) {
    if (generation === token) state.setState({ busy: false, error: e instanceof Error ? e.message : 'invalid' })
  }
}
export async function startCadImport(t: (k: string) => string, mode?: 'background' | 'synoptic') {
  const projectId = useProject.getState().project.id,
    sheetId = useUi.getState().currentSheetId
  try {
    const file = await pickFile(['dxf', 'dwg'])
    if (!file) return
    if (useProject.getState().project.id !== projectId) return
    if (/\.dwg$/i.test(file.name)) {
      close()
      state.setState({
        file: { name: file.name, text: '' },
        dwg: file.data,
        converting: false,
        projectId,
        sheetId,
        unit: '',
        result: null,
        busy: false,
        error: '',
        mode: mode ?? (useUi.getState().view === 'plan' ? 'background' : 'synoptic'),
      })
      return
    }
    const text = cadText(file.data)
    if (useProject.getState().project.id !== projectId) return
    const code = Number(/\$INSUNITS\s+70\s+(\d+)/.exec(text)?.[1] ?? 0)
    const unit = CAD_UNITS.some((u) => u.code === code) ? String(code) : ''
    close()
    state.setState({
      file: { name: file.name, text },
      dwg: null,
      projectId,
      sheetId,
      unit,
      result: null,
      busy: false,
      error: '',
      mode: mode ?? (useUi.getState().view === 'plan' ? 'background' : 'synoptic'),
    })
    if (unit) void analyse(unit)
  } catch (e) {
    const code = e instanceof Error ? e.message : 'invalid'
    await notifyError(t(`cad.errors.${['large', 'binary', 'encoding'].includes(code) ? code : 'invalid'}`))
  }
}

export function CadImportDialog() {
  const { t } = useTranslation()
  const s = state()
  const editing = useEditing()
  const project = useProject((p) => p.project)
  const [target, setTarget] = useState('new')
  useEffect(() => {
    if (s.file && project.id !== s.projectId) close()
  }, [project.id, s.file, s.projectId])
  useEffect(() => {
    if (s.file) setTarget('new')
  }, [s.file])
  const dialogRef = useDialog<HTMLElement>(!!s.file, close)
  if (!s.file) return null
  const d = s.result?.drawing
  const convert = async () => {
    if (!s.dwg || !s.file || !editing.common) return
    const token = ++generation
    state.setState({ converting: true, error: '' })
    try {
      const bytes = await convertDwg(s.dwg, t('dwg.choose'), () => generation === token)
      if (generation !== token) return
      if (!bytes) {
        state.setState({ converting: false })
        return
      }
      const text = cadText(bytes),
        code = Number(/\$INSUNITS\s+70\s+(\d+)/.exec(text)?.[1] ?? 0),
        unit = CAD_UNITS.some((u) => u.code === code) ? String(code) : ''
      state.setState({ file: { name: s.file.name, text }, dwg: null, converting: false, unit })
      if (unit) void analyse(unit)
    } catch (e) {
      if (generation === token)
        state.setState({
          converting: false,
          error: `dwg:${typeof e === 'string' ? e : e instanceof Error ? e.message : 'conversion'}`,
        })
    }
  }
  const apply = async () => {
    if (!s.result || !editing.common || useProject.getState().project.id !== s.projectId) return
    if (s.mode === 'synoptic') {
      const { cadPage } = await import('../io/cad')
      openCadSynoptic(s.file!.name, s.result.drawing, cadPage(s.result))
      close()
      return
    }
    let p = useProject.getState().project,
      id = s.sheetId
    if (target === 'new') {
      const added = addSheet(p, s.file!.name.replace(/\.(dxf|dwg)$/i, '').slice(0, 80))
      p = added.project
      id = added.id
    }
    if (!p.sheets?.some((sh) => sh.id === id)) return
    p = updateFloorPlan(p, id, {
      width: s.result.drawing.width,
      height: s.result.drawing.height,
      background: s.result.drawing,
      hiddenLayers: s.result.hiddenLayers,
    })
    useProject.getState().replaceProject(p)
    useUi.getState().setSheet(id)
    useUi.getState().setView('plan')
    close()
  }
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section
        className="dialog cad-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cad-title"
      >
        <header className="dialog-head">
          <h2 id="cad-title">{t('cad.title', { name: s.file.name })}</h2>
          <button className="icon-btn" aria-label={t('settings.close')} onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        <div className="dialog-body">
          <div className="segmented">
            <button aria-pressed={s.mode === 'background'} onClick={() => state.setState({ mode: 'background' })}>
              {t('cad.background')}
            </button>
            <button aria-pressed={s.mode === 'synoptic'} onClick={() => state.setState({ mode: 'synoptic' })}>
              {t('cad.synoptic')}
            </button>
          </div>
          <p>{t('cad.hint')}</p>
          {s.dwg && (
            <div className="source-note">
              <p>{t('dwg.hint')}</p>
              <button className="btn" disabled={s.converting || !editing.common} onClick={convert}>
                {t(s.converting ? 'dwg.converting' : 'dwg.select')}
              </button>
              {s.converting && <p role="status">{t('dwg.wait')}</p>}
            </div>
          )}
          <div className="field-row">
            <div className="field">
              <label htmlFor="cad-unit">{t('cad.unit')}</label>
              <select
                id="cad-unit"
                value={s.unit}
                disabled={s.busy || s.converting || !!s.dwg}
                onChange={(e) => {
                  state.setState({ unit: e.target.value, result: null })
                  if (e.target.value) void analyse(e.target.value)
                }}
              >
                <option value="">{t('cad.chooseUnit')}</option>
                {CAD_UNITS.map((u) => (
                  <option key={u.code} value={u.code}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <span className="dim">
              {s.busy
                ? t('cad.reading')
                : d
                  ? `${d.width.toLocaleString(undefined, { maximumFractionDigits: 3 })} × ${d.height.toLocaleString(undefined, { maximumFractionDigits: 3 })} m`
                  : t('cad.unitsRequired')}
            </span>
          </div>
          {s.error && (
            <p role="alert" className="error-text">
              {s.error.startsWith('dwg:')
                ? t(
                    `dwg.errors.${['desktop', 'converter', 'not-approved', 'large', 'busy', 'timeout', 'cancelled', 'storage'].includes(s.error.slice(4)) ? s.error.slice(4) : 'conversion'}`,
                  )
                : t(
                    `cad.errors.${['large', 'binary', 'encoding', 'units', 'recursive', 'empty', 'timeout'].includes(s.error) ? s.error : 'invalid'}`,
                  )}
            </p>
          )}
          {s.result && (
            <>
              <svg
                className="cad-background-preview"
                viewBox={`0 0 ${d!.width} ${d!.height}`}
                aria-label={t('cad.preview')}
              >
                <g
                  fill="none"
                  style={{ stroke: 'var(--paper-line)' }}
                  strokeWidth={Math.max(d!.width, d!.height) / 1000}
                >
                  {d!.paths.map((p, i) => (
                    <path
                      key={i}
                      d={`${p.points.map((pt, n) => `${n ? 'L' : 'M'}${pt.x},${pt.y}`).join(' ')}${p.closed ? 'Z' : ''}`}
                    />
                  ))}
                </g>
                {d!.texts.map((p, i) => (
                  <text
                    key={i}
                    x={p.x}
                    y={p.y}
                    fontSize={p.height}
                    style={{ fill: 'var(--paper-text)' }}
                    transform={`rotate(${p.angle},${p.x},${p.y})`}
                  >
                    {p.text}
                  </text>
                ))}
              </svg>
              {s.result.curves > 0 && <p className="dialog-hint">{t('cad.curves', { count: s.result.curves })}</p>}
              {!!Object.keys(s.result.skipped).length && (
                <p className="rack-warning" role="status">
                  {t('cad.skipped', {
                    types: Object.entries(s.result.skipped)
                      .map(([type, n]) => `${type} (${n})`)
                      .join(', '),
                  })}
                </p>
              )}
              {s.mode === 'background' && (
                <div className="field">
                  <label htmlFor="cad-target">{t('cad.target')}</label>
                  <select id="cad-target" value={target} onChange={(e) => setTarget(e.target.value)}>
                    <option value="new">{t('cad.newSheet')}</option>
                    <option value="current">{t('cad.currentSheet')}</option>
                  </select>
                  {target === 'current' && <p className="dialog-hint">{t('cad.replaceHint')}</p>}
                </div>
              )}
            </>
          )}
          {!editing.common && <p role="status">{t('cad.hostOnly')}</p>}
        </div>
        <footer className="dialog-foot">
          <button className="btn" onClick={close}>
            {t('cad.cancel')}
          </button>
          <button className="btn btn-primary" disabled={!s.result || s.busy || !editing.common} onClick={apply}>
            {t(s.mode === 'background' ? 'cad.applyBackground' : 'cad.reviewSynoptic')}
          </button>
        </footer>
      </section>
    </div>
  )
}
