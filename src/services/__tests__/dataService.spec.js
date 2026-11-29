import { webcrypto } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import seedBooks from '../../../public/data/books.json'
import { clearAll, writeJSON } from '../storage'
import {
  cancelReservation,
  confirmPickup,
  getBooks,
  getWeeklySelection,
  listFavorites,
  listLoans,
  reserveBook,
  resetDemoData,
  returnBook,
  signIn,
  signOut,
  setWeeklySelection,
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

  it('initialise la sélection avec les trois livres et le mot demandés', async () => {
    const selection = await getWeeklySelection()

    expect(selection.books.map((book) => book.id)).toEqual([9, 3, 6])
    expect(selection.note).toBe('Trois lectures pour commencer la semaine : un classique, une dystopie et un essai.')
    expect(selection.weekStart).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(selection.weekEnd).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(new Date(`${selection.weekEnd}T00:00:00Z`).getTime() - new Date(`${selection.weekStart}T00:00:00Z`).getTime()).toBe(6 * 24 * 60 * 60 * 1000)
    expect(selection.books[0]).toHaveProperty('state')
  })

  it('remplace les livres et le mot de la sélection lorsqu’un admin enregistre', async () => {
    await signOut()
    await signIn('admin@biblio.test', 'demo1234')

    const saved = await setWeeklySelection([1, 4], 'Deux choix pour cette semaine.')
    const selection = await getWeeklySelection()

    expect(saved).toMatchObject({ bookIds: [1, 4], note: 'Deux choix pour cette semaine.' })
    expect(saved.updatedAt).toBeTruthy()
    expect(selection.books.map((book) => book.id)).toEqual([1, 4])
    expect(selection.note).toBe('Deux choix pour cette semaine.')
  })

  it('refuse plus de quatre livres et une note supérieure à 200 caractères', async () => {
    await signOut()
    await signIn('admin@biblio.test', 'demo1234')

    await expect(setWeeklySelection([1, 2, 3, 4, 5], 'Une note.')).rejects.toThrow('4 livres maximum')
    await expect(setWeeklySelection([1], 'x'.repeat(201))).rejects.toThrow('200 caractères')
  })

  it('refuse la modification par un compte non administrateur', async () => {
    await expect(setWeeklySelection([1, 4], 'Note lecteur.')).rejects.toThrow('administrateurs')
  })

  it('complète à trois livres disponibles après la suppression d’un livre choisi', async () => {
    writeJSON('data.books', (await getBooks()).filter((book) => book.id !== 9))

    const selection = await getWeeklySelection()

    expect(selection.books).toHaveLength(3)
    expect(selection.books.map((book) => book.id)).toContain(3)
    expect(selection.books.map((book) => book.id)).toContain(6)
    expect(selection.books.map((book) => book.id)).not.toContain(9)
    expect(selection.books[2]).toMatchObject({ id: 4, state: 'disponible', borrow_count: 67 })
  })

  it('rétablit la sélection de départ après la réinitialisation', async () => {
    await signOut()
    await signIn('admin@biblio.test', 'demo1234')
    await setWeeklySelection([1, 4], 'Sélection modifiée.')
    await resetDemoData()

    const selection = await getWeeklySelection()
    expect(selection.books.map((book) => book.id)).toEqual([9, 3, 6])
    expect(selection.note).toBe('Trois lectures pour commencer la semaine : un classique, une dystopie et un essai.')
  })
})
