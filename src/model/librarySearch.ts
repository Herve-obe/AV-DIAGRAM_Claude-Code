// Recherche dans la bibliothèque d'équipements : une fiche correspond quand le texte saisi figure
// dans son modèle, son constructeur, ses autres désignations ou le nom de sa famille.
// La casse et les accents ne comptent pas ; les espaces et la ponctuation non plus (« e609 » trouve « e 609 »).
import { compact, fold } from './text'
import type { EquipmentFamily, EquipmentTemplate } from './types'

type Searchable = Pick<EquipmentTemplate, 'model' | 'manufacturer' | 'aliases' | 'family'>

/** En dessous, la forme compacte trouverait trop de fiches par hasard */
const COMPACT_MIN = 3

/** Vrai si la fiche correspond au texte saisi. Un texte vide correspond à toutes les fiches. */
export function matchesLibraryQuery(
  tpl: Searchable,
  query: string,
  familyLabel: (family: EquipmentFamily) => string = () => '',
): boolean {
  const q = fold(query.trim())
  if (!q) return true
  const fields = [tpl.model, tpl.manufacturer ?? '', ...(tpl.aliases ?? []), familyLabel(tpl.family)]
  if (fold(fields.join(' ')).includes(q)) return true
  const tight = compact(q)
  return tight.length >= COMPACT_MIN && fields.some((field) => compact(field).includes(tight))
}
