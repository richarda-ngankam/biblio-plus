<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useLibraryStore } from '@/stores/library'

const library = useLibraryStore()
const router = useRouter()
const tab = ref('profile')

onMounted(async () => {
  await library.initialize()
  if (!library.user) {
    await router.replace({ name: 'login', query: { redirect: '/compte' } })
    return
  }
  try {
    await library.loadLoans()
  } catch {
    // The store exposes the database error in the application notice.
  }
})

async function logout() {
  try {
    await library.signOut()
    await router.replace('/')
  } catch {
    // The store exposes the authentication error in the application notice.
  }
}
</script>

<template>
  <section class="container section-block">
    <h1>Mon espace lecteur</h1>
    <div class="account-tabs" role="tablist" aria-label="Sections du compte">
      <button class="btn btn-sm" :class="tab === 'profile' ? 'btn-primary' : 'btn-ghost'" role="tab" :aria-selected="tab === 'profile'" @click="tab = 'profile'">Profil</button>
      <button class="btn btn-sm" :class="tab === 'reservations' ? 'btn-primary' : 'btn-ghost'" role="tab" :aria-selected="tab === 'reservations'" @click="tab = 'reservations'">Mes réservations</button>
    </div>

    <div v-if="tab === 'profile' && library.user" class="card account-profile">
      <h2>{{ library.profile?.full_name || library.user.user_metadata?.full_name || 'Lecteur Biblio+' }}</h2>
      <p><strong>Adresse e-mail :</strong> {{ library.user.email }}</p>
      <p><strong>Rôle :</strong> {{ library.profile?.role === 'admin' ? 'Bibliothécaire / Administrateur' : 'Lecteur abonné' }}</p>
      <RouterLink v-if="library.isAdmin" class="btn btn-outline account-admin-link" to="/admin">Ouvrir le tableau de bord admin</RouterLink>
      <button class="btn btn-danger" type="button" @click="logout">Déconnexion</button>
    </div>

    <div v-else-if="tab === 'reservations'">
      <div v-if="library.loans.length === 0" class="card empty-state">
        <p>Aucune réservation enregistrée pour ce compte.</p>
      </div>
      <div v-else class="table-responsive card">
        <table>
          <thead>
            <tr><th>Code</th><th>Ouvrage</th><th>Date limite de retrait</th><th>Statut</th></tr>
          </thead>
          <tbody>
            <tr v-for="loan in library.loans" :key="loan.id">
              <td><strong>{{ loan.ticket_number }}</strong></td>
              <td>{{ loan.books?.title || 'Ouvrage' }}<br /><small>{{ loan.books?.author }}</small></td>
              <td>{{ loan.pickup_deadline || '—' }}</td>
              <td>{{ loan.status }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <button class="btn btn-outline refresh-loans" type="button" @click="library.loadLoans()">Actualiser</button>
    </div>
  </section>
</template>

<style scoped>
.account-profile { max-width: 560px; }
.account-admin-link { margin: 0 8px 8px 0; }
.refresh-loans { margin-top: 16px; }
</style>
