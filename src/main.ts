import './style.css'

type Stat = {
  label: string
  value: number
}

type Pokemon = {
  id: number
  name: string
  sprite: string
  types: string[]
  height: number
  weight: number
  abilities: string[]
  stats: Stat[]
}

const API_BASE = 'https://pokeapi.co/api/v2'
const CACHE = new Map<string, Pokemon>()
const POPULAR_TEAM = ['pikachu', 'charizard', 'bulbasaur', 'eevee', 'lucario', 'gengar', 'snorlax', 'mew', 'dragonite']

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)
const sanitizeQuery = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '')
const formatStatLabel = (label: string) =>
  label
    .split(/[-_ ]+/)
    .filter(Boolean)
    .map(capitalize)
    .join(' ')

const typeColors: Record<string, string> = {
  bug: '#9dc121',
  dark: '#5a5e6b',
  dragon: '#096dc4',
  electric: '#f7b500',
  fairy: '#ff89c2',
  fighting: '#c44d34',
  fire: '#ff6b4a',
  flying: '#8ea2ff',
  ghost: '#6970c6',
  grass: '#6bc37c',
  ground: '#d0a85c',
  ice: '#6dd3f5',
  normal: '#a0a29f',
  poison: '#9b5de5',
  psychic: '#ff6fa7',
  rock: '#c5b989',
  steel: '#8f9bb3',
  water: '#4ba3ff',
}

const app = document.querySelector<HTMLDivElement>('#app')
if (!app) {
  throw new Error('App container not found')
}

app.innerHTML = `
  <div class="page">
    <header class="hero">
      <div>
        <p class="eyebrow">Pokeapp</p>
        <h1>Discover Pokémon with instant detail</h1>
        <p class="lede">
          Search by name or Pokédex ID, fueled by <a href="https://pokeapi.co" target="_blank" rel="noreferrer">PokeAPI</a>.
          Queries are sanitized and cached locally to reduce network chatter.
        </p>
      </div>
      <form id="search-form" class="search" autocomplete="off">
        <input id="search-input" name="query" placeholder="Search: pikachu, 25, charizard..." />
        <div class="actions">
          <button type="submit">Search</button>
          <button id="random-btn" type="button" class="ghost">Random</button>
        </div>
      </form>
      <p class="hint">No data leaves your browser; responses are validated before rendering.</p>
    </header>

    <section id="status" class="status hidden" role="status" aria-live="polite"></section>

    <section class="panel">
      <div class="panel-head">
        <h2 class="section-title">Featured squad</h2>
        <div class="pills" id="meta-pill"></div>
      </div>
      <div id="grid" class="grid" aria-live="polite"></div>
    </section>
  </div>
`

const searchForm = document.querySelector<HTMLFormElement>('#search-form')!
const searchInput = document.querySelector<HTMLInputElement>('#search-input')!
const grid = document.querySelector<HTMLDivElement>('#grid')!
const status = document.querySelector<HTMLDivElement>('#status')!
const metaPill = document.querySelector<HTMLDivElement>('#meta-pill')!
const randomButton = document.querySelector<HTMLButtonElement>('#random-btn')!

let activeController: AbortController | null = null

const setStatus = (message: string, tone: 'info' | 'error' | 'success' = 'info') => {
  if (!message) {
    status.classList.add('hidden')
    status.textContent = ''
    return
  }
  status.className = `status ${tone}`
  status.textContent = message
}

const colorForType = (type: string) => typeColors[type] ?? '#c3d0e6'

const mapPokemon = (payload: any): Pokemon => ({
  id: payload.id,
  name: payload.name,
  sprite: payload.sprites?.other?.['official-artwork']?.front_default ?? payload.sprites?.front_default,
  types: payload.types?.map((item: any) => item.type.name) ?? [],
  height: payload.height,
  weight: payload.weight,
  abilities: payload.abilities?.map((item: any) => item.ability.name) ?? [],
  stats:
    payload.stats?.map((item: any) => ({
      label: item.stat.name,
      value: item.base_stat,
    })) ?? [],
})

const fetchPokemon = async (query: string, signal?: AbortSignal): Promise<Pokemon> => {
  const normalized = sanitizeQuery(query)
  if (CACHE.has(normalized)) {
    return CACHE.get(normalized)!
  }

  const response = await fetch(`${API_BASE}/pokemon/${normalized}`, { signal, headers: { accept: 'application/json' } })
  if (!response.ok) {
    throw new Error(response.status === 404 ? 'Pokémon not found' : 'Network error')
  }

  const payload = await response.json()
  const shaped = mapPokemon(payload)
  CACHE.set(normalized, shaped)
  return shaped
}

const renderCard = (pokemon: Pokemon) => {
  const card = document.createElement('article')
  card.className = 'card'
  card.innerHTML = `
    <div class="card-head">
      <div class="pill">#${pokemon.id.toString().padStart(4, '0')}</div>
      <div class="types">
        ${pokemon.types
          .map((type) => {
            const color = colorForType(type)
            return `<span class="type" style="--pill:${color};">${capitalize(type)}</span>`
          })
          .join('')}
      </div>
    </div>
    <div class="card-body">
      <div class="visual">
        <div class="halo" style="--glow:${colorForType(pokemon.types[0] ?? 'normal')}"></div>
        <img src="${pokemon.sprite}" alt="${pokemon.name} sprite" loading="lazy" />
      </div>
      <div class="meta">
        <h3>${capitalize(pokemon.name)}</h3>
        <p class="muted">Height ${(pokemon.height / 10).toFixed(1)} m • Weight ${(pokemon.weight / 10).toFixed(1)} kg</p>
        <div class="abilities">
          ${pokemon.abilities.map((ability) => `<span class="pill subtle">${capitalize(ability)}</span>`).join('')}
        </div>
        <div class="stats">
          ${pokemon.stats
            .map(
              (stat) => `
                <div class="stat">
                  <div class="stat-head">
                    <span class="stat-label">${formatStatLabel(stat.label)}</span>
                    <strong class="stat-value">${stat.value}</strong>
                  </div>
                  <div class="bar">
                    <span style="--stat:${Math.min(stat.value, 160)}px"></span>
                  </div>
                </div>
              `
            )
            .join('')}
        </div>
      </div>
    </div>
  `
  return card
}

const renderList = (list: Pokemon[]) => {
  grid.innerHTML = ''
  if (!list.length) {
    grid.innerHTML = `<p class="muted">No Pokémon to display yet. Try a search!</p>`
    return
  }
  list.forEach((pokemon) => grid.appendChild(renderCard(pokemon)))
  metaPill.innerHTML = `<span class="pill subtle">Cached ${CACHE.size}</span>`
}

const loadSquad = async () => {
  setStatus('Loading starter squad…', 'info')
  const squad = await Promise.allSettled(POPULAR_TEAM.map((name) => fetchPokemon(name)))
  const fulfilled = squad.filter((item): item is PromiseFulfilledResult<Pokemon> => item.status === 'fulfilled')
  renderList(fulfilled.map((item) => item.value))
  setStatus('')
}

const performSearch = async (raw: string) => {
  const query = sanitizeQuery(raw)
  if (!query) {
    setStatus('Type a name or Pokédex ID to search.', 'error')
    return
  }

  if (activeController) {
    activeController.abort()
  }
  activeController = new AbortController()

  try {
    setStatus('Searching…', 'info')
    const pokemon = await fetchPokemon(query, activeController.signal)
    renderList([pokemon])
    setStatus(`Found ${capitalize(pokemon.name)} (#${pokemon.id})`, 'success')
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      return
    }
    setStatus((error as Error).message || 'Could not load that Pokémon', 'error')
  }
}

searchForm.addEventListener('submit', (event) => {
  event.preventDefault()
  performSearch(searchInput.value)
})

randomButton.addEventListener('click', () => {
  const randomId = Math.floor(Math.random() * 1025) + 1
  performSearch(`${randomId}`)
})

loadSquad().catch(() => setStatus('Starter load failed – try a search instead.', 'error'))
