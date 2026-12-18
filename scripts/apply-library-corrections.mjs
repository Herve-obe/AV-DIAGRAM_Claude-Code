// Reporte dans src/library/devices/ un fichier de corrections exporté depuis l'application
// (bibliothèque > « Fiches corrigées » > « Exporter les corrections… »).
//
//   node scripts/apply-library-corrections.mjs <fichier.json>           affiche ce qui serait fait
//   node scripts/apply-library-corrections.mjs <fichier.json> --write   écrit les fiches
//
// Le script ne décide pas de la preuve : chaque correction reste à confirmer par une source admise
// (CLAUDE.md, « Bibliothèque ») et sa source à ajouter à la fiche avant le commit. Une fiche qui a
// changé dans le dépôt depuis l'export n'est pas écrasée : elle est signalée pour être reprise à la main.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const FORMAT = 'av-diagram.library-corrections'
const DEVICES = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'library', 'devices')

/** Écriture stable : clés triées, pour comparer deux fiches sans dépendre de l'ordre de leurs champs. */
const canonical = (value) =>
  JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v,
  )

const show = (value) => (value === undefined ? '(vide)' : JSON.stringify(value))

function describe(change) {
  switch (change.kind) {
    case 'field':
      return [`${change.field} : ${show(change.before)} -> ${show(change.after)}`]
    case 'portAdded':
      return [`prise ajoutée : ${show(change.port)}`]
    case 'portRemoved':
      return [`prise supprimée : ${show(change.port)}`]
    case 'portChanged':
      return change.fields.map(
        (f) => `prise « ${change.name} » (${change.id}), ${f.field} : ${show(f.before)} -> ${show(f.after)}`,
      )
    case 'portsReordered':
      return ['ordre des prises modifié']
    default:
      return [JSON.stringify(change)]
  }
}

const [path, ...flags] = process.argv.slice(2)
if (!path) {
  console.error('Usage : node scripts/apply-library-corrections.mjs <fichier.json> [--write]')
  process.exit(2)
}
const write = flags.includes('--write')
const file = JSON.parse(readFileSync(path, 'utf8'))
if (file.format !== FORMAT || !Array.isArray(file.corrections)) {
  console.error(`Ce fichier n'est pas un fichier de corrections AV Diagram (${FORMAT}).`)
  process.exit(2)
}

const files = new Map()
for (const name of readdirSync(DEVICES)) {
  if (!name.endsWith('.json')) continue
  const fiche = JSON.parse(readFileSync(join(DEVICES, name), 'utf8'))
  files.set(fiche.id, { name, fiche })
}

console.log(`Corrections exportées le ${file.exported} par AV Diagram ${file.app} : ${file.corrections.length}`)
const count = { applied: 0, done: 0, conflict: 0, missing: 0 }
for (const c of file.corrections) {
  const target = files.get(c.id)
  console.log(`\n${c.id}${target ? ` (${target.name})` : ''}`)
  if (c.note) console.log(`  constat : ${c.note}`)
  for (const change of c.changes ?? []) for (const line of describe(change)) console.log(`  - ${line}`)
  if (!target) {
    count.missing++
    console.log('  ABSENTE : aucune fiche ne porte cet identifiant dans le dépôt.')
  } else if (canonical(target.fiche) === canonical(c.template)) {
    count.done++
    console.log('  DÉJÀ À JOUR : la fiche du dépôt contient la correction.')
  } else if (canonical(target.fiche) !== canonical(c.original)) {
    count.conflict++
    console.log("  À REPRENDRE À LA MAIN : la fiche du dépôt a changé depuis l'export.")
  } else {
    count.applied++
    if (write) writeFileSync(join(DEVICES, target.name), JSON.stringify(c.template, null, 2) + '\n')
    console.log(write ? '  ÉCRITE.' : '  À écrire (relancer avec --write).')
  }
}
console.log(
  `\n${write ? 'Écrites' : 'À écrire'} : ${count.applied} · déjà à jour : ${count.done} · ` +
    `à reprendre à la main : ${count.conflict} · absentes : ${count.missing}`,
)
if (count.applied)
  console.log(
    'Avant le commit : confirmer chaque correction par une source admise, ajouter cette source à la fiche, puis lancer npm test.',
  )
process.exit(count.conflict || count.missing ? 1 : 0)
