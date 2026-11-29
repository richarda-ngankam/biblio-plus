import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({ invoke: vi.fn() }))

vi.mock('@/utils/supabase', () => ({
  supabase: { functions: { invoke: mocks.invoke } },
}))

import ContactView from '../ContactView.vue'

describe('ContactView', () => {
  beforeEach(() => {
    mocks.invoke.mockReset()
  })

  it('sends the contact form and clears it after success', async () => {
    mocks.invoke.mockResolvedValue({ error: null })
    const wrapper = mount(ContactView)

    await wrapper.find('#contact-name').setValue('Camille Lecteur')
    await wrapper.find('#contact-email').setValue('camille@example.com')
    await wrapper.find('#contact-subject').setValue('Autre demande')
    await wrapper.find('#contact-message').setValue('Bonjour, voici ma question.')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mocks.invoke).toHaveBeenCalledWith('contact', {
      body: {
        name: 'Camille Lecteur',
        email: 'camille@example.com',
        subject: 'Autre demande',
        message: 'Bonjour, voici ma question.',
        website: '',
      },
    })
    expect(wrapper.find('[role="status"]').text()).toContain('bien été envoyé')
    expect(wrapper.find('#contact-name').element.value).toBe('')
  })

  it('shows the server error when delivery fails', async () => {
    mocks.invoke.mockResolvedValue({
      error: {
        context: new Response(JSON.stringify({ error: 'Le message n’a pas pu être envoyé.' }), {
          status: 502,
        }),
      },
    })
    const wrapper = mount(ContactView)

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toBe('Le message n’a pas pu être envoyé.')
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })
})
