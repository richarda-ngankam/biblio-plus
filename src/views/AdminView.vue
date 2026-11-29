<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useLibraryStore } from '@/stores/library'

const library = useLibraryStore()
const router = useRouter()
const activeTab = ref('overview')
const loans = ref([])
const readers = ref([])
const stats = ref({ books: 0, availableBooks: 0, activeLoans: 0, overdueLoans: 0, todayReservations: 0, readers: 0 })
const searchBooks = ref('')
const searchLoans = ref('')
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const success = ref('')
const editingBookId = ref(null)
const bookFormOpen = ref(false)
const bookForm = ref(emptyBook())
const weeklyBookIds = ref([])
const weeklyNote = ref('')
const weeklyLimitMessage = ref('')
const weeklyPreviewBooks = computed(() => weeklyBookIds.value
  .map((id) => library.books.find((book) => book.id === id))
  .filter(Boolean))

function emptyBook() {
  return {
    title: '',
    author: '',
    category: '',
    year: '',
    cover: '',
    summary: '',
    state: 'disponible',
  }
}

const filteredBooks = computed(() => {
  const search = searchBooks.value.trim().toLocaleLowerCase('fr')
  if (!search) return library.books
  return library.books.filter((book) =>
    `${book.title} ${book.author} ${book.category ?? ''}`.toLocaleLowerCase('fr').includes(search),
  )
})

const filteredLoans = computed(() => {
  const search = searchLoans.value.trim().toLocaleLowerCase('fr')
  if (!search) return loans.value
  return loans.value.filter((loan) =>
    `${loan.ticket_number} ${loan.books?.title ?? ''} ${loan.profiles?.full_name ?? ''} ${loan.status}`
      .toLocaleLowerCase('fr')
      .includes(search),
  )
})

watch(
  () => library.isAdmin,
  (authorized) => {
    if (!authorized && library.initialized) router.replace('/compte')
  },
)

onMounted(async () => {
  await library.initialize()
  if (!library.user) {
    await router.replace({ name: 'login', query: { redirect: '/admin' } })
    return
  }
  if (!library.isAdmin) {
    await router.replace('/compte')
    return
  }
  await refreshDashboard()
})

async function refreshDashboard() {
  loading.value = true
  error.value = ''
  try {
    const [, data, selection] = await Promise.all([
      library.loadBooks(),
      library.loadAdminData(),
      library.loadWeeklySelection(),
    ])
    loans.value = data.loans
    readers.value = data.profiles
    stats.value = data.stats
    weeklyBookIds.value = selection.books.map((book) => book.id)
    weeklyNote.value = selection.note
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Impossible de charger le tableau de bord.'
  } finally {
    loading.value = false
  }
}

function toggleWeeklyBook(bookId, event) {
  weeklyLimitMessage.value = ''
  if (event.target.checked) {
    if (weeklyBookIds.value.length >= 4) {
      event.target.checked = false
      weeklyLimitMessage.value = '4 livres maximum'
      return
    }
    weeklyBookIds.value = [...weeklyBookIds.value, bookId]
  } else {
    weeklyBookIds.value = weeklyBookIds.value.filter((id) => id !== bookId)
  }
}

async function saveWeeklySelection() {
  saving.value = true
  error.value = ''
  success.value = ''
  try {
    const selection = await library.saveWeeklySelection(weeklyBookIds.value, weeklyNote.value)
    weeklyBookIds.value = selection.books.map((book) => book.id)
    weeklyNote.value = selection.note
    weeklyLimitMessage.value = ''
    success.value = 'Sélection de la semaine enregistrée.'
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Impossible d’enregistrer la sélection de la semaine.'
  } finally {
    saving.value = false
  }
}

async function resetDemoData() {
  if (!window.confirm('Réinitialiser les livres, comptes, favoris et emprunts de démonstration sur ce navigateur ?')) return
  saving.value = true
  error.value = ''
  success.value = ''
  try {
    await library.resetDemoData()
    await refreshDashboard()
    success.value = 'Données de démonstration réinitialisées.'
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Impossible de réinitialiser les données de démonstration.'
  } finally {
    saving.value = false
  }
}

function startNewBook() {
  editingBookId.value = null
  bookForm.value = emptyBook()
  bookFormOpen.value = true
  error.value = ''
  success.value = ''
  activeTab.value = 'books'
}

function editBook(book) {
  editingBookId.value = book.id
  bookFormOpen.value = true
  bookForm.value = {
    title: book.title,
    author: book.author,
    category: book.category ?? '',
    year: book.year ?? '',
    cover: book.cover ?? '',
    summary: book.summary ?? '',
    state: book.state,
  }
  error.value = ''
  success.value = ''
}

function cancelBookEdit() {
  editingBookId.value = null
  bookFormOpen.value = false
  bookForm.value = emptyBook()
}

async function saveBook() {
  saving.value = true
  error.value = ''
  success.value = ''
  try {
    const book = {
      title: bookForm.value.title.trim(),
      author: bookForm.value.author.trim(),
      category: bookForm.value.category.trim() || null,
      year: bookForm.value.year ? Number(bookForm.value.year) : null,
      cover: bookForm.value.cover.trim() || null,
      summary: bookForm.value.summary.trim() || null,
      state: bookForm.value.state,
    }
    await library.saveBook(editingBookId.value, book)
    await refreshDashboard()
    success.value = editingBookId.value === null ? 'Livre ajouté au catalogue.' : 'Livre modifié.'
    cancelBookEdit()
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Impossible d’enregistrer ce livre.'
  } finally {
    saving.value = false
  }
}

async function removeBook(book) {
  if (!window.confirm(`Supprimer « ${book.title} » du catalogue ?`)) return

  error.value = ''
  success.value = ''
  try {
    await library.deleteBook(book.id)
    await refreshDashboard()
    success.value = 'Livre supprimé du catalogue.'
  } catch (reason) {
    error.value = reason instanceof Error
      ? reason.message
      : 'Impossible de supprimer ce livre. Vérifiez qu’il n’est lié à aucune réservation.'
  }
}

async function changeLoanStatus(loan, status) {
  error.value = ''
  success.value = ''
  try {
    await library.updateAdminLoan(loan.id, status)
    const updated = loans.value.find((item) => item.id === loan.id)
    if (updated) {
      updated.status = status
      if (status === 'emprunte') {
        updated.borrowed_at = new Date().toISOString().slice(0, 10)
      } else if (status === 'rendu') {
        updated.returned_at = new Date().toISOString().slice(0, 10)
      }
    }
    success.value = `Réservation ${loan.ticket_number} mise à jour.`
    await library.loadAdminData().then((data) => {
      loans.value = data.loans
      stats.value = data.stats
    })
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Impossible de modifier cette réservation.'
  }
}

function statusLabel(status) {
  return {
    reserve: 'Réservé',
    emprunte: 'Emprunté',
    rendu: 'Rendu',
    annule: 'Annulé',
  }[status] ?? status
}

function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('fr-FR').format(new Date(`${value.slice(0, 10)}T00:00:00`))
}
</script>

<template>
  <section class="container section-block admin-page">
    <header class="admin-heading">
      <div>
        <p class="admin-eyebrow">Biblio+ · Gestion</p>
        <h1>Tableau de bord</h1>
      </div>
      <div class="admin-heading-actions">
        <button class="btn btn-ghost" type="button" :disabled="saving" @click="resetDemoData">Réinitialiser les données de démo</button>
        <button class="btn btn-outline" type="button" :disabled="loading" @click="refreshDashboard">
          <i class="fa-solid fa-rotate" aria-hidden="true"></i>
          Actualiser
        </button>
      </div>
    </header>

    <p class="book-meta data-note">Données de démonstration enregistrées dans ce navigateur.</p>
    <p v-if="error" class="form-error admin-notice" role="alert">{{ error }}</p>
    <p v-if="success" class="modal-message admin-notice" role="status">{{ success }}</p>
    <p v-if="loading" class="card admin-loading" role="status">Chargement des données…</p>

    <nav class="admin-tabs" aria-label="Sections d’administration">
      <button
        v-for="tab in [
          { id: 'overview', label: 'Vue d’ensemble', icon: 'fa-chart-pie' },
          { id: 'books', label: 'Catalogue', icon: 'fa-book' },
          { id: 'loans', label: 'Réservations', icon: 'fa-book-open-reader' },
          { id: 'weekly', label: 'Sélection de la semaine', icon: 'fa-bookmark' },
          { id: 'readers', label: 'Lecteurs', icon: 'fa-users' },
        ]"
        :key="tab.id"
        class="btn btn-sm"
        :class="activeTab === tab.id ? 'btn-primary' : 'btn-ghost'"
        type="button"
        @click="activeTab = tab.id; error = ''; success = ''"
      >
        <i class="fa-solid" :class="tab.icon" aria-hidden="true"></i>
        {{ tab.label }}
      </button>
    </nav>

    <section v-if="activeTab === 'overview'" aria-labelledby="overview-title">
      <h2 id="overview-title" class="sr-only">Vue d’ensemble</h2>
      <div class="admin-stat-grid">
        <article class="card admin-stat">
          <span class="admin-stat-icon"><i class="fa-solid fa-book" aria-hidden="true"></i></span>
          <div><p>Livres au catalogue</p><strong>{{ stats.books }}</strong></div>
        </article>
        <article class="card admin-stat">
          <span class="admin-stat-icon"><i class="fa-solid fa-book-open-reader" aria-hidden="true"></i></span>
          <div><p>Emprunts en cours</p><strong>{{ stats.activeLoans }}</strong></div>
        </article>
        <article class="card admin-stat">
          <span class="admin-stat-icon"><i class="fa-solid fa-clock" aria-hidden="true"></i></span>
          <div><p>Retards</p><strong>{{ stats.overdueLoans }}</strong></div>
        </article>
        <article class="card admin-stat">
          <span class="admin-stat-icon"><i class="fa-solid fa-bookmark" aria-hidden="true"></i></span>
          <div><p>Réservations du jour</p><strong>{{ stats.todayReservations }}</strong></div>
        </article>
        <article class="card admin-stat">
          <span class="admin-stat-icon"><i class="fa-solid fa-book-open" aria-hidden="true"></i></span>
          <div><p>Disponibles</p><strong>{{ stats.availableBooks }}</strong></div>
        </article>
        <article class="card admin-stat">
          <span class="admin-stat-icon"><i class="fa-solid fa-users" aria-hidden="true"></i></span>
          <div><p>Comptes de démonstration</p><strong>{{ stats.readers }}</strong></div>
        </article>
      </div>

      <section class="card admin-recent">
        <div class="section-header">
          <div><h2>Activité récente</h2><p class="book-meta">Emprunts et réservations les plus récents</p></div>
          <button class="btn btn-outline btn-sm" type="button" @click="activeTab = 'loans'">Voir les réservations</button>
        </div>
        <div v-if="loans.length === 0" class="empty-state">Aucune réservation pour le moment.</div>
        <div v-else class="table-responsive">
          <table>
            <thead><tr><th>Ticket</th><th>Livre</th><th>Lecteur</th><th>Date</th><th>Statut</th></tr></thead>
            <tbody>
              <tr v-for="loan in loans.slice(0, 5)" :key="loan.id">
                <td><strong>{{ loan.ticket_number }}</strong></td>
                <td>{{ loan.books?.title ?? 'Livre supprimé' }}</td>
                <td>{{ loan.profiles?.full_name ?? 'Lecteur' }}</td>
                <td>{{ formatDate(loan.reserved_at) }}</td>
                <td><span class="status-pill" :class="`status-${loan.status}`">{{ statusLabel(loan.status) }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </section>

    <section v-else-if="activeTab === 'weekly'" aria-labelledby="weekly-admin-title">
      <div class="section-header admin-section-header">
        <div>
          <h2 id="weekly-admin-title">Sélection de la semaine</h2>
          <p class="book-meta">Choisissez les livres mis en avant sur la page d’accueil.</p>
        </div>
      </div>

      <form class="card admin-weekly-form" @submit.prevent="saveWeeklySelection">
        <fieldset class="weekly-book-picker">
          <legend class="form-label">Livres à inclure</legend>
          <label v-for="book in library.books" :key="book.id" class="weekly-admin-option" :for="`weekly-book-${book.id}`">
            <input
              :id="`weekly-book-${book.id}`"
              type="checkbox"
              :checked="weeklyBookIds.includes(book.id)"
              @change="toggleWeeklyBook(book.id, $event)"
            />
            <span>
              <strong>{{ book.title }}</strong>
              <small>{{ book.author }} · {{ statusLabel(book.state) }}</small>
            </span>
          </label>
          <p v-if="weeklyLimitMessage" id="weekly-limit-message" class="form-error weekly-limit-message" role="status">{{ weeklyLimitMessage }}</p>
        </fieldset>

        <div class="weekly-note-form">
          <label class="form-label" for="weekly-librarian-note">Mot du bibliothécaire</label>
          <textarea
            id="weekly-librarian-note"
            v-model="weeklyNote"
            class="textarea"
            maxlength="200"
            rows="4"
            aria-describedby="weekly-note-count"
          ></textarea>
          <p id="weekly-note-count" class="book-meta weekly-note-count">{{ weeklyNote.length }} / 200 caractères</p>
        </div>

        <button class="btn btn-primary" type="submit" :disabled="saving">
          {{ saving ? 'Enregistrement…' : 'Enregistrer la sélection' }}
        </button>
      </form>

      <section class="card weekly-preview-section" aria-labelledby="weekly-preview-title">
        <h3 id="weekly-preview-title">Aperçu des livres choisis</h3>
        <ul v-if="weeklyPreviewBooks.length" class="weekly-preview-list">
          <li v-for="book in weeklyPreviewBooks" :key="book.id" class="weekly-preview-book">
            <img v-if="book.cover" :src="book.cover" :alt="`Couverture de ${book.title}`" loading="lazy" />
            <div>
              <strong>{{ book.title }}</strong>
              <span>{{ book.author }}</span>
              <span class="book-meta">{{ statusLabel(book.state) }}</span>
            </div>
          </li>
        </ul>
        <p v-else class="book-meta">Aucun livre choisi.</p>
      </section>
    </section>

    <section v-else-if="activeTab === 'books'" aria-labelledby="books-title">
      <div class="section-header admin-section-header">
        <div><h2 id="books-title">Gestion du catalogue</h2><p class="book-meta">Ajouter, modifier ou supprimer les ouvrages.</p></div>
        <button class="btn btn-primary" type="button" @click="startNewBook">
          <i class="fa-solid fa-plus" aria-hidden="true"></i> Ajouter un livre
        </button>
      </div>

      <form v-if="bookFormOpen" class="card admin-book-form" @submit.prevent="saveBook">
        <h3>{{ editingBookId === null ? 'Nouvel ouvrage' : 'Modifier l’ouvrage' }}</h3>
        <div class="admin-form-grid">
          <div class="form-group">
            <label class="form-label" for="book-title">Titre</label>
            <input id="book-title" v-model="bookForm.title" class="input" maxlength="200" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="book-author">Auteur</label>
            <input id="book-author" v-model="bookForm.author" class="input" maxlength="150" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="book-category">Catégorie</label>
            <input id="book-category" v-model="bookForm.category" class="input" maxlength="80" />
          </div>
          <div class="form-group">
            <label class="form-label" for="book-year">Année de publication</label>
            <input id="book-year" v-model="bookForm.year" class="input" type="number" min="0" max="9999" />
          </div>
          <div class="form-group">
            <label class="form-label" for="book-state">Disponibilité</label>
            <select
              id="book-state"
              v-model="bookForm.state"
              class="select"
              :disabled="bookForm.state === 'reserve' || bookForm.state === 'emprunte'"
              required
            >
              <option value="disponible">Disponible</option>
              <option value="indisponible">Indisponible</option>
              <option v-if="bookForm.state === 'reserve'" value="reserve">Réservé — géré par les réservations</option>
              <option v-if="bookForm.state === 'emprunte'" value="emprunte">Emprunté — géré par les réservations</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="book-cover">URL de couverture (facultatif)</label>
            <input id="book-cover" v-model="bookForm.cover" class="input" type="url" />
          </div>
          <div class="form-group admin-form-wide">
            <label class="form-label" for="book-summary">Résumé</label>
            <textarea id="book-summary" v-model="bookForm.summary" class="textarea" maxlength="2000" rows="3"></textarea>
          </div>
        </div>
        <div class="admin-form-actions">
          <button class="btn btn-primary" type="submit" :disabled="saving">
            {{ saving ? 'Enregistrement…' : editingBookId === null ? 'Ajouter au catalogue' : 'Enregistrer les modifications' }}
          </button>
          <button class="btn btn-ghost" type="button" @click="cancelBookEdit">Annuler</button>
        </div>
      </form>

      <div class="filters-bar admin-filter">
        <div class="form-group">
          <label class="form-label" for="book-search">Rechercher un livre</label>
          <input id="book-search" v-model="searchBooks" class="input" type="search" placeholder="Titre, auteur, catégorie…" />
        </div>
      </div>
      <div v-if="filteredBooks.length === 0" class="card empty-state">Aucun ouvrage trouvé.</div>
      <div v-else class="table-responsive card admin-table-card">
        <table>
          <thead><tr><th>Titre</th><th>Auteur</th><th>Catégorie</th><th>Année</th><th>État</th><th>Actions</th></tr></thead>
          <tbody>
            <tr v-for="book in filteredBooks" :key="book.id">
              <td><strong>{{ book.title }}</strong></td>
              <td>{{ book.author }}</td>
              <td>{{ book.category || '—' }}</td>
              <td>{{ book.year || '—' }}</td>
              <td><span class="status-pill" :class="`status-${book.state}`">{{ statusLabel(book.state) }}</span></td>
              <td class="admin-row-actions">
                <button class="btn btn-ghost btn-sm" type="button" :aria-label="`Modifier ${book.title}`" @click="editBook(book)">Modifier</button>
                <button class="btn btn-ghost btn-sm admin-delete" type="button" :aria-label="`Supprimer ${book.title}`" @click="removeBook(book)">Supprimer</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-else-if="activeTab === 'loans'" aria-labelledby="loans-title">
      <div class="section-header admin-section-header">
        <div><h2 id="loans-title">Réservations et emprunts</h2><p class="book-meta">Valider les retraits, annuler les réservations et enregistrer les retours.</p></div>
      </div>
      <div class="filters-bar admin-filter">
        <div class="form-group">
          <label class="form-label" for="loan-search">Rechercher une réservation</label>
          <input id="loan-search" v-model="searchLoans" class="input" type="search" placeholder="Ticket, livre, lecteur…" />
        </div>
      </div>
      <div v-if="filteredLoans.length === 0" class="card empty-state">Aucune réservation trouvée.</div>
      <div v-else class="table-responsive card admin-table-card">
        <table>
          <thead><tr><th>Ticket / dates</th><th>Ouvrage</th><th>Lecteur</th><th>Statut</th><th>Opérations</th></tr></thead>
          <tbody>
            <tr v-for="loan in filteredLoans" :key="loan.id">
              <td>
                <strong>{{ loan.ticket_number }}</strong><br />
                <small>Réservé le {{ formatDate(loan.reserved_at) }}</small>
                <small v-if="loan.due_at"><br />Retour prévu le {{ formatDate(loan.due_at) }}</small>
              </td>
              <td>{{ loan.books?.title ?? 'Livre supprimé' }}<br /><small>{{ loan.books?.author }}</small></td>
              <td>{{ loan.profiles?.full_name ?? 'Lecteur' }}</td>
              <td><span class="status-pill" :class="`status-${loan.status}`">{{ statusLabel(loan.status) }}</span></td>
              <td class="admin-row-actions">
                <template v-if="loan.status === 'reserve'">
                  <button class="btn btn-outline btn-sm" type="button" @click="changeLoanStatus(loan, 'emprunte')">Valider le retrait</button>
                  <button class="btn btn-ghost btn-sm admin-delete" type="button" @click="changeLoanStatus(loan, 'annule')">Annuler</button>
                </template>
                <button v-else-if="loan.status === 'emprunte'" class="btn btn-outline btn-sm" type="button" @click="changeLoanStatus(loan, 'rendu')">Enregistrer le retour</button>
                <span v-else>—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-else aria-labelledby="readers-title">
      <div class="section-header admin-section-header">
        <div><h2 id="readers-title">Comptes lecteurs</h2><p class="book-meta">Liste des comptes et de leurs rôles.</p></div>
      </div>
      <div v-if="readers.length === 0" class="card empty-state">Aucun compte lecteur enregistré.</div>
      <div v-else class="table-responsive card admin-table-card">
        <table>
          <thead><tr><th>Nom</th><th>Rôle</th></tr></thead>
          <tbody>
            <tr v-for="reader in readers" :key="reader.id">
              <td>{{ reader.full_name }}</td>
              <td>{{ reader.role === 'admin' ? 'Administrateur' : 'Lecteur' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </section>
</template>

<style scoped>
.admin-page { max-width: 1240px; }
.admin-heading, .admin-section-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; }
.admin-heading-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.admin-heading { margin-bottom: 20px; }
.admin-heading h1, .admin-section-header h2 { margin-bottom: 4px; }
.data-note { margin: -12px 0 16px; font-size: .88rem; }
.admin-eyebrow { margin-bottom: 4px; color: var(--green-deep); font-size: .82rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.admin-notice { margin-bottom: 16px; }
.admin-loading { margin-bottom: 16px; }
.admin-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px; }
.admin-stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 16px; margin-bottom: 24px; }
.admin-stat { display: flex; align-items: center; gap: 14px; }
.admin-stat-icon { display: grid; width: 48px; height: 48px; flex: 0 0 48px; place-items: center; border-radius: 50%; background: var(--green-pale); color: var(--green-deep); }
.admin-stat p { margin: 0; color: var(--text-muted); font-size: .88rem; }
.admin-stat strong { font-size: 1.65rem; line-height: 1.2; }
.admin-recent, .admin-book-form { margin-bottom: 24px; }
.admin-weekly-form, .weekly-preview-section { margin-bottom: 24px; }
.weekly-book-picker { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px 16px; margin: 0 0 20px; padding: 0; border: 0; }
.weekly-book-picker legend { grid-column: 1 / -1; }
.weekly-admin-option { display: flex; min-height: 52px; align-items: center; gap: 10px; padding: 8px; border: 1px solid var(--border-color); border-radius: var(--radius); cursor: pointer; }
.weekly-admin-option input { width: 20px; height: 20px; flex: 0 0 20px; accent-color: var(--green-deep); }
.weekly-admin-option span, .weekly-preview-book div { display: flex; min-width: 0; flex-direction: column; }
.weekly-admin-option small { color: var(--text-muted); }
.weekly-limit-message { grid-column: 1 / -1; margin: 0; }
.weekly-note-form { margin-bottom: 16px; }
.weekly-note-count { margin: 4px 0 0; text-align: right; }
.weekly-preview-section h3 { margin-bottom: 16px; }
.weekly-preview-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin: 0; padding: 0; list-style: none; }
.weekly-preview-book { display: flex; min-width: 0; align-items: center; gap: 12px; padding: 10px; border: 1px solid var(--border-color); border-radius: var(--radius); background: var(--bg-surface); }
.weekly-preview-book img { width: 56px; height: 84px; flex: 0 0 56px; border-radius: 4px; object-fit: cover; }
.weekly-preview-book span { color: var(--text-muted); font-size: .88rem; }
.admin-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 16px; }
.admin-form-wide { grid-column: 1 / -1; }
.admin-form-actions, .admin-row-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.admin-filter { grid-template-columns: minmax(240px, 1fr); margin-top: 20px; }
.admin-filter .form-group { margin: 0; }
.admin-table-card { padding: 8px 18px; }
.admin-delete { color: #b91c1c; }
.status-annule { background: #e5e7eb; color: #374151; }
.status-rendu { background: var(--green-pale); color: var(--green-deep); }
.status-indisponible { background: #e5e7eb; color: #374151; }
.admin-recent .section-header { margin-bottom: 8px; }
td small { color: var(--text-muted); }
@media (max-width: 600px) {
  .admin-stat-grid, .admin-form-grid { grid-template-columns: 1fr; }
  .admin-form-wide { grid-column: auto; }
  .admin-tabs .btn { flex: 1 1 calc(50% - 8px); }
}
</style>
