import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BookDetailsModal from '../BookDetailsModal.vue'

describe('BookDetailsModal', () => {
  it('affiche la couverture avec son alt et le statut Emprunté', () => {
    const book = {
      id: 9,
      title: 'Les Misérables',
      author: 'Victor Hugo',
      year: 1862,
      category: 'Classique',
      cover: 'miserables.webp',
      state: 'emprunte',
      summary: 'Un résumé de test.',
    }

    const wrapper = mount(BookDetailsModal, {
      props: { book },
    })

    const image = wrapper.find('img.modal-book-cover-image')
    expect(image.exists()).toBe(true)
    expect(image.attributes('alt')).toBe('Couverture de Les Misérables')
    expect(wrapper.find('.status-pill').text()).toContain('Emprunté')
  })
})
