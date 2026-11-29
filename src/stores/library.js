import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { isSupabaseConfigured, supabase } from '@/utils/supabase'

export const useLibraryStore = defineStore('library', () => {
  const books = ref([])
  const favoriteIds = ref([])
  const user = ref(null)
  const profile = ref(null)
  const loans = ref([])
  const loadingBooks = ref(false)
  const initialized = ref(false)
  const error = ref('')
  const isAdmin = computed(() => profile.value?.role === 'admin')
  let initialization

  function reportError(reason) {
    if (reason && typeof reason === 'object' && 'message' in reason && typeof reason.message === 'string') {
      error.value = reason.message
      return
    }
    error.value = String(reason)
  }

  function requireSupabase() {
    if (!supabase) {
      throw new Error('Supabase n’est pas configuré. Renseignez les variables VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.')
    }
    return supabase
  }

  function requireAdmin() {
    if (!isAdmin.value) {
      throw new Error('Accès réservé aux administrateurs.')
    }
    return requireSupabase()
  }

  async function loadBooks() {
    loadingBooks.value = true
    error.value = ''
    try {
      const client = requireSupabase()
      const { data, error: queryError } = await client
        .from('books')
        .select('id, title, author, category, year, cover, summary, state')
        .order('title')

      if (queryError) throw queryError
      books.value = data ?? []
    } catch (reason) {
      reportError(reason)
      throw reason
    } finally {
      loadingBooks.value = false
    }
  }

  async function refreshSession(session) {
    user.value = session?.user ?? null
    profile.value = null
    favoriteIds.value = []
    loans.value = []
    if (!user.value || !supabase) return

    const [profileResult, favoritesResult] = await Promise.all([
      supabase.from('profiles').select('full_name, role').eq('id', user.value.id).maybeSingle(),
      supabase.from('favorites').select('book_id').eq('user_id', user.value.id),
    ])

    if (profileResult.error) throw profileResult.error
    if (favoritesResult.error) throw favoritesResult.error
    profile.value = profileResult.data
    favoriteIds.value = (favoritesResult.data ?? []).map(({ book_id }) => book_id)
  }

  function initialize() {
    if (initialization) return initialization
    initialization = (async () => {
      if (!isSupabaseConfigured) {
        reportError(new Error('Supabase n’est pas configuré. Copiez .env.example vers .env.local et renseignez vos clés Supabase.'))
        initialized.value = true
        return
      }

      try {
        const client = requireSupabase()
        const { data, error: sessionError } = await client.auth.getSession()
        if (sessionError) throw sessionError
        await Promise.all([loadBooks(), refreshSession(data.session)])

        client.auth.onAuthStateChange((_event, session) => {
          Promise.resolve()
            .then(() => refreshSession(session))
            .catch(reportError)
        })
      } catch (reason) {
        reportError(reason)
      } finally {
        initialized.value = true
      }
    })()
    return initialization
  }

  async function signIn(email, password) {
    const client = requireSupabase()
    const { data, error: authError } = await client.auth.signInWithPassword({ email, password })
    if (authError) {
      reportError(authError)
      throw authError
    }
    await refreshSession(data.session)
    error.value = ''
    return data
  }

  async function signUp(fullName, email, password) {
    const client = requireSupabase()
    const { data, error: authError } = await client.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    if (authError) {
      reportError(authError)
      throw authError
    }
    if (data.session) await refreshSession(data.session)
    error.value = ''
    return data
  }

  async function signOut() {
    const client = requireSupabase()
    const { error: authError } = await client.auth.signOut()
    if (authError) {
      reportError(authError)
      throw authError
    }
    await refreshSession(null)
    error.value = ''
  }

  async function toggleFavorite(bookId) {
    const client = requireSupabase()
    if (!user.value) throw new Error('Connectez-vous pour gérer vos favoris.')

    const isFavorite = favoriteIds.value.includes(bookId)
    const result = isFavorite
      ? await client.from('favorites').delete().eq('user_id', user.value.id).eq('book_id', bookId)
      : await client.from('favorites').insert({ user_id: user.value.id, book_id: bookId })

    if (result.error) {
      reportError(result.error)
      throw result.error
    }
    favoriteIds.value = isFavorite
      ? favoriteIds.value.filter((id) => id !== bookId)
      : [...favoriteIds.value, bookId]
    error.value = ''
  }

  async function reserveBook(bookId) {
    const client = requireSupabase()
    if (!user.value) throw new Error('Connectez-vous pour réserver un livre.')

    const { data, error: reservationError } = await client.rpc('reserve_book', { p_book: bookId })
    if (reservationError) {
      reportError(reservationError)
      throw reservationError
    }
    await loadBooks()
    return data
  }

  async function loadLoans() {
    if (!user.value) {
      loans.value = []
      return
    }

    const client = requireSupabase()
    const { data, error: loansError } = await client
      .from('loans')
      .select('id, ticket_number, status, reserved_at, pickup_deadline, borrowed_at, due_at, returned_at, books(title, author)')
      .eq('user_id', user.value.id)
      .order('reserved_at', { ascending: false })

    if (loansError) {
      reportError(loansError)
      throw loansError
    }
    loans.value = data ?? []
    error.value = ''
  }

  async function loadAdminData() {
    const client = requireAdmin()
    const [loansResult, profilesResult] = await Promise.all([
      client
        .from('loans')
        .select('id, ticket_number, status, reserved_at, pickup_deadline, borrowed_at, due_at, returned_at, books(title, author), profiles(full_name)')
        .order('reserved_at', { ascending: false }),
      client.from('profiles').select('id, full_name, role').order('full_name'),
    ])

    if (loansResult.error) throw loansResult.error
    if (profilesResult.error) throw profilesResult.error
    return { loans: loansResult.data ?? [], profiles: profilesResult.data ?? [] }
  }

  async function saveBook(bookId, book) {
    const client = requireAdmin()
    const result = bookId === null
      ? await client.from('books').insert(book)
      : await client.from('books').update(book).eq('id', bookId)

    if (result.error) throw result.error
    await loadBooks()
  }

  async function deleteBook(bookId) {
    const client = requireAdmin()
    const { error: deleteError } = await client.from('books').delete().eq('id', bookId)
    if (deleteError) throw deleteError
    await loadBooks()
  }

  async function updateAdminLoan(loanId, status, dueAt) {
    const client = requireAdmin()
    const { error: updateError } = await client.rpc('admin_update_loan', {
      p_loan_id: loanId,
      p_status: status,
      p_due_at: dueAt || null,
    })

    if (updateError) throw updateError
    await loadBooks()
  }

  return {
    books,
    favoriteIds,
    user,
    profile,
    loans,
    loadingBooks,
    initialized,
    error,
    isAdmin,
    initialize,
    loadBooks,
    loadLoans,
    loadAdminData,
    saveBook,
    deleteBook,
    updateAdminLoan,
    signIn,
    signUp,
    signOut,
    toggleFavorite,
    reserveBook,
  }
})
