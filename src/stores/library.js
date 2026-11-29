import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as dataService from '@/services/dataService'

export const useLibraryStore = defineStore('library', () => {
  const books = ref([])
  const favoriteIds = ref([])
  const user = ref(null)
  const profile = ref(null)
  const loans = ref([])
  const weeklySelection = ref(null)
  const loadingBooks = ref(false)
  const initialized = ref(false)
  const error = ref('')
  const isAdmin = computed(() => profile.value?.role === 'admin')
  let initialization

  function reportError(reason) {
    error.value = reason instanceof Error ? reason.message : String(reason)
  }

  async function refreshSession(session) {
    user.value = session?.user ?? null
    profile.value = session?.profile ?? null
    const [favorites, userLoans] = await Promise.all([
      dataService.listFavorites(user.value?.id ?? null),
      user.value ? dataService.listLoans(user.value.id) : Promise.resolve([]),
    ])
    favoriteIds.value = favorites
    loans.value = userLoans
  }

  async function loadBooks() {
    loadingBooks.value = true
    error.value = ''
    try {
      books.value = await dataService.getBooks()
      return books.value
    } catch (reason) {
      reportError(reason)
      throw reason
    } finally {
      loadingBooks.value = false
    }
  }

  function initialize() {
    if (initialization) return initialization
    initialization = (async () => {
      try {
        const [initialBooks, session, initialWeeklySelection] = await Promise.all([
          dataService.getBooks(),
          dataService.getSession(),
          dataService.getWeeklySelection(),
        ])
        books.value = initialBooks
        weeklySelection.value = initialWeeklySelection
        await refreshSession(session)
        error.value = ''
      } catch (reason) {
        reportError(reason)
      } finally {
        initialized.value = true
      }
    })()
    return initialization
  }

  async function signIn(email, password) {
    try {
      const result = await dataService.signIn(email, password)
      await refreshSession(result)
      error.value = ''
      return result
    } catch (reason) {
      reportError(reason)
      throw reason
    }
  }

  async function signUp(fullName, email, password) {
    try {
      const result = await dataService.signUp(fullName, email, password)
      await refreshSession(result)
      error.value = ''
      return result
    } catch (reason) {
      reportError(reason)
      throw reason
    }
  }

  async function signOut() {
    try {
      await dataService.signOut()
      await refreshSession(null)
      error.value = ''
    } catch (reason) {
      reportError(reason)
      throw reason
    }
  }

  async function toggleFavorite(bookId) {
    try {
      favoriteIds.value = await dataService.toggleFavorite(bookId, user.value?.id ?? null)
      error.value = ''
      return favoriteIds.value
    } catch (reason) {
      reportError(reason)
      throw reason
    }
  }

  async function reserveBook(bookId) {
    try {
      const ticket = await dataService.reserveBook(bookId, user.value?.id)
      await Promise.all([loadBooks(), loadLoans()])
      error.value = ''
      return ticket
    } catch (reason) {
      reportError(reason)
      throw reason
    }
  }

  async function loadLoans() {
    if (!user.value) {
      loans.value = []
      return loans.value
    }
    try {
      loans.value = await dataService.listLoans(user.value.id)
      error.value = ''
      return loans.value
    } catch (reason) {
      reportError(reason)
      throw reason
    }
  }

  async function loadWeeklySelection() {
    try {
      weeklySelection.value = await dataService.getWeeklySelection()
      return weeklySelection.value
    } catch (reason) {
      reportError(reason)
      throw reason
    }
  }

  async function saveWeeklySelection(bookIds, note) {
    try {
      await dataService.setWeeklySelection(bookIds, note)
      return await loadWeeklySelection()
    } catch (reason) {
      reportError(reason)
      throw reason
    }
  }

  async function loadAdminData() {
    const [allLoans, profiles, stats] = await Promise.all([
      dataService.listLoans(),
      dataService.listProfiles(),
      dataService.getStats(),
    ])
    return { loans: allLoans, profiles, stats }
  }

  async function saveBook(bookId, book) {
    try {
      const saved = bookId === null
        ? await dataService.createBook(book)
        : await dataService.updateBook(bookId, book)
      await loadBooks()
      return saved
    } catch (reason) {
      reportError(reason)
      throw reason
    }
  }

  async function deleteBook(bookId) {
    try {
      await dataService.deleteBook(bookId)
      await loadBooks()
    } catch (reason) {
      reportError(reason)
      throw reason
    }
  }

  async function updateAdminLoan(loanId, status, dueAt) {
    try {
      if (status === 'emprunte') await dataService.confirmPickup(loanId, dueAt)
      else if (status === 'rendu') await dataService.returnBook(loanId)
      else if (status === 'annule') await dataService.cancelReservation(loanId, user.value?.id)
      else throw new Error('Statut de réservation inconnu.')
      await Promise.all([loadBooks(), loadLoans()])
      error.value = ''
    } catch (reason) {
      reportError(reason)
      throw reason
    }
  }

  async function resetDemoData() {
    await dataService.resetDemoData()
    initialization = null
    initialized.value = false
    books.value = []
    favoriteIds.value = []
    loans.value = []
    user.value = null
    profile.value = null
    await initialize()
    error.value = ''
  }

  return {
    books,
    favoriteIds,
    user,
    profile,
    loans,
    weeklySelection,
    loadingBooks,
    initialized,
    error,
    isAdmin,
    initialize,
    loadBooks,
    loadLoans,
    loadWeeklySelection,
    loadAdminData,
    saveBook,
    deleteBook,
    updateAdminLoan,
    signIn,
    signUp,
    signOut,
    toggleFavorite,
    reserveBook,
    saveWeeklySelection,
    resetDemoData,
  }
})
