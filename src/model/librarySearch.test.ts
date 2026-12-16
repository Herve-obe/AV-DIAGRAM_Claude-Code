import { describe, expect, it } from 'vitest'
import { matchesLibraryQuery } from './librarySearch'

const fiche = (model: string, manufacturer?: string, aliases?: string[]) => ({
  model,
  manufacturer,
  aliases,
  family: 'capture' as const,
})

describe('recherche dans la bibliothèque', () => {
  it('cherche dans le modèle, le constructeur, les autres désignations et la famille', () => {
    const mic = fiche('e 609 silver', 'Sennheiser', ['E609'])
    expect(matchesLibraryQuery(mic, '')).toBe(true)
    expect(matchesLibraryQuery(mic, 'sennh')).toBe(true)
    expect(matchesLibraryQuery(mic, 'E609')).toBe(true)
    expect(matchesLibraryQuery(mic, 'micro', () => 'Microphones')).toBe(true)
    expect(matchesLibraryQuery(mic, 'console')).toBe(false)
  })

  it('ignore la casse, les accents, les espaces et la ponctuation', () => {
    expect(matchesLibraryQuery(fiche('MD 421-II', 'Sennheiser'), 'md421')).toBe(true)
    expect(matchesLibraryQuery(fiche('Récepteur EM 6000'), 'recepteur em6000')).toBe(true)
    expect(matchesLibraryQuery(fiche('Récepteur EM 6000'), 'recepteur')).toBe(true)
    expect(matchesLibraryQuery(fiche('Récepteur EM 6000'), 'EM6000')).toBe(true)
    // Trop court pour la forme compacte : seul le texte tel quel compte
    expect(matchesLibraryQuery(fiche('DM 7'), 'm7')).toBe(false)
  })

  it("garde l'ordre de la liste", () => {
    const list = [fiche('SM58', 'Shure'), fiche('Beta 58A', 'Shure'), fiche('e 935', 'Sennheiser')]
    expect(list.filter((fiche) => matchesLibraryQuery(fiche, 'shure')).map((t) => t.model)).toEqual([
      'SM58',
      'Beta 58A',
    ])
    expect(list.filter((fiche) => matchesLibraryQuery(fiche, '58'))).toHaveLength(2)
  })
})
