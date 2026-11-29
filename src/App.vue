<script setup>
import { onMounted } from 'vue'
import { useLibraryStore } from '@/stores/library'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'

const library = useLibraryStore()

onMounted(() => library.initialize())
</script>

<template>
  <a class="skip-link" href="#contenu">Aller au contenu</a>
  <AppHeader />
  <div v-if="library.error" class="app-notice" role="status">
    <span>{{ library.error }}</span>
    <button type="button" aria-label="Fermer le message" @click="library.error = ''">×</button>
  </div>
  <main id="contenu" class="app-main" tabindex="-1">
    <RouterView />
  </main>
  <AppFooter />
</template>
