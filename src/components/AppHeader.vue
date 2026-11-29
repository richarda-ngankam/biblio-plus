<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useLibraryStore } from '@/stores/library'

const route = useRoute()
const library = useLibraryStore()
const menuOpen = ref(false)
const darkTheme = ref(false)

onMounted(() => {
  const savedTheme = localStorage.getItem('biblio-theme')
  darkTheme.value = savedTheme ? savedTheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme = darkTheme.value ? 'dark' : 'light'
})

function toggleTheme() {
  darkTheme.value = !darkTheme.value
  document.documentElement.dataset.theme = darkTheme.value ? 'dark' : 'light'
  localStorage.setItem('biblio-theme', darkTheme.value ? 'dark' : 'light')
}
</script>

<template>
  <header class="site-header">
    <div class="container nav-bar">
      <RouterLink to="/" class="brand" @click="menuOpen = false">
        <span class="brand-icon" aria-hidden="true">B+</span>
        <span>Biblio+</span>
      </RouterLink>

      <nav aria-label="Navigation principale">
        <div id="primary-nav-menu" class="nav-menu" :class="{ open: menuOpen }">
          <RouterLink to="/" class="nav-link" :class="{ active: route.path === '/' }" @click="menuOpen = false">Accueil</RouterLink>
          <RouterLink to="/catalogue" class="nav-link" :class="{ active: route.path === '/catalogue' }" @click="menuOpen = false">Catalogue</RouterLink>
          <RouterLink to="/favoris" class="nav-link" :class="{ active: route.path === '/favoris' }" @click="menuOpen = false">
            Favoris <span class="badge-count" aria-label="Nombre de favoris">{{ library.favoriteIds.length }}</span>
          </RouterLink>
          <RouterLink to="/evenements" class="nav-link" :class="{ active: route.path === '/evenements' }" @click="menuOpen = false">Événements</RouterLink>
          <RouterLink to="/contact" class="nav-link" :class="{ active: route.path === '/contact' }" @click="menuOpen = false">Contact</RouterLink>
          <RouterLink v-if="library.isAdmin" to="/admin" class="nav-link" :class="{ active: route.path.startsWith('/admin') }" @click="menuOpen = false">Administration</RouterLink>
          <RouterLink
            :to="library.user ? '/compte' : '/connexion'"
            class="nav-link"
            :class="{ active: route.path === '/compte' || route.path === '/connexion' }"
            @click="menuOpen = false"
          >{{ library.user ? 'Mon compte' : 'Connexion' }}</RouterLink>
        </div>
      </nav>

      <div class="nav-actions">
        <button class="btn btn-ghost btn-sm" type="button" aria-label="Basculer le thème clair ou sombre" @click="toggleTheme">
          <i :class="['fa-solid', darkTheme ? 'fa-sun' : 'fa-moon']" aria-hidden="true"></i>
        </button>
        <button
          class="btn btn-ghost btn-sm burger-btn"
          type="button"
          aria-label="Ouvrir ou fermer le menu"
          aria-controls="primary-nav-menu"
          :aria-expanded="menuOpen"
          @click="menuOpen = !menuOpen"
        ><i class="fa-solid fa-bars" aria-hidden="true"></i></button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header { position: sticky; top: 0; z-index: 100; border-bottom: 1px solid var(--border-color); background: var(--bg-surface); box-shadow: var(--shadow-sm); }
.nav-bar { position: relative; display: flex; min-height: 68px; align-items: center; justify-content: space-between; gap: 12px; }
.brand { display: inline-flex; min-height: 44px; align-items: center; gap: 10px; color: var(--green-deep); font-family: var(--font-serif); font-size: 1.5rem; font-weight: 700; text-decoration: none; }
.brand-icon { display: grid; width: 34px; height: 34px; place-items: center; border-radius: 8px; background: var(--green-deep); color: #fff; font-family: var(--font-base); font-size: 1.1rem; }
.nav-actions { display: flex; align-items: center; gap: 8px; }
.nav-link { display: inline-flex; min-height: 44px; align-items: center; gap: 6px; padding: 8px 12px; border-radius: var(--radius); color: var(--text-main); font-weight: 500; text-decoration: none; }
.nav-link:hover, .nav-link.active { background: var(--green-pale); color: var(--green-deep); }
.nav-link.active { font-weight: 700; }
.badge-count { min-width: 24px; padding: 2px 8px; border-radius: 999px; background: var(--peach); color: #1f2d3d; font-size: .78rem; font-weight: 700; text-align: center; }
@media (min-width: 960px) { .nav-menu { gap: 2px; } }
</style>
