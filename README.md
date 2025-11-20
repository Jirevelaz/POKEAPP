# Pokeapp (Vite + React + TypeScript)

Explorador rápido de Pokémon usando PokeAPI. Busca por nombre o número de Pokédex, muestra arte oficial, tipos, habilidades y estadísticas con un diseño responsivo.

## Características
- Búsqueda por nombre o ID con sanitización del input.
- Carga de escuadrón inicial y botón de Pokémon aleatorio.
- Cacheo en memoria para evitar llamadas repetidas a `https://pokeapi.co/api/v2/pokemon/{id|name}`.
- Manejo de errores (404 y red) con mensajes de estado en la UI.
- Tarjetas responsivas con tipos, habilidades y barras de stats.

## Stack
- Vite + React + TypeScript
- CSS personalizado (sin frameworks UI)
- PokeAPI como fuente de datos

## Estructura rápida
- `src/main.ts`: lógica de búsqueda, fetch, caché, normalización de datos y renderizado.
- `src/style.css`: estilos, grillas y layout responsivo para tarjetas y stats.
- `public/`: assets estáticos de Vite.

## Scripts
- `npm run dev` — entorno de desarrollo en caliente.
- `npm run build` — build de producción (tsc + vite build).
- `npm run preview` — sirve la build generada.

## Cómo correr
```bash
npm install
npm run dev
# abrir http://localhost:5173
```

## Notas de datos y seguridad
- Puntos de entrada: búsquedas sanitizadas (`sanitizeQuery`) antes de llamar a PokeAPI.
- AbortController para cancelar búsquedas anteriores si el usuario escribe rápido.
- Cache en memoria (`Map`) para reducir tráfico y latencia.

## Pruebas sugeridas
- Búsquedas válidas (ej. `pikachu`, `25`) para validar mapeo de sprite, tipos y stats.
- Búsquedas inválidas (nombres inventados) para ver el mensaje de “not found”.
- Cambiar rápido entre búsquedas para comprobar que la petición previa se aborta.
- Verificar responsividad en móvil/tablet/desktop y que las barras no desbordan.
