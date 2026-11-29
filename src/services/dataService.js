import { clearData, readJSON, removeJSON, writeJSON } from './storage'

const DEMO_PASSWORD = 'demo1234'
const DEMO_USERS = [
  { id: 'demo-reader', full_name: 'Camille Lecteur', email: 'lecteur@biblio.test', role: 'reader' },
  { id: 'demo-admin', full_name: 'Alex Bibliothécaire', email: 'admin@biblio.test', role: 'admin' },
]
const LATENCY_MS = 150
let initialization

const wait = () => new Promise((resolve) => setTimeout(resolve, LATENCY_MS))
const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)))
const booksKey = 'data.books'
const accountsKey = 'data.accounts'
const loansKey = 'data.loans'
const favoritesKey = 'data.favorites'
const counterKey = 'data.ticket-counter'
const sessionKey = 'data.session'
const contactsKey = 'data.contact-messages'
const weeklySelectionKey = 'weeklySelection'
const defaultWeeklySelection = {
  bookIds: [9, 3, 6],
  note: 'Trois lectures pour commencer la semaine : un classique, une dystopie et un essai.',
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function localDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function currentWeekRange() {
  const now = new Date()
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
  return { weekStart: localDateString(monday), weekEnd: localDateString(sunday) }
}

function addDays(date, days) {
  const result = new Date(`${date}T00:00:00.000Z`)
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

async function hashPassword(password) {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('Le navigateur doit prendre en charge SHA-256 pour créer un compte local.')
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(password))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function fetchSeedBooks() {
  const base = import.meta.env?.BASE_URL || '/'
  const url = `${base.replace(/\/?$/, '/') }data/books.json`
  if (typeof globalThis.fetch !== 'function') throw new Error('Le catalogue de démonstration est introuvable.')
  const response = await globalThis.fetch(url)
  if (!response.ok) throw new Error('Impossible de charger les livres de démonstration.')
  const books = await response.json()
  if (!Array.isArray(books)) throw new Error('Le fichier de démonstration des livres est invalide.')
  return books
}

async function ensureInitialized() {
  if (initialization) return initialization
  initialization = (async () => {
    if (!Array.isArray(readJSON(booksKey))) {
      const books = await fetchSeedBooks()
      writeJSON(booksKey, books)
    }
    if (!Array.isArray(readJSON(accountsKey))) {
      const passwordHash = await hashPassword(DEMO_PASSWORD)
      writeJSON(accountsKey, DEMO_USERS.map((user) => ({ ...user, passwordHash })))
    }
    if (!Array.isArray(readJSON(loansKey))) writeJSON(loansKey, [])
    if (!readJSON(favoritesKey) || typeof readJSON(favoritesKey) !== 'object') writeJSON(favoritesKey, {})
    if (!Number.isInteger(readJSON(counterKey))) writeJSON(counterKey, 0)
    if (!Array.isArray(readJSON(contactsKey))) writeJSON(contactsKey, [])
    const weeklySelection = readJSON(weeklySelectionKey)
    if (!weeklySelection || !Array.isArray(weeklySelection.bookIds) || typeof weeklySelection.note !== 'string') {
      writeJSON(weeklySelectionKey, { ...defaultWeeklySelection, updatedAt: new Date().toISOString() })
    }
  })().catch((error) => {
    initialization = null
    throw error
  })
  return initialization
}

function getAccounts() {
  return readJSON(accountsKey, [])
}

function getAccountForSession() {
  const session = readJSON(sessionKey)
  return session ? getAccounts().find((account) => account.id === session.userId) ?? null : null
}

function publicUser(account) {
  if (!account) return null
  return {
    id: account.id,
    email: account.email,
    user_metadata: { full_name: account.full_name },
  }
}

function publicProfile(account) {
  if (!account) return null
  return { id: account.id, full_name: account.full_name, role: account.role }
}

function currentFavoriteKey(userId) {
  return userId ?? getAccountForSession()?.id ?? 'guest'
}

function getFavoriteMap() {
  return readJSON(favoritesKey, {})
}

function saveFavoriteMap(map) {
  writeJSON(favoritesKey, map)
}

function joinedLoan(loan, books, accounts) {
  const book = books.find((item) => item.id === loan.book_id)
  const account = accounts.find((item) => item.id === loan.user_id)
  return {
    ...loan,
    books: book ? { title: book.title, author: book.author } : null,
    profiles: account ? { id: account.id, full_name: account.full_name, role: account.role } : null,
  }
}

async function runWithLatency(operation) {
  await wait()
  await ensureInitialized()
  return operation()
}

export async function getBooks() {
  return runWithLatency(() => clone(readJSON(booksKey, [])).sort((a, b) => Number(a.id) - Number(b.id)))
}

export async function createBook(book) {
  return runWithLatency(() => {
    requireAdminAccount()
    const books = readJSON(booksKey, [])
    const nextId = Math.max(0, ...books.map((item) => Number(item.id) || 0)) + 1
    const created = {
      id: nextId,
      title: String(book.title ?? '').trim(),
      author: String(book.author ?? '').trim(),
      category: book.category ?? null,
      year: book.year === '' ? null : book.year ?? null,
      cover: book.cover ?? null,
      summary: book.summary ?? null,
      state: book.state ?? 'disponible',
      created_at: new Date().toISOString(),
      borrow_count: 0,
    }
    if (!created.title || !created.author) throw new Error('Le titre et l’auteur sont obligatoires.')
    writeJSON(booksKey, [...books, created])
    return clone(created)
  })
}

export async function updateBook(bookId, updates) {
  return runWithLatency(() => {
    requireAdminAccount()
    const books = readJSON(booksKey, [])
    const index = books.findIndex((book) => book.id === bookId)
    if (index < 0) throw new Error('Livre introuvable.')
    const updated = { ...books[index], ...clone(updates), id: books[index].id }
    books[index] = updated
    writeJSON(booksKey, books)
    return clone(updated)
  })
}

export async function deleteBook(bookId) {
  return runWithLatency(() => {
    requireAdminAccount()
    const loans = readJSON(loansKey, [])
    if (loans.some((loan) => loan.book_id === bookId && ['reserve', 'emprunte'].includes(loan.status))) {
      throw new Error('Ce livre est lié à une réservation ou à un emprunt en cours.')
    }
    const books = readJSON(booksKey, [])
    if (!books.some((book) => book.id === bookId)) throw new Error('Livre introuvable.')
    writeJSON(booksKey, books.filter((book) => book.id !== bookId))
    const favorites = getFavoriteMap()
    for (const [key, ids] of Object.entries(favorites)) favorites[key] = ids.filter((id) => id !== bookId)
    saveFavoriteMap(favorites)
  })
}

export async function signUp(fullName, email, password) {
  return runWithLatency(async () => {
    const name = String(fullName ?? '').trim()
    const normalizedEmail = String(email ?? '').trim().toLocaleLowerCase('fr')
    if (name.length < 2) throw new Error('Saisissez votre nom complet.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new Error('Saisissez une adresse e-mail valide.')
    if (String(password ?? '').length < 6) throw new Error('Le mot de passe doit contenir au moins 6 caractères.')
    const accounts = getAccounts()
    if (accounts.some((account) => account.email.toLocaleLowerCase('fr') === normalizedEmail)) {
      throw new Error('Un compte utilise déjà cette adresse e-mail.')
    }
    const account = {
      id: createId(),
      full_name: name,
      email: normalizedEmail,
      role: 'reader',
      passwordHash: await hashPassword(password),
    }
    writeJSON(accountsKey, [...accounts, account])
    writeJSON(sessionKey, { userId: account.id })
    return { user: publicUser(account), profile: publicProfile(account), session: { user: publicUser(account) } }
  })
}

export async function signIn(email, password) {
  return runWithLatency(async () => {
    const normalizedEmail = String(email ?? '').trim().toLocaleLowerCase('fr')
    const account = getAccounts().find((item) => item.email.toLocaleLowerCase('fr') === normalizedEmail)
    if (!account || account.passwordHash !== await hashPassword(String(password ?? ''))) {
      throw new Error('Adresse e-mail ou mot de passe incorrect.')
    }
    writeJSON(sessionKey, { userId: account.id })
    return { user: publicUser(account), profile: publicProfile(account), session: { user: publicUser(account) } }
  })
}

export async function signOut() {
  return runWithLatency(() => removeJSON(sessionKey))
}

export async function getSession() {
  return runWithLatency(() => {
    const account = getAccountForSession()
    return account ? { user: publicUser(account), profile: publicProfile(account) } : null
  })
}

export async function listLoans(userId) {
  return runWithLatency(() => {
    const loans = readJSON(loansKey, [])
    const accounts = getAccounts()
    const books = readJSON(booksKey, [])
    return clone(loans
      .filter((loan) => !userId || loan.user_id === userId)
      .sort((a, b) => String(b.reserved_at).localeCompare(String(a.reserved_at)))
      .map((loan) => joinedLoan(loan, books, accounts)))
  })
}

export async function reserveBook(bookId, userId) {
  return runWithLatency(() => {
    const account = userId ? getAccounts().find((item) => item.id === userId) : getAccountForSession()
    if (!account) throw new Error('Connectez-vous pour réserver un livre.')
    const books = readJSON(booksKey, [])
    const book = books.find((item) => item.id === bookId)
    if (!book) throw new Error('Livre introuvable.')
    if (book.state !== 'disponible') throw new Error('Ce livre n’est plus disponible à la réservation.')
    const current = readJSON(counterKey, 0) + 1
    writeJSON(counterKey, current)
    const reservedAt = new Date().toISOString()
    const ticketNumber = `RES-${new Date().getFullYear()}-${String(current).padStart(4, '0')}`
    const loan = {
      id: createId(),
      ticket_number: ticketNumber,
      user_id: account.id,
      book_id: bookId,
      status: 'reserve',
      reserved_at: reservedAt,
      pickup_deadline: addDays(today(), 3),
      borrowed_at: null,
      due_at: null,
      returned_at: null,
    }
    book.state = 'reserve'
    writeJSON(booksKey, books)
    writeJSON(loansKey, [...readJSON(loansKey, []), loan])
    return ticketNumber
  })
}

export async function cancelReservation(loanId, actorId) {
  return runWithLatency(() => {
    const loans = readJSON(loansKey, [])
    const loan = loans.find((item) => item.id === loanId || item.ticket_number === loanId)
    if (!loan) throw new Error('Réservation introuvable.')
    const actor = actorId ? getAccounts().find((item) => item.id === actorId) : getAccountForSession()
    if (!actor) throw new Error('Connectez-vous pour annuler une réservation.')
    if (actor && actor.id !== loan.user_id && actor.role !== 'admin') throw new Error('Vous ne pouvez annuler que vos propres réservations.')
    if (loan.status !== 'reserve') throw new Error('Seule une réservation en attente peut être annulée.')
    loan.status = 'annule'
    const books = readJSON(booksKey, [])
    const book = books.find((item) => item.id === loan.book_id)
    if (book) {
      book.state = 'disponible'
      writeJSON(booksKey, books)
    }
    writeJSON(loansKey, loans)
    return clone(loan)
  })
}

function requireAdminAccount() {
  const account = getAccountForSession()
  if (!account || account.role !== 'admin') throw new Error('Cette opération est réservée aux administrateurs.')
  return account
}

export async function confirmPickup(loanId) {
  return runWithLatency(() => {
    requireAdminAccount()
    const loans = readJSON(loansKey, [])
    const loan = loans.find((item) => item.id === loanId || item.ticket_number === loanId)
    if (!loan || loan.status !== 'reserve') throw new Error('Cette réservation ne peut pas être validée.')
    const books = readJSON(booksKey, [])
    const book = books.find((item) => item.id === loan.book_id)
    if (!book) throw new Error('Livre introuvable.')
    const borrowedAt = today()
    loan.status = 'emprunte'
    loan.borrowed_at = borrowedAt
    loan.due_at = addDays(borrowedAt, 21)
    book.state = 'emprunte'
    book.borrow_count = (Number(book.borrow_count) || 0) + 1
    writeJSON(loansKey, loans)
    writeJSON(booksKey, books)
    return clone(loan)
  })
}

export async function returnBook(loanId) {
  return runWithLatency(() => {
    requireAdminAccount()
    const loans = readJSON(loansKey, [])
    const loan = loans.find((item) => item.id === loanId || item.ticket_number === loanId)
    if (!loan || loan.status !== 'emprunte') throw new Error('Cet emprunt ne peut pas être clôturé.')
    loan.status = 'rendu'
    loan.returned_at = today()
    const books = readJSON(booksKey, [])
    const book = books.find((item) => item.id === loan.book_id)
    if (book) book.state = 'disponible'
    writeJSON(loansKey, loans)
    writeJSON(booksKey, books)
    return clone(loan)
  })
}

export async function listFavorites(userId) {
  return runWithLatency(() => clone(getFavoriteMap()[currentFavoriteKey(userId)] ?? []))
}

export async function getWeeklySelection() {
  return runWithLatency(() => {
    const books = readJSON(booksKey, [])
    const saved = readJSON(weeklySelectionKey, { ...defaultWeeklySelection })
    const originalIds = Array.isArray(saved.bookIds) ? saved.bookIds : []
    const uniqueIds = [...new Set(originalIds)]
    const booksById = new Map(books.map((book) => [book.id, book]))
    let bookIds = uniqueIds.filter((id) => booksById.has(id))
    const removedBook = bookIds.length !== uniqueIds.length
    const shouldComplete = bookIds.length === 0 || removedBook

    if (shouldComplete && bookIds.length < 3) {
      const recommended = books
        .filter((book) => book.state === 'disponible' && !bookIds.includes(book.id))
        .sort((first, second) => (Number(second.borrow_count) || 0) - (Number(first.borrow_count) || 0) || Number(first.id) - Number(second.id))
      bookIds = [...bookIds, ...recommended.slice(0, 3 - bookIds.length).map((book) => book.id)]
    }

    if (removedBook || bookIds.length !== originalIds.length) {
      writeJSON(weeklySelectionKey, {
        bookIds,
        note: typeof saved.note === 'string' ? saved.note : '',
        updatedAt: new Date().toISOString(),
      })
    }

    return {
      ...currentWeekRange(),
      note: typeof saved.note === 'string' ? saved.note : '',
      books: bookIds.map((id) => booksById.get(id)).filter(Boolean).map(clone),
    }
  })
}

export async function setWeeklySelection(bookIds, note) {
  return runWithLatency(() => {
    requireAdminAccount()
    if (!Array.isArray(bookIds) || bookIds.length < 1) {
      throw new Error('Choisissez au moins un livre pour la sélection de la semaine.')
    }
    if (bookIds.length > 4) throw new Error('La sélection de la semaine est limitée à 4 livres maximum.')
    if (new Set(bookIds).size !== bookIds.length) throw new Error('Chaque livre ne peut être choisi qu’une seule fois.')
    if (typeof note !== 'string') throw new Error('Le mot du bibliothécaire doit être un texte.')
    if (note.length > 200) throw new Error('Le mot du bibliothécaire ne peut pas dépasser 200 caractères.')

    const books = readJSON(booksKey, [])
    if (bookIds.some((id) => !books.some((book) => book.id === id))) {
      throw new Error('Un ou plusieurs livres choisis sont introuvables dans le catalogue.')
    }

    const selection = { bookIds: [...bookIds], note, updatedAt: new Date().toISOString() }
    writeJSON(weeklySelectionKey, selection)
    return clone(selection)
  })
}

export async function toggleFavorite(bookId, userId) {
  return runWithLatency(() => {
    if (!readJSON(booksKey, []).some((book) => book.id === bookId)) throw new Error('Livre introuvable.')
    const map = getFavoriteMap()
    const key = currentFavoriteKey(userId)
    const ids = map[key] ?? []
    map[key] = ids.includes(bookId) ? ids.filter((id) => id !== bookId) : [...ids, bookId]
    saveFavoriteMap(map)
    return clone(map[key])
  })
}

export async function getStats() {
  return runWithLatency(() => {
    const books = readJSON(booksKey, [])
    const loans = readJSON(loansKey, [])
    const accounts = getAccounts()
    const date = today()
    return {
      books: books.length,
      availableBooks: books.filter((book) => book.state === 'disponible').length,
      activeLoans: loans.filter((loan) => loan.status === 'emprunte').length,
      overdueLoans: loans.filter((loan) => loan.status === 'emprunte' && loan.due_at < date).length,
      todayReservations: loans.filter((loan) => loan.status === 'reserve' && loan.reserved_at?.slice(0, 10) === date).length,
      readers: accounts.length,
    }
  })
}

export async function listProfiles() {
  return runWithLatency(() => clone(getAccounts().map(({ id, full_name, role, email }) => ({ id, full_name, role, email }))))
}

export async function saveContactMessage(message) {
  return runWithLatency(() => {
    const messages = readJSON(contactsKey, [])
    const saved = { ...clone(message), id: createId(), created_at: new Date().toISOString() }
    writeJSON(contactsKey, [...messages, saved])
    return clone(saved)
  })
}

export async function resetDemoData() {
  await wait()
  const currentAccount = getAccountForSession()
  initialization = null
  clearData()
  await ensureInitialized()
  if (currentAccount?.role === 'admin' && DEMO_USERS.some((user) => user.id === currentAccount.id)) {
    writeJSON(sessionKey, { userId: currentAccount.id })
  }
  return { message: 'Données de démonstration enregistrées dans ce navigateur.' }
}

export async function getPreference(name, fallback = null) {
  return runWithLatency(() => readJSON(`preferences.${name}`, fallback))
}

export async function setPreference(name, value) {
  return runWithLatency(() => writeJSON(`preferences.${name}`, value))
}

export const demoAccounts = DEMO_USERS.map(({ email, role }) => ({ email, role, password: DEMO_PASSWORD }))
