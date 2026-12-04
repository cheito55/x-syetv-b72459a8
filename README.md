# X-SyEtv

Aplicación web para ver canales en vivo, películas y series.

## Estructura

- `public/app/index.html`: entrada de la aplicación principal.
- `public/app/core/`: módulos de reproducción, navegación y lógica de la app.
- `public/app/styles/`: estilos de la interfaz.
- `public/app/media/`: imágenes e iconos utilizados por la aplicación.
- `src/routes/`: aplicación contenedora que integra la webapp.

## Desarrollo

Se utiliza Bun para instalar dependencias y ejecutar los scripts:

```sh
bun install
bun run dev
```

## Verificación

```sh
bun run build
bun run test
bun run lint
```
