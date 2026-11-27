# __MODULE_TITLE__

__DESCRIPCION__

Módulo de Foundry VTT v__FOUNDRY__. Autor: __AUTOR__.

> Uso privado.

## Desarrollo

Requisitos: Node.js LTS y Foundry VTT v__FOUNDRY__ (comprueba lo instalado con `npm run -s plataforma`).

```bash
npm install
npm run link        # enlaza el proyecto en Data/modules y las referencias de consulta
npm run verify      # lint + formato + validación
npm run packs:build # compila los compendios (con el mundo de Foundry cerrado)
```

Más información en [CLAUDE.md](CLAUDE.md) y en [docs/](docs/). Creado desde `foundry-module-boilerplate`.
