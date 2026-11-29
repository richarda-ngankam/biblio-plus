<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLibraryStore } from '@/stores/library'

const library = useLibraryStore()
const route = useRoute()
const router = useRouter()
const mode = ref('login')
const fullName = ref('')
const email = ref('')
const password = ref('')
const busy = ref(false)
const message = ref('')
const formError = ref('')

async function submit() {
  formError.value = ''
  message.value = ''
  busy.value = true
  try {
    if (mode.value === 'signup') {
      if (fullName.value.trim().length < 2) throw new Error('Saisissez votre nom complet.')
      const { session } = await library.signUp(fullName.value.trim(), email.value.trim(), password.value)
      if (!session) {
        message.value = 'Compte créé. Confirmez votre adresse e-mail avant de vous connecter.'
        return
      }
    } else {
      await library.signIn(email.value.trim(), password.value)
    }

    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : library.isAdmin ? '/admin' : '/compte'
    await router.replace(redirect)
  } catch (reason) {
    formError.value = reason instanceof Error ? reason.message : 'La connexion a échoué.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="container section-block auth-wrap">
    <h1>{{ mode === 'login' ? 'Connexion à votre espace' : 'Créer un compte lecteur' }}</h1>
    <aside v-if="mode === 'login'" class="card auth-demo" aria-label="Comptes de démonstration">
      <h2>Comptes de démonstration</h2>
      <p><strong>Lecteur :</strong> lecteur@biblio.test · <strong>Mot de passe :</strong> demo1234</p>
      <p><strong>Administrateur :</strong> admin@biblio.test · <strong>Mot de passe :</strong> demo1234</p>
      <small>Authentification simulée : ces comptes et mots de passe sont des données de démonstration locales.</small>
    </aside>
    <div class="auth-switch">
      <button class="btn btn-sm" :class="mode === 'login' ? 'btn-primary' : 'btn-ghost'" type="button" @click="mode = 'login'; formError = ''; message = ''">Connexion</button>
      <button class="btn btn-sm" :class="mode === 'signup' ? 'btn-primary' : 'btn-ghost'" type="button" @click="mode = 'signup'; formError = ''; message = ''">Créer un compte</button>
    </div>
    <form class="card" @submit.prevent="submit">
      <div v-if="mode === 'signup'" class="form-group">
        <label class="form-label" for="auth-name">Nom complet</label>
        <input id="auth-name" v-model="fullName" class="input" autocomplete="name" required />
      </div>
      <div class="form-group">
        <label class="form-label" for="auth-email">Adresse e-mail</label>
        <input id="auth-email" v-model="email" class="input" type="email" autocomplete="email" required />
      </div>
      <div class="form-group">
        <label class="form-label" for="auth-password">Mot de passe</label>
        <input id="auth-password" v-model="password" class="input" type="password" :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" minlength="6" required />
      </div>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <p v-if="message" class="modal-message" role="status">{{ message }}</p>
      <button class="btn btn-primary auth-submit" type="submit" :disabled="busy">
        {{ busy ? 'Veuillez patienter…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte' }}
      </button>
    </form>
  </section>
</template>

<style scoped>
.auth-wrap { max-width: 520px; }
.auth-demo { margin-bottom: 16px; background: var(--green-pale); }
.auth-demo h2 { margin-bottom: 8px; font-family: var(--font-base); font-size: 1.05rem; }
.auth-demo p { margin-bottom: 4px; }
.auth-demo small { color: var(--text-muted); }
.auth-switch { display: flex; gap: 8px; margin-bottom: 16px; }
.auth-submit { width: 100%; }
</style>
