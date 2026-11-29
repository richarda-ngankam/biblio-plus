import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { useLibraryStore } from '@/stores/library'

async function requireAccount(to) {
  const library = useLibraryStore()
  await library.initialize()
  if (!library.user) return { name: 'login', query: { redirect: to.fullPath } }
  return true
}

async function requireAdmin() {
  const library = useLibraryStore()
  await library.initialize()

  if (!library.user) return { name: 'login', query: { redirect: '/admin' } }
  if (!library.isAdmin) return { name: 'account' }
  return true
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/catalogue', name: 'catalogue', component: () => import('../views/CatalogView.vue') },
    { path: '/favoris', name: 'favorites', component: () => import('../views/FavoritesView.vue') },
    { path: '/connexion', name: 'login', component: () => import('../views/AuthView.vue') },
    { path: '/compte', name: 'account', component: () => import('../views/AccountView.vue'), beforeEnter: requireAccount },
    { path: '/admin', name: 'admin', component: () => import('../views/AdminView.vue'), beforeEnter: requireAdmin },
    { path: '/evenements', name: 'events', component: () => import('../views/EventsView.vue') },
    { path: '/contact', name: 'contact', component: () => import('../views/ContactView.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFoundView.vue') },
  ],
})

export default router
