<script setup>
import { nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useLibraryStore } from '@/stores/library'

const library = useLibraryStore()
const router = useRouter()
const tab = ref('profile')
const printableLoan = ref(null)

onMounted(async () => {
  await library.initialize()
  if (!library.user) {
    await router.replace({ name: 'login', query: { redirect: '/compte' } })
    return
  }
  try {
    await library.loadLoans()
  } catch {
    // Le store expose l’erreur dans la notification de l’application.
  }
})

async function logout() {
  try {
    await library.signOut()
    await router.replace('/')
  } catch {
    // Le store expose l’erreur d’authentification dans la notification de l’application.
  }
}

async function cancelLoan(loan) {
  try {
    await library.updateAdminLoan(loan.id, 'annule')
  } catch {
    // Le store expose l’erreur de réservation dans la notification de l’application.
  }
}

async function printLoan(loan) {
  printableLoan.value = loan
  await nextTick()
  window.print()
}

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('fr-FR').format(new Date(`${value.slice(0, 10)}T00:00:00`))
}

function statusLabel(status) {
  return { reserve: 'Réservé', emprunte: 'Emprunté', rendu: 'Rendu', annule: 'Annulé' }[status] ?? status
}

function isOverdue(loan) {
  return loan.status === 'emprunte' && Boolean(loan.due_at) && loan.due_at < new Date().toISOString().slice(0, 10)
}
</script>

<template>
  <section class="container section-block account-page">
    <h1>Mon espace lecteur</h1>
    <div class="account-tabs" role="tablist" aria-label="Sections du compte">
      <button class="btn btn-sm" :class="tab === 'profile' ? 'btn-primary' : 'btn-ghost'" role="tab" :aria-selected="tab === 'profile'" @click="tab = 'profile'">Profil</button>
      <button class="btn btn-sm" :class="tab === 'reservations' ? 'btn-primary' : 'btn-ghost'" role="tab" :aria-selected="tab === 'reservations'" @click="tab = 'reservations'">Mes prêts et réservations</button>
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
        <p>Aucune réservation ni aucun emprunt enregistré pour ce compte.</p>
      </div>
      <div v-else class="table-responsive card">
        <table>
          <thead><tr><th>Code et dates</th><th>Ouvrage</th><th>État</th><th>Actions</th></tr></thead>
          <tbody>
            <tr v-for="loan in library.loans" :key="loan.id">
              <td>
                <strong>{{ loan.ticket_number }}</strong><br />
                <small>Réservé le {{ formatDate(loan.reserved_at) }}</small>
                <small v-if="loan.pickup_deadline"><br />Retrait avant le {{ formatDate(loan.pickup_deadline) }}</small>
                <small v-if="loan.due_at"><br />Retour prévu le {{ formatDate(loan.due_at) }}</small>
                <strong v-if="isOverdue(loan)" class="account-overdue"><br />En retard</strong>
              </td>
              <td>{{ loan.books?.title || 'Ouvrage' }}<br /><small>{{ loan.books?.author }}</small></td>
              <td><span class="status-pill" :class="`status-${loan.status}`">{{ statusLabel(loan.status) }}</span></td>
              <td class="account-actions">
                <button class="btn btn-outline btn-sm" type="button" @click="printLoan(loan)">Imprimer la fiche</button>
                <button v-if="loan.status === 'reserve'" class="btn btn-ghost btn-sm" type="button" @click="cancelLoan(loan)">Annuler la réservation</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <button class="btn btn-outline refresh-loans" type="button" @click="library.loadLoans()">Actualiser</button>
    </div>

    <section v-if="printableLoan" class="print-ticket" aria-label="Fiche de retrait imprimable">
      <h1>Biblio+ — Fiche de réservation</h1>
      <p><strong>Ticket :</strong> {{ printableLoan.ticket_number }}</p>
      <p><strong>Lecteur :</strong> {{ library.profile?.full_name || library.user?.email }}</p>
      <p><strong>Ouvrage :</strong> {{ printableLoan.books?.title || 'Ouvrage' }}</p>
      <p><strong>Date limite de retrait :</strong> {{ formatDate(printableLoan.pickup_deadline) }}</p>
    </section>
  </section>
</template>

<style scoped>
.account-profile { max-width: 560px; }
.account-admin-link { margin: 0 8px 8px 0; }
.account-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.account-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.account-overdue { color: #a12f22; }
.refresh-loans { margin-top: 16px; }
.print-ticket { display: none; }
@media print {
  :global(body *) { visibility: hidden !important; }
  .print-ticket, .print-ticket * { visibility: visible !important; }
  .print-ticket { position: fixed; inset: 0; display: block; padding: 32px; color: #111; background: #fff; font: 12pt/1.6 serif; }
}
</style>
