const PREFIX = 'biblio.'
const SCHEMA_VERSION = 1
const SCHEMA_KEY = `${PREFIX}schema-version`
const memory = new Map()
let memorySchema = null

function getStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function ensureSchema(storage) {
  if (!storage) {
    if (memorySchema !== SCHEMA_VERSION) {
      memory.clear()
      memorySchema = SCHEMA_VERSION
    }
    return
  }

  try {
    const current = Number(storage.getItem(SCHEMA_KEY))
    const themeKey = `${PREFIX}preferences.theme`
    const legacyTheme = storage.getItem('biblio-theme')
    if (legacyTheme && storage.getItem(themeKey) === null) {
      storage.setItem(themeKey, JSON.stringify(legacyTheme === 'dark' ? 'dark' : 'light'))
      storage.removeItem('biblio-theme')
    }
    if (current === SCHEMA_VERSION) return

    const keysToRemove = []
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (key?.startsWith(PREFIX) && key !== themeKey) keysToRemove.push(key)
    }
    keysToRemove.forEach((key) => storage.removeItem(key))
    storage.setItem(SCHEMA_KEY, String(SCHEMA_VERSION))
  } catch {
    // Le stockage mémoire maintient la démo utilisable si localStorage est bloqué.
  }
}

function fullKey(key) {
  return `${PREFIX}${key}`
}

export function readJSON(key, fallback = null) {
  const storage = getStorage()
  ensureSchema(storage)
  const namespacedKey = fullKey(key)

  try {
    const raw = storage?.getItem(namespacedKey)
    if (raw !== null && raw !== undefined) return JSON.parse(raw)
  } catch {
    // Si localStorage est indisponible ou invalide, on tente la copie mémoire.
  }

  return memory.has(namespacedKey) ? memory.get(namespacedKey) : fallback
}

export function writeJSON(key, value) {
  const storage = getStorage()
  ensureSchema(storage)
  const namespacedKey = fullKey(key)
  memory.set(namespacedKey, value)

  try {
    storage?.setItem(namespacedKey, JSON.stringify(value))
  } catch {
    // La session continue en mémoire lorsque le navigateur refuse l’écriture.
  }
  return value
}

export function removeJSON(key) {
  const storage = getStorage()
  ensureSchema(storage)
  const namespacedKey = fullKey(key)
  memory.delete(namespacedKey)
  try {
    storage?.removeItem(namespacedKey)
  } catch {
    // Rien d’autre à faire : la copie mémoire est déjà supprimée.
  }
}

export function clearData({ keepTheme = true } = {}) {
  const storage = getStorage()
  ensureSchema(storage)
  const keep = new Set([SCHEMA_KEY, ...(keepTheme ? [`${PREFIX}preferences.theme`] : [])])

  for (const key of memory.keys()) {
    if (!keep.has(key)) memory.delete(key)
  }

  try {
    const keysToRemove = []
    for (let index = 0; index < (storage?.length ?? 0); index += 1) {
      const key = storage.key(index)
      if (key?.startsWith(PREFIX) && !keep.has(key)) keysToRemove.push(key)
    }
    keysToRemove.forEach((key) => storage.removeItem(key))
  } catch {
    // La mémoire a déjà été nettoyée ; une erreur de quota n’interrompt pas le reset.
  }
}

export function clearAll() {
  clearData({ keepTheme: false })
  memory.clear()
  memorySchema = SCHEMA_VERSION
  const storage = getStorage()
  try {
    storage?.setItem(SCHEMA_KEY, String(SCHEMA_VERSION))
  } catch {
    // Les tests et l’application peuvent poursuivre avec le stockage mémoire.
  }
}

export const storageSchemaVersion = SCHEMA_VERSION
