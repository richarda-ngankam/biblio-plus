import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  library: {
    books: [],
    user: { id: 'admin-id' },
    isAdmin: true,
    initialized: true,
    initialize: vi.fn(),
    loadBooks: vi.fn(),
    loadAdminData: vi.fn(),
    loadWeeklySelection: vi.fn(),
    saveBook: vi.fn(),
    saveWeeklySelection: vi.fn(),
    deleteBook: vi.fn(),
    updateAdminLoan: vi.fn(),
    resetDemoData: vi.fn(),
  },
  replace: vi.fn(),
}))

vi.mock('@/stores/library', () => ({
  useLibraryStore: () => mocks.library,
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: mocks.replace }),
}))

import AdminView from '../AdminView.vue'

const emptyStats = { books: 0, availableBooks: 0, activeLoans: 0, overdueLoans: 0, todayReservations: 0, readers: 2 }

describe('AdminView', () => {
  beforeEach(() => {
    mocks.library.books = []
    mocks.library.user = { id: 'admin-id' }
    mocks.library.isAdmin = true
    mocks.library.initialize.mockReset().mockResolvedValue()
    mocks.library.loadBooks.mockReset().mockResolvedValue()
    mocks.library.loadAdminData.mockReset().mockResolvedValue({ loans: [], profiles: [], stats: emptyStats })
    mocks.library.loadWeeklySelection.mockReset().mockResolvedValue({ books: [], note: '' })
    mocks.library.saveBook.mockReset().mockResolvedValue()
    mocks.library.saveWeeklySelection.mockReset().mockResolvedValue({ books: [], note: '' })
    mocks.library.deleteBook.mockReset().mockResolvedValue()
    mocks.library.updateAdminLoan.mockReset().mockResolvedValue()
    mocks.library.resetDemoData.mockReset().mockResolvedValue()
    mocks.replace.mockReset()
  })

  it('creates a book through the admin catalogue form', async () => {
    const wrapper = mount(AdminView)
    await flushPromises()

    await wrapper.findAll('button').find((button) => button.text().includes('Catalogue')).trigger('click')
    await wrapper.findAll('button').find((button) => button.text().includes('Ajouter un livre')).trigger('click')
    await wrapper.find('#book-title').setValue('Les étoiles')
    await wrapper.find('#book-author').setValue('A. Auteur')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mocks.library.saveBook).toHaveBeenCalledWith(null, {
      title: 'Les étoiles',
      author: 'A. Auteur',
      category: null,
      year: null,
      cover: null,
      summary: null,
      state: 'disponible',
    })
    expect(wrapper.text()).toContain('Livre ajouté au catalogue.')
    expect(wrapper.text()).toContain('Données de démonstration enregistrées dans ce navigateur.')
  })

  it('limits weekly selection to four books and saves the librarian note', async () => {
    mocks.library.books = Array.from({ length: 5 }, (_, index) => ({
      id: index + 1,
      title: `Livre ${index + 1}`,
      author: 'A. Auteur',
      state: 'disponible',
    }))
    mocks.library.loadWeeklySelection.mockResolvedValue({ books: [], note: 'Mot de départ.' })
    mocks.library.saveWeeklySelection.mockImplementation(async (bookIds, note) => ({
      books: mocks.library.books.filter((book) => bookIds.includes(book.id)),
      note,
    }))
    const wrapper = mount(AdminView)
    await flushPromises()

    await wrapper.findAll('button').find((button) => button.text().includes('Sélection de la semaine')).trigger('click')
    for (let id = 1; id <= 5; id += 1) await wrapper.find(`#weekly-book-${id}`).setValue(true)

    expect(wrapper.text()).toContain('4 livres maximum')
    expect(wrapper.findAll('.weekly-preview-book')).toHaveLength(4)
    await wrapper.find('#weekly-librarian-note').setValue('Une belle semaine de lecture.')
    await wrapper.find('.admin-weekly-form').trigger('submit')
    await flushPromises()

    expect(mocks.library.saveWeeklySelection).toHaveBeenCalledWith([1, 2, 3, 4], 'Une belle semaine de lecture.')
    expect(wrapper.text()).toContain('Sélection de la semaine enregistrée.')
  })
})
