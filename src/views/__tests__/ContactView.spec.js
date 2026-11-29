import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({ saveContactMessage: vi.fn() }))

vi.mock('@/services/dataService', () => ({ saveContactMessage: mocks.saveContactMessage }))

import ContactView from '../ContactView.vue'

describe('ContactView', () => {
  beforeEach(() => {
    mocks.saveContactMessage.mockReset().mockResolvedValue({ id: 'contact-1' })
  })

  it('enregistre le message via le service local et vide le formulaire après succès', async () => {
    const wrapper = mount(ContactView)

    await wrapper.find('#contact-name').setValue('Camille Lecteur')
    await wrapper.find('#contact-email').setValue('camille@example.com')
    await wrapper.find('#contact-subject').setValue('Autre demande')
    await wrapper.find('#contact-message').setValue('Bonjour, voici ma question.')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mocks.saveContactMessage).toHaveBeenCalledWith({
      name: 'Camille Lecteur',
      email: 'camille@example.com',
      subject: 'Autre demande',
      message: 'Bonjour, voici ma question.',
    })
    expect(wrapper.find('[role="status"]').text()).toContain('bien été envoyé')
    expect(wrapper.find('#contact-name').element.value).toBe('')
  })

  it('n’effectue aucun enregistrement lorsqu’un message est envoyé dans le champ anti-robot', async () => {
    const wrapper = mount(ContactView)
    await wrapper.find('#contact-website').setValue('robot')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mocks.saveContactMessage).not.toHaveBeenCalled()
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })
})
