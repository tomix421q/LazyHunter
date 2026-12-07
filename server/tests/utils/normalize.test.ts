import { describe, expect, test } from 'bun:test'
import { normalizeTextSearch } from '@/utils/normalize'

describe('normalizeTextSearch', () => {
  test('strips Slovak diacritics, lowercases and collapses spaces', () => {
    expect(normalizeTextSearch('  Šťavnatý   ČESNEK ')).toBe('stavnaty cesnek')
  })

  test('strips Polish diacritics, including ł which NFD does not decompose', () => {
    expect(normalizeTextSearch('Masło Łaciate')).toBe('maslo laciate')
    expect(normalizeTextSearch('ąęśźżćńó ĄĘŚŹŻĆŃÓ')).toBe('aeszzcno aeszzcno')
  })
})
