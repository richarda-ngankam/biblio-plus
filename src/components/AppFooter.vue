<script setup>
import { useRoute } from 'vue-router'

const currentYear = new Date().getFullYear()
const route = useRoute()
</script>

<template>
  <footer class="site-footer">
    <div class="container footer-content">
      <div class="footer-main">
        <RouterLink to="/" class="footer-brand">
          <span class="footer-brand-icon" aria-hidden="true">B+</span>
          <span>Biblio<span class="footer-brand-accent">+</span></span>
        </RouterLink>
        <p class="footer-description">
          Votre bibliothèque municipale, un lieu de découverte, de partage et de lecture accessible à tous.
        </p>
        <RouterLink to="/catalogue" class="footer-cta">
          Explorer le catalogue
          <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
        </RouterLink>
      </div>

      <nav class="footer-navigation" aria-label="Liens de pied de page">
        <h2 class="footer-heading">Découvrir</h2>
        <RouterLink to="/catalogue" class="footer-link" :aria-current="route.path === '/catalogue' ? 'page' : undefined">Le catalogue</RouterLink>
        <RouterLink to="/evenements" class="footer-link" :aria-current="route.path === '/evenements' ? 'page' : undefined">Nos événements</RouterLink>
        <RouterLink to="/favoris" class="footer-link" :aria-current="route.path === '/favoris' ? 'page' : undefined">Mes favoris</RouterLink>
      </nav>

      <div class="footer-contact">
        <h2 class="footer-heading">Besoin d’aide ?</h2>
        <p>Une question sur nos services ou votre compte ? Notre équipe est là pour vous aider.</p>
        <RouterLink to="/contact" class="footer-link footer-contact-link">
          <i class="fa-regular fa-envelope" aria-hidden="true"></i>
          Nous contacter
        </RouterLink>
        <RouterLink to="/connexion" class="footer-link footer-contact-link">
          <i class="fa-regular fa-user" aria-hidden="true"></i>
          Se connecter
        </RouterLink>
      </div>
    </div>

    <div class="container footer-bottom">
      <p>© {{ currentYear }} Biblio+ · Bibliothèque Municipale</p>
      <p>La culture se partage, une page à la fois.</p>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  margin-top: 48px;
  padding: 44px 0 18px;
  border-top: 1px solid var(--border-color);
  background: var(--footer-bg);
  color: var(--text-main);
}

.footer-content {
  display: grid;
  grid-template-columns: minmax(240px, 1.5fr) repeat(2, minmax(160px, 1fr));
  gap: 40px;
  padding-bottom: 32px;
}

.footer-main {
  max-width: 380px;
}

.footer-brand {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  gap: 10px;
  color: var(--green-deep);
  font-family: var(--font-serif);
  font-size: 1.5rem;
  font-weight: 500;
  text-decoration: none;
}

.footer-brand-icon {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 1px solid var(--green-deep);
  border-radius: 9px;
  background: var(--bg-surface);
  color: var(--green-deep);
  font-family: var(--font-base);
  font-size: 1rem;
}

.footer-description,
.footer-contact p {
  margin: 12px 0 16px;
  color: var(--text-muted);
  font-size: 0.92rem;
  line-height: 1.7;
}

.footer-cta {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  background: var(--bg-surface);
  color: var(--green-deep);
  font-size: 0.9rem;
  font-weight: 500;
  text-decoration: none;
  transition: background-color 160ms ease;
}

.footer-cta:hover {
  background: var(--peach-pale);
}

.footer-heading {
  margin: 5px 0 12px;
  color: var(--text-main);
  font-family: var(--font-base);
  font-size: 0.95rem;
  font-weight: 500;
}

.footer-navigation,
.footer-contact {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.footer-link {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  gap: 9px;
  color: var(--text-muted);
  font-size: 0.92rem;
  text-decoration: none;
}

.footer-link:hover,
.footer-link[aria-current='page'] {
  color: var(--green-deep);
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
}

.footer-contact p {
  margin: 0 0 8px;
}

.footer-contact-link {
  color: var(--green-deep);
  font-weight: 500;
}

.footer-bottom {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 24px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
  color: var(--text-muted);
  font-size: 0.82rem;
}

.footer-bottom p {
  margin: 0;
}

@media (max-width: 720px) {
  .site-footer {
    margin-top: 32px;
    padding-top: 36px;
  }

  .footer-content {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 28px 20px;
  }

  .footer-main {
    grid-column: 1 / -1;
    max-width: 480px;
  }
}

@media (max-width: 420px) {
  .footer-content {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .footer-main {
    grid-column: auto;
  }

  .footer-bottom {
    flex-direction: column;
    gap: 6px;
  }
}
</style>
