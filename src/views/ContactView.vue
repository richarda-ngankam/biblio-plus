<script setup>
import { ref } from 'vue'
import { supabase } from '@/utils/supabase'

const name = ref('')
const email = ref('')
const subject = ref('')
const message = ref('')
const website = ref('')
const busy = ref(false)
const success = ref('')
const error = ref('')

async function submitContactForm() {
  busy.value = true
  success.value = ''
  error.value = ''

  try {
    if (!supabase) {
      throw new Error('Le service de contact n’est pas configuré. Veuillez réessayer plus tard.')
    }

    const { error: sendError } = await supabase.functions.invoke('contact', {
      body: {
        name: name.value.trim(),
        email: email.value.trim(),
        subject: subject.value,
        message: message.value.trim(),
        website: website.value,
      },
    })

    if (sendError) {
      if (sendError.context instanceof Response) {
        const details = await sendError.context.clone().json()
        if (typeof details.error === 'string') throw new Error(details.error)
      }
      throw sendError
    }

    success.value = 'Votre message a bien été envoyé. Nous vous répondrons dès que possible.'
    name.value = ''
    email.value = ''
    subject.value = ''
    message.value = ''
    website.value = ''
  } catch (reason) {
    error.value = reason instanceof Error
      ? reason.message
      : 'L’envoi du message a échoué. Vérifiez votre connexion ou réessayez plus tard.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="container section-block contact-wrap">
    <h1>Nous contacter</h1>
    <p class="contact-lead">
      Une question sur un emprunt, une suggestion d’achat ou une visite de groupe ? Écrivez-nous.
    </p>

    <div class="contact-layout">
      <form class="card contact-form" @submit.prevent="submitContactForm">
        <h2>Envoyer un message</h2>

        <div class="form-group">
          <label class="form-label" for="contact-name">Nom complet</label>
          <input id="contact-name" v-model="name" class="input" name="name" autocomplete="name" maxlength="100"
            required />
        </div>

        <div class="form-group">
          <label class="form-label" for="contact-email">Adresse e-mail</label>
          <input id="contact-email" v-model="email" class="input" name="email" type="email" autocomplete="email"
            maxlength="254" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="contact-subject">Sujet</label>
          <select id="contact-subject" v-model="subject" class="select" name="subject" required>
            <option disabled value="">Choisissez un sujet</option>
            <option value="Emprunt ou réservation">Emprunt ou réservation</option>
            <option value="Suggestion d’achat">Suggestion d’achat</option>
            <option value="Visite de groupe">Visite de groupe</option>
            <option value="Autre demande">Autre demande</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="contact-message">Votre message</label>
          <textarea id="contact-message" v-model="message" class="textarea" name="message" minlength="10"
            maxlength="4000" rows="6" required></textarea>
        </div>

        <div class="contact-trap" aria-hidden="true">
          <label for="contact-website">Ne pas remplir</label>
          <input id="contact-website" v-model="website" tabindex="-1" autocomplete="off" />
        </div>

        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <p v-if="success" class="modal-message" role="status">{{ success }}</p>

        <button class="btn btn-primary contact-submit" type="submit" :disabled="busy">
          {{ busy ? 'Envoi en cours…' : 'Envoyer le message' }}
        </button>
      </form>

      <aside class="card contact-details">
        <h2>Bibliothèque Municipale Biblio+</h2>
        <p><strong>Adresse :</strong> 14 place des Lettres</p>
        <p><strong>Horaires :</strong> du mardi au samedi, de 9 h 30 à 18 h 30</p>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.contact-wrap {
  max-width: 920px;
}

.contact-lead {
  margin-bottom: 24px;
  color: var(--text-muted);
}

.contact-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(240px, 1fr);
  gap: 20px;
  align-items: start;
}

.contact-form h2,
.contact-details h2 {
  margin-bottom: 18px;
}

.contact-submit {
  width: 100%;
}

.contact-trap {
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

@media (max-width: 680px) {
  .contact-layout {
    grid-template-columns: 1fr;
  }
}
</style>
