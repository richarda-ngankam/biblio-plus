<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useLibraryStore } from '@/stores/library'
import { featuredEvents } from '@/data/events'
import BookGrid from '@/components/BookGrid.vue'

const library = useLibraryStore()
const router = useRouter()
const query = ref('')
const featuredBooks = computed(() => library.books.slice(0, 6))

function searchCatalog() {
  router.push({ name: 'catalogue', query: query.value.trim() ? { q: query.value.trim() } : {} })
}
</script>

<template>
  <section class="hero-banner" aria-labelledby="hero-title">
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

  <section class="section-block container" aria-labelledby="featured-title">
    <div class="section-header">
      <h2 id="featured-title">Livres à la une</h2>
    </div>
    <p v-if="library.loadingBooks" class="book-meta" role="status">Chargement du catalogue…</p>
    <div v-else-if="featuredBooks.length">
      <BookGrid :books="featuredBooks" />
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

.events-preview {
  padding-top: var(--space-2);
}
</style>
