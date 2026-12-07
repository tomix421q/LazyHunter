import { describe, expect, test } from 'bun:test'
import { selectPagesToHunt, shouldMarkLeafletHunted } from '@/jobs/leafletHuntProgress'

describe('selectPagesToHunt', () => {
  const imagesUrl = ['https://x/1.jpg', 'https://x/2.jpg', 'https://x/3.jpg', 'https://x/4.jpg']

  test('hunts every page of a new leaflet, numbered from 1', () => {
    expect(selectPagesToHunt(imagesUrl, [])).toEqual([
      { pageNumber: 1, imgUrl: 'https://x/1.jpg' },
      { pageNumber: 2, imgUrl: 'https://x/2.jpg' },
      { pageNumber: 3, imgUrl: 'https://x/3.jpg' },
      { pageNumber: 4, imgUrl: 'https://x/4.jpg' },
    ])
  })

  test('skips pages that already have offers and keeps the original page numbers', () => {
    expect(selectPagesToHunt(imagesUrl, [1, 3])).toEqual([
      { pageNumber: 2, imgUrl: 'https://x/2.jpg' },
      { pageNumber: 4, imgUrl: 'https://x/4.jpg' },
    ])
  })
})

describe('shouldMarkLeafletHunted', () => {
  test('marks the leaflet when at least 80 % of pages succeeded', () => {
    expect(shouldMarkLeafletHunted({ successfulPages: 90, totalPages: 90 })).toBe(true)
    expect(shouldMarkLeafletHunted({ successfulPages: 72, totalPages: 90 })).toBe(true)
  })

  test('leaves the leaflet unhunted below 80 %, e.g. when Gemini failed on every page', () => {
    expect(shouldMarkLeafletHunted({ successfulPages: 71, totalPages: 90 })).toBe(false)
    expect(shouldMarkLeafletHunted({ successfulPages: 0, totalPages: 90 })).toBe(false)
  })

  test('never marks a leaflet without pages', () => {
    expect(shouldMarkLeafletHunted({ successfulPages: 0, totalPages: 0 })).toBe(false)
  })
})
