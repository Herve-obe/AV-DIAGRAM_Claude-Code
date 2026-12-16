// Export PDF : l'utilisateur remplit d'abord le cartouche (pré-rempli par le projet et le modèle du
// poste), puis vérifie la mise en page, le filigrane et la protection. Les champs et réglages sont
// gardés dans le projet ; les mots de passe ne sont jamais enregistrés.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useReactFlow } from '@xyflow/react'
import { isTauri } from '@tauri-apps/api/core'
import { exportSettingsOf, protectionLevel, recipientsOf, watermarkText } from '../model/exportOptions'
import { PAPER_SIZES, type ExportSettings, type ProjectInfo } from '../model/types'
import { useProject } from '../store/projectStore'
import { useTitleBlock } from '../store/titleBlockStore'
import {
  FormatPicker,
  ProtectionBadge,
  ProtectionEditor,
  TitleBlockFields,
  WatermarkEditor,
  infoWithTemplate,
} from './ExportControls'
import { Icon } from './Icon'
import { useDialog } from './useDialog'
import { useUi } from '../store/uiStore'
import { useExportPdf } from '../store/exportPdfStore'

type Tab = 'titleBlock' | 'layout' | 'watermark' | 'protection'
const TABS: Tab[] = ['titleBlock', 'layout', 'watermark', 'protection']

export function ExportPdfDialog() {
  const { t } = useTranslation()
  const open = useExportPdf((s) => s.open)
  const project = useProject((s) => s.project)
  const template = useTitleBlock((s) => s.template)
  const rf = useReactFlow()
  const racks = useUi((s) => s.view === 'racks')
  const plan = useUi((s) => s.view === 'plan')
  const report = useUi((s) => !['diagram', 'racks', 'plan'].includes(s.view))
  const [tab, setTab] = useState<Tab>('titleBlock')
  const [opts, setOpts] = useState<ExportSettings>(() => exportSettingsOf(project))
  const [info, setInfo] = useState<ProjectInfo>({})
  const [passwords, setPasswords] = useState({ open: '', owner: '' })
  const [busy, setBusy] = useState(false)
  const close = () => useExportPdf.getState().setOpen(false)

  // À chaque ouverture : réglages et cartouche du projet, complétés par le modèle du poste
  useEffect(() => {
    if (!open) return
    const p = useProject.getState().project
    setOpts(exportSettingsOf(p))
    setInfo(infoWithTemplate(p.info, useTitleBlock.getState().template))
    setPasswords({ open: '', owner: '' })
    setTab('titleBlock')
  }, [open])
  const dialogRef = useDialog(open, close)

  if (!open) return null
  const mark = watermarkText(opts.watermark.text, { ...project, info })
  const protectUnavailable = opts.protection.enabled && !isTauri()
  const passwordMismatch = !!passwords.open && passwords.open === passwords.owner

  const run = async () => {
    setBusy(true)
    const store = useProject.getState()
    if (JSON.stringify(store.project.settings.export) !== JSON.stringify(opts)) store.updateSettings({ export: opts })
    if (JSON.stringify(store.project.info ?? {}) !== JSON.stringify(info)) store.updateInfo(info)
    close()
    try {
      // jsPDF chargé à la demande : il ne pèse pas sur le démarrage
      const { exportPdfWithLabels } = await import('../io/exportPdfUi')
      await exportPdfWithLabels(rf, t, info, opts.protection.enabled ? passwords : undefined, opts)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div
        className="dialog export-dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
      >
        <header className="dialog-head">
          <h2 id="export-title">{t(plan ? 'plan.export' : racks ? 'racks.export' : 'exportPdf.title')}</h2>
          <button className="icon-btn" onClick={close} aria-label={t('settings.close')}>
            <Icon name="close" />
          </button>
        </header>
        <div className="segmented export-tabs" role="tablist">
          {TABS.map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} aria-pressed={tab === k} onClick={() => setTab(k)}>
              {t(`exportPdf.tabs.${k}`)}
            </button>
          ))}
        </div>
        <div className="dialog-body">
          {tab === 'titleBlock' && (
            <section>
              <p className="dialog-hint">{t('exportPdf.titleBlockHint')}</p>
              {!template.owner && !template.logo && (
                <p className="dialog-hint ev-default">{t('exportPdf.noTemplate')}</p>
              )}
              <TitleBlockFields value={info} onChange={setInfo} />
            </section>
          )}
          {tab === 'layout' && (
            <section>
              {plan && <p className="dialog-hint">{t('plan.pdfHint')}</p>}
              {racks || report ? (
                <>
                  <p className="dialog-hint">{t(report ? 'engineering.reportHint' : 'racks.pdf.hint')}</p>
                  <div className="field-grid">
                    <div className="field">
                      <label htmlFor="rack-pdf-paper">{t('racks.pdf.paper')}</label>
                      <select
                        id="rack-pdf-paper"
                        value={opts.paper}
                        onChange={(e) => setOpts({ ...opts, paper: e.target.value as ExportSettings['paper'] })}
                      >
                        {PAPER_SIZES.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="rack-pdf-orientation">{t('racks.pdf.orientation')}</label>
                      <select
                        id="rack-pdf-orientation"
                        value={opts.orientation}
                        onChange={(e) =>
                          setOpts({ ...opts, orientation: e.target.value as ExportSettings['orientation'] })
                        }
                      >
                        <option value="portrait">{t('racks.pdf.portrait')}</option>
                        <option value="landscape">{t('racks.pdf.landscape')}</option>
                      </select>
                    </div>
                  </div>
                </>
              ) : (
                <FormatPicker plan={plan} project={project} value={opts} onChange={setOpts} />
              )}
            </section>
          )}
          {tab === 'watermark' && (
            <section>
              <WatermarkEditor
                vector={racks || plan || report}
                project={{ ...project, info }}
                value={opts.watermark}
                onChange={(watermark) => setOpts({ ...opts, watermark })}
              />
            </section>
          )}
          {tab === 'protection' && (
            <section>
              <ProtectionEditor
                value={opts.protection}
                onChange={(protection) => setOpts({ ...opts, protection })}
                passwords={passwords}
                onPasswords={setPasswords}
              />
              {protectUnavailable && <p className="collab-error">{t('exportPdf.protectDesktopOnly')}</p>}
              {passwordMismatch && <p className="collab-error">{t('exportPdf.samePasswords')}</p>}
            </section>
          )}
        </div>
        <footer className="dialog-foot export-foot">
          <span className="dialog-hint">
            {t('exportPdf.summary', {
              paper: opts.paper,
              orientation: t(`exportPdf.${opts.orientation}`),
              mode: report
                ? t('engineering.reportSummary')
                : racks
                  ? t('racks.pdf.summary')
                  : t(`exportPdf.mode.${opts.scaleMode}`),
            })}
            {opts.watermark.enabled && mark ? ` · ${t('exportPdf.withWatermark')}` : ''}
            {recipientsOf(opts.watermark).length
              ? ` · ${t('exportPdf.filesCount', { count: recipientsOf(opts.watermark).length })}`
              : ''}
          </span>
          <ProtectionBadge level={protectionLevel(opts.protection, passwords.open)} compact />
          <button className="btn btn-ghost" onClick={close}>
            {t('pdfImport.cancel')}
          </button>
          <button
            className="btn btn-primary"
            disabled={busy || (opts.watermark.enabled && !mark) || protectUnavailable || passwordMismatch}
            onClick={run}
          >
            <Icon name="download" size={14} />
            {t('exportPdf.export')}
          </button>
        </footer>
      </div>
    </div>
  )
}
