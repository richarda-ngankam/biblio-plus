<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useLibraryStore } from '@/stores/library'
import { featuredEvents } from '@/data/events'
import BookGrid from '@/components/BookGrid.vue'

const library = useLibraryStore()
const router = useRouter()
const query = ref('')
const featuredBooks = computed(() => library.books.slice(0, 6))
const weeklyBooks = computed(() => library.weeklySelection?.books ?? [])
const weeklyBookIds = computed(() => weeklyBooks.value.map((book) => book.id))
const weeklyRangeLabel = computed(() => {
  const selection = library.weeklySelection
  if (!selection) return ''
  const format = (value, includeYear = false) => new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    ...(includeYear ? { year: 'numeric' } : {}),
  }).format(new Date(`${value}T12:00:00`))
  const differentYear = selection.weekStart.slice(0, 4) !== selection.weekEnd.slice(0, 4)
  return `Semaine du ${format(selection.weekStart, differentYear)} au ${format(selection.weekEnd, differentYear)}`
})

onMounted(() => { void library.initialize() })

function searchCatalog() {
  router.push({ name: 'catalogue', query: query.value.trim() ? { q: query.value.trim() } : {} })
}
</script>

<template>
  <section class="hero-banner" aria-labelledby="hero-title">
    <img
      class="hero-image"
      :src="'/hero-bibliotheque.webp'"
      :srcset="'/hero-bibliotheque-800.webp 800w, /hero-bibliotheque.webp 2172w'"
      sizes="100vw"
      alt=""
      aria-hidden="true"
      fetchpriority="high"
      decoding="async"
      width="2172"
      height="724"
    />
    <div class="container hero-content">
      <h1 id="hero-title">Votre bibliothèque municipale, ouverte sur le monde</h1>
      <p>Explorez nos collections numériques et papier, réservez vos ouvrages en un clic et participez à la vie culturelle locale.</p>
      <form class="hero-search-form" role="search" @submit.prevent="searchCatalog">
        <label class="sr-only" for="hero-search">Rechercher un titre ou un auteur</label>
        <input id="hero-search" v-model="query" class="input" type="search" placeholder="Rechercher un titre, un auteur…" />
        <button class="btn btn-primary" type="submit">Rechercher</button>
      </form>
    </div>
  </section>

  <section
    v-if="library.weeklySelection"
    class="section-block container weekly-selection"
    aria-labelledby="weekly-selection-title"
  >
    <header class="section-header weekly-selection-header">
      <div>
        <h2 id="weekly-selection-title">Sélection de la semaine</h2>
        <p class="weekly-week-range">{{ weeklyRangeLabel }}</p>
      </div>
    </header>
    <blockquote class="weekly-note">
      <p>{{ library.weeklySelection.note }}</p>
      <cite>L'équipe de la bibliothèque</cite>
    </blockquote>
    <p v-if="!weeklyBooks.length" class="book-meta" role="status">Aucun livre à présenter cette semaine.</p>
    <div v-else class="weekly-scroll">
      <BookGrid :books="weeklyBooks" :weekly-ids="weeklyBookIds" />
    </div>
    <div class="featured-cta">
      <RouterLink class="btn btn-outline" to="/catalogue">Voir tout le catalogue</RouterLink>
    </div>
  </section>

  <section class="section-block container" aria-labelledby="featured-title">
    <div class="section-header">
      <h2 id="featured-title">Livres à la une</h2>
    </div>
    <p v-if="library.loadingBooks" class="book-meta" role="status">Chargement du catalogue…</p>
    <div v-else-if="featuredBooks.length">
      <div class="featured-scroll">
        <BookGrid :books="featuredBooks" />
      </div>
      <div class="featured-cta">
        <RouterLink class="btn btn-primary" to="/catalogue">Voir le catalogue</RouterLink>
      </div>
    </div>
    <div v-else class="card empty-state">
      <p>Aucun livre à afficher pour le moment.</p>
      <RouterLink class="btn btn-outline" to="/catalogue">Voir le catalogue</RouterLink>
    </div>
  </section>

  <section class="section-block container events-preview" aria-labelledby="events-title">
    <div class="section-header">
      <h2 id="events-title">Événements à venir</h2>
      <RouterLink class="btn btn-secondary btn-sm" to="/evenements">Voir tous les événements</RouterLink>
    </div>
    <div class="events-grid">
      <article v-for="event in featuredEvents" :key="event.id" class="card">
        <span class="event-tag">{{ event.type }}</span>
        <h3>{{ event.title }}</h3>
        <p class="book-meta"><i class="fa-solid fa-calendar-days" aria-hidden="true"></i> {{ event.date }} · <i class="fa-solid fa-clock" aria-hidden="true"></i> {{ event.time }}</p>
        <p class="book-meta"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> {{ event.location }}</p>
        <p>{{ event.description }}</p>
      </article>
    </div>
  </section>
</template>

<style scoped>
.featured-cta {
  display: flex;
  justify-content: center;
  margin-top: var(--space-6);
}

.weekly-selection-header {
  align-items: baseline;
  margin-bottom: var(--space-4);
}

.weekly-selection-header h2 {
  margin-bottom: var(--space-1);
}

.weekly-week-range {
  margin: 0;
  color: var(--text-muted);
}

.weekly-note {
  margin: 0 0 var(--space-6);
  padding: var(--space-3) var(--space-5);
  border-inline-start: 3px solid var(--peach);
  color: var(--text-main);
  font-family: var(--font-serif);
}

.weekly-note p {
  margin-bottom: var(--space-2);
}

.weekly-note cite {
  color: var(--text-muted);
  font-family: var(--font-base);
  font-size: 0.88rem;
  font-style: normal;
}

.weekly-scroll {
  min-width: 0;
}

.weekly-scroll :deep(.book-grid),
.featured-scroll :deep(.book-grid) {
  grid-auto-flow: column;
  grid-auto-columns: var(--book-card-width);
  grid-template-columns: none;
  overflow-x: auto;
  overscroll-behavior-inline: contain;
  scroll-snap-type: x proximity;
  margin: 0;
  padding: 0;
  list-style: none;
}

.weekly-scroll :deep(.book-grid-item),
.featured-scroll :deep(.book-grid-item) {
  min-width: 0;
  scroll-snap-align: start;
}

.events-preview {
  padding-top: var(--space-2);
}

@media (max-width: 639px) {
  .weekly-scroll :deep(.book-grid),
  .featured-scroll :deep(.book-grid) {
    display: flex;
    gap: var(--space-4);
    padding: 2px 2px var(--space-2);
    scroll-padding-inline: 2px;
    scroll-snap-type: x mandatory;
    overscroll-behavior-inline: contain;
  }

  .weekly-scroll :deep(.book-grid-item),
  .featured-scroll :deep(.book-grid-item) {
    flex: 0 0 var(--book-card-width);
    scroll-snap-align: start;
  }
}
</style>
