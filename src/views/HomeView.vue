<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useLibraryStore } from '@/stores/library'
import { featuredEvents } from '@/data/events'
import BookGrid from '@/components/BookGrid.vue'

const library = useLibraryStore()
const router = useRouter()
const query = ref('')
const featured = ref(null)
const featuredBooks = computed(() => library.books.slice(0, 8))

function searchCatalog() {
  router.push({ name: 'catalogue', query: query.value.trim() ? { q: query.value.trim() } : {} })
}

function scrollFeatured(distance) {
  featured.value?.querySelector('.carousel-track')?.scrollBy({ left: distance, behavior: 'smooth' })
}
</script>

<template>
  <section class="hero-banner">
    <svg class="hero-shelves-bg" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect x="40" y="30" width="24" height="110" rx="4" fill="#1f6f54" />
      <rect x="70" y="45" width="30" height="95" rx="4" fill="#f4a98a" />
      <rect x="106" y="25" width="22" height="115" rx="4" fill="#1f2d3d" />
      <rect x="136" y="40" width="28" height="100" rx="4" fill="#1f6f54" />
      <rect x="20" y="140" width="1160" height="10" rx="5" fill="#1f6f54" />
      <rect x="960" y="35" width="26" height="105" rx="4" fill="#f4a98a" />
      <rect x="994" y="20" width="32" height="120" rx="4" fill="#1f6f54" />
      <rect x="1034" y="42" width="24" height="98" rx="4" fill="#1f2d3d" />
      <rect x="80" y="180" width="32" height="100" rx="4" fill="#f4a98a" />
      <rect x="120" y="170" width="24" height="110" rx="4" fill="#1f6f54" />
      <rect x="1020" y="175" width="28" height="105" rx="4" fill="#1f6f54" />
      <rect x="1056" y="185" width="34" height="95" rx="4" fill="#f4a98a" />
      <rect x="20" y="280" width="1160" height="10" rx="5" fill="#1f6f54" />
    </svg>
    <div class="container">
      <div class="hero-content-box">
        <h1>Votre bibliothèque municipale, ouverte sur le monde</h1>
        <p>Explorez nos collections numériques et papier, réservez vos ouvrages en un clic et participez à la vie
          culturelle locale.</p>
        <form class="hero-search-form" role="search" @submit.prevent="searchCatalog">
          <label class="sr-only" for="hero-search">Rechercher un titre ou un auteur</label>
          <input id="hero-search" v-model="query" class="input" type="search"
            placeholder="Rechercher un titre, un auteur…" />
          <button class="btn btn-primary" type="submit">Rechercher</button>
        </form>
      </div>
    </div>
  </section>

  <section class="section-block container">
    <div class="section-header">
      <h2>Livres à la une</h2>
      <div class="carousel-controls">
        <button class="btn btn-outline btn-sm" type="button" aria-label="Faire défiler les livres vers la gauche"
          @click="scrollFeatured(-270)"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
        <button class="btn btn-outline btn-sm" type="button" aria-label="Faire défiler les livres vers la droite"
          @click="scrollFeatured(270)"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
      </div>
    </div>
    <p v-if="library.loadingBooks" class="book-meta" role="status">Chargement du catalogue…</p>
    <div v-else-if="featuredBooks.length" ref="featured">
      <BookGrid :books="featuredBooks" horizontal />
    </div>
    <div v-else class="card empty-state">
      <p>Aucun livre à afficher. Vérifiez que la table <code>books</code> contient des ouvrages dans Supabase.</p>
      <RouterLink class="btn btn-outline" to="/catalogue">Parcourir le catalogue</RouterLink>
    </div>
  </section>

  <section class="section-block container events-preview">
    <div class="section-header">
      <h2>Événements à venir</h2>
      <RouterLink class="btn btn-secondary btn-sm" to="/evenements">Voir tous les événements →</RouterLink>
    </div>
    <div class="events-grid">
      <article v-for="event in featuredEvents" :key="event.id" class="card">
        <span class="event-tag">{{ event.type }}</span>
        <h3>{{ event.title }}</h3>
        <p class="book-meta"><i class="fa-solid fa-calendar-days" aria-hidden="true"></i> {{ event.date }} · <i
            class="fa-solid fa-clock" aria-hidden="true"></i> {{ event.time }}</p>
        <p class="book-meta"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> {{ event.location }}</p>
        <p>{{ event.description }}</p>
      </article>
    </div>
    <p class="events-note"></p>
  </section>
</template>

<style scoped>
.carousel-controls {
  display: flex;
  gap: 8px;
}

.events-preview {
  padding-top: 10px;
}

.events-note {
  margin: 14px 0 0;
  color: var(--text-muted);
  font-size: .82rem;
}
</style>
