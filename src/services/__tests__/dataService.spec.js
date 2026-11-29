import { webcrypto } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import seedBooks from '../../../public/data/books.json'
import { clearAll } from '../storage'
import {
  cancelReservation,
  confirmPickup,
  getBooks,
  listFavorites,
  listLoans,
  reserveBook,
  resetDemoData,
  returnBook,
  signIn,
  signOut,
  toggleFavorite,
} from '../dataService'

const jsonResponse = { ok: true, json: async () => seedBooks }

describe('dataService — transactions locales', () => {
  beforeEach(async () => {
    vi.stubGlobal('crypto', webcrypto)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse))
    clearAll()
    await resetDemoData()
    await signIn('lecteur@biblio.test', 'demo1234')
  })

  it('charge les douze livres de départ depuis le JSON et initialise les comptes', async () => {
    const books = await getBooks()
    expect(books).toHaveLength(12)
    expect(books[0]).toMatchObject({ id: 1, title: 'Le Petit Prince', state: 'disponible', borrow_count: 42 })
    expect(globalThis.fetch).toHaveBeenCalledWith('/data/books.json')
  })

  it('crée une réservation avec ticket, délai de trois jours et statut réservé', async () => {
    const ticket = await reserveBook(1)
    const [loan] = await listLoans('demo-reader')
    const book = (await getBooks()).find((item) => item.id === 1)
    const expectedDeadline = new Date()
    expectedDeadline.setUTCDate(expectedDeadline.getUTCDate() + 3)

    expect(ticket).toMatch(/^RES-\d{4}-0001$/)
    expect(loan).toMatchObject({ ticket_number: ticket, status: 'reserve', pickup_deadline: expectedDeadline.toISOString().slice(0, 10) })
    expect(book.state).toBe('reserve')
  })

  it('annule une réservation et rend le livre disponible', async () => {
    const ticket = await reserveBook(1)
    const [loan] = await listLoans('demo-reader')
    await cancelReservation(loan.id)

    expect((await listLoans('demo-reader')).find((item) => item.ticket_number === ticket).status).toBe('annule')
    expect((await getBooks()).find((book) => book.id === 1).state).toBe('disponible')
  })

  it('valide un retrait puis enregistre le retour et incrémente les emprunts', async () => {
    const before = (await getBooks()).find((book) => book.id === 1).borrow_count
    await reserveBook(1)
    const [loan] = await listLoans('demo-reader')
    await signOut()
    await signIn('admin@biblio.test', 'demo1234')
    await confirmPickup(loan.id)

    const borrowedLoan = (await listLoans()).find((item) => item.id === loan.id)
    const expectedReturn = new Date()
    expectedReturn.setUTCDate(expectedReturn.getUTCDate() + 21)
    expect(borrowedLoan.status).toBe('emprunte')
    expect(borrowedLoan.due_at).toBe(expectedReturn.toISOString().slice(0, 10))
    expect((await getBooks()).find((book) => book.id === 1)).toMatchObject({ state: 'emprunte', borrow_count: before + 1 })

    await returnBook(loan.id)
    expect((await listLoans()).find((item) => item.id === loan.id).status).toBe('rendu')
    expect((await getBooks()).find((book) => book.id === 1).state).toBe('disponible')
  })

  it('conserve les favoris de démonstration par utilisateur', async () => {
    await toggleFavorite(1)
    expect(await listFavorites()).toContain(1)
    await toggleFavorite(1)
    expect(await listFavorites()).not.toContain(1)
  })

  it('refuse une seconde réservation du même livre', async () => {
    await reserveBook(1)
    await expect(reserveBook(1)).rejects.toThrow('plus disponible')
  })
})
