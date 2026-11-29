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
    saveBook: vi.fn(),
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
    mocks.library.saveBook.mockReset().mockResolvedValue()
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
})
