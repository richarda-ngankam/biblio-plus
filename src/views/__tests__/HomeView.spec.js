import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  library: {
    books: [],
    loadingBooks: false,
    weeklySelection: {
      weekStart: '2026-11-30',
      weekEnd: '2026-12-06',
      note: 'Trois lectures pour commencer la semaine.',
      books: [{ id: 9, title: 'Les Misérables', author: 'Victor Hugo', state: 'disponible' }],
    },
    initialize: vi.fn(),
  },
  push: vi.fn(),
}))

vi.mock('@/stores/library', () => ({
  useLibraryStore: () => mocks.library,
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mocks.push }),
}))

import HomeView from '../HomeView.vue'

describe('HomeView', () => {
  beforeEach(() => {
    mocks.library.initialize.mockReset().mockResolvedValue()
    mocks.push.mockReset()
  })

  it('affiche la section Sélection de la semaine avec ses dates et son mot', async () => {
    const wrapper = mount(HomeView, {
      global: {
        stubs: {
          BookGrid: true,
          RouterLink: { template: '<a><slot /></a>' },
        },
      },
    })
    await flushPromises()

    const section = wrapper.find('section[aria-labelledby="weekly-selection-title"]')
    expect(section.exists()).toBe(true)
    expect(section.find('h2').text()).toBe('Sélection de la semaine')
    expect(section.text()).toContain('Semaine du 30 novembre au 6 décembre')
    expect(section.text()).toContain('Trois lectures pour commencer la semaine.')
    expect(section.text()).toContain("L'équipe de la bibliothèque")
    expect(mocks.library.initialize).toHaveBeenCalledOnce()
  })
})
