import { describe, expect, test } from 'bun:test'
import { buildSearchName, relevanceScore, searchNameWhere, toSearchWords } from '@/utils/search'

describe('buildSearchName', () => {
  test('is the normalized name when there is no translation', () => {
    expect(buildSearchName('Mlieko Rajo 1,5 %', null)).toBe('mlieko rajo 1,5 %')
  })

  test('appends the normalized translation, so "syr" finds "Ser"', () => {
    expect(buildSearchName('Ser Gouda', 'Syr Gouda')).toBe('ser gouda syr gouda')
  })

  test('skips a blank translation or one equal to the name after normalizing', () => {
    expect(buildSearchName('Ser Gouda', '  ')).toBe('ser gouda')
    expect(buildSearchName('Masło Extra', 'Maslo extra')).toBe('maslo extra')
  })
})

describe('toSearchWords', () => {
  test('normalizes and splits the query', () => {
    expect(toSearchWords('  Rúm  Bacardi ')).toEqual(['rum', 'bacardi'])
  })

  test('returns nothing for a blank query', () => {
    expect(toSearchWords('   ')).toEqual([])
  })
})

describe('searchNameWhere', () => {
  test('word mode matches the start of the name or of any word after a separator', () => {
    const [condition] = searchNameWhere(['cola'], 'word')
    type Clause = { searchName: { startsWith?: string; contains?: string; mode?: string } }
    const or = (condition as unknown as { OR: Clause[] }).OR
    expect(or[0]).toEqual({ searchName: { startsWith: 'cola', mode: 'insensitive' } })
    const contains = or.slice(1).map((c) => c.searchName.contains ?? '')
    expect(contains).toContain(' cola')
    expect(contains).toContain('-cola') // "coca-cola"
    expect(contains).not.toContain('cola')
  })

  test('substring mode matches anywhere', () => {
    expect(searchNameWhere(['rum'], 'substring')).toEqual([{ searchName: { contains: 'rum', mode: 'insensitive' } }])
  })
})

describe('relevanceScore', () => {
  test('ranks a whole word above a word start above anywhere', () => {
    expect(relevanceScore('rum timon', ['rum'])).toBe(3)
    expect(relevanceScore('rumova pralinka', ['rum'])).toBe(2)
    expect(relevanceScore('krumple', ['rum'])).toBe(1)
    expect(relevanceScore('maslo', ['rum'])).toBe(0)
  })

  test('adds up over all words and splits on punctuation', () => {
    expect(relevanceScore('coca-cola zero 1,5 l', ['coca', 'cola'])).toBe(6)
  })
})
