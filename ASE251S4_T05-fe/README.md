# AgroPacayales — Frontend Web (React + TypeScript + Vite)

Aplicación web administrativa del sistema **AgroPacayales S.A.C.** construida con React 19, TypeScript en modo estricto y Vite. Gestiona catálogos maestros (insumos, parcelas, cultivos, usuarios, fichas de campo), flujos transaccionales cabecera-detalle (cosechas, labores de campo y asignación de cuadrillas) y el panel de analítica operativa.

---

## Requisitos Previos

- **Node.js** `>= 20.19.0` (recomendado Node 22 LTS)
- **npm** `>= 10`
- Backend 1 transaccional (Spring WebFlux) y Backend 2 analítico (Flask + Pandas) disponibles local o remotamente, o proxy reverso configurado en `/api` y `/api/v1/analytics`.

---

## Variables de Entorno

Copia `.env.example` hacia `.env` antes de ejecutar en desarrollo o compilar para otro entorno:

```bash
cp .env.example .env
```

| Variable | Descripción | Valor por defecto |
| --- | --- | --- |
| `VITE_API_URL` | URL base del Backend 1 transaccional | `/api` |
| `VITE_ANALYTICS_URL` | URL base del Backend 2 analítico | `/api/v1/analytics` |
| `VITE_BASE_PATH` | Ruta base de despliegue público (coincide con `vite.config.ts` y `BrowserRouter basename`) | `/` |

### Ruta de Despliegue (Nginx / Subruta)

El contenedor publicado sirve la aplicación desde la raíz **`/`**: `VITE_BASE_PATH=/`, `BrowserRouter basename={import.meta.env.BASE_URL}` y `nginx.conf` (`location /` con `try_files $uri $uri/ /index.html;`) usan la misma ruta.

Para publicarla bajo una subruta (por ejemplo `/agropacayales/`) hay que cambiar **las dos piezas**; `VITE_BASE_PATH` por sí solo no basta, porque Nginx seguiría buscando los archivos en la raíz:

1. Compilar con la subruta: `VITE_BASE_PATH=/agropacayales/ npm run build`.
2. Servir esa subruta en Nginx, apuntando al mismo bundle y devolviendo su `index.html` para las rutas internas:

```nginx
location /agropacayales/ {
    alias /usr/share/nginx/html/;
    try_files $uri $uri/ /agropacayales/index.html;
}
```

Los bloques de proxy `/api/` y `/api/v1/analytics/` no cambian, porque el cliente HTTP los llama con ruta absoluta.

---

## Comandos Disponibles

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo (HMR)
npm run dev

# Verificación de tipos estricta (TypeScript)
npm run typecheck

# Análisis estático (Oxlint con reglas de React Hooks y no-explicit-any)
npm run lint

# Pruebas automatizadas (Node test runner sobre módulos HTTP, decodificadores, validadores y exportación)
npm test

# Compilación de producción (typecheck + bundle Vite en dist/)
npm run build

# Previsualización local del bundle compilado
npm run preview
```

---

## Arquitectura del Proyecto

```text
src/
├── app/
│   ├── providers/          # AuthProvider (sesión JWT y manejo global de 401)
│   └── router.tsx          # ProtectedLayout, PublicOnlyRoute y rutas en inglés
├── features/
│   ├── activities/         # Labores de campo + formulario transaccional (NewActivityPage)
│   ├── assignments/        # Asignación de cuadrillas + formulario transaccional (NewAssignmentPage)
│   ├── auth/               # Login seguro sin credenciales quemadas ni tokens demo
│   ├── crops/              # Ciclos de cultivo + CropGrowthVisualizer
│   ├── dashboard/          # Analítica general, campo, cosechas y personal
│   ├── field-records/      # Fichas técnicas de campo
│   ├── harvests/           # Cosechas + formulario transaccional con regla <= 20% merma
│   ├── home/               # Panel principal corporativo
│   ├── plots/              # CRUD de parcelas con validaciones estrictas
│   ├── supplies/           # CRUD de insumos con exportación Excel/PDF
│   └── users/              # CRUD de personal y roles
├── shared/
│   ├── components/         # Modal accesible, ConfirmDialog, FeedbackBanner, Pagination, Sidebar, Navbar
│   ├── hooks/              # useFilteredPagination
│   ├── types/              # Contratos genéricos y unión discriminada SubmitState
│   └── utils/              # Cliente HTTP con AbortController/decoders, exportUtils, formatters
└── __tests__/              # Pruebas automatizadas (happy path y negative path)
```

- `src/shared/` es 100% independiente y **no importa ningún módulo desde `src/features/`**.
- Las funcionalidades no importan componentes ni hooks de otras funcionalidades: lo que combina varias (por ejemplo, el visualizador de crecimiento con las fichas de campo) vive en `src/app/compositions/` y se inyecta desde el router. La sesión se lee con `useSession` de `src/shared/`.
- Cada funcionalidad separa explícitamente `types/`, `services/`, `hooks/`, `components/` y `pages/`.
- Todas las respuestas del backend se validan en tiempo de ejecución mediante decodificadores tipados en `src/shared/utils/http.ts` y `src/shared/utils/decoders.ts`.

---

## Contrato de API

Las rutas, verbos y campos JSON que consume el frontend están documentados en
[`docs/api-contract.yaml`](docs/api-contract.yaml) (OpenAPI 3). `npm test` ejecuta
`src/__tests__/apiContract.test.ts`, que intercepta `fetch`, llama a cada método de los
servicios y falla si alguna ruta o verbo no está declarado en ese contrato.

## Acceso por Rol

Los roles (`ADMIN`, `SUPERVISOR`, `OPERARIO`, `TECNICO`, `AGRONOMO`) se definen una sola vez en
`src/shared/constants/roles.ts`. Las rutas restringidas están en `src/shared/constants/routeAccess.ts`:

| Ruta | Roles permitidos |
|------|------------------|
| `/users` | `ADMIN` |
| `/dashboard` | `ADMIN`, `SUPERVISOR`, `AGRONOMO` |
| Resto de rutas privadas | Cualquier usuario autenticado |

El menú lateral y las tarjetas del inicio ocultan los módulos no permitidos, y si se accede
directamente por URL se muestra un aviso de acceso restringido. Backend 1 sigue siendo quien
aplica la autorización real de cada operación.

## Protocolo de Pruebas Manuales Reproducible

### 1. Flujos Positivos (Happy Path)

1. **Inicio de sesión y persistencia de ruta protegida**
   - Navegar a `/supplies` sin sesión iniciada → redirige automáticamente a `/login`.
   - Ingresar credenciales válidas emitidas por Backend 1 → redirige a `/home` y muestra nombre y rol en `Sidebar`.
   - Navegar por `/plots`, `/crops`, `/field-records`, `/harvests`, `/supplies`, `/activities`, `/assignments`, `/users` y `/dashboard`.
2. **CRUD de Insumos / Parcelas / Usuarios**
   - Abrir **Nuevo Insumo** → completar nombre, precio `> 0`, stock entero `>= 0` → guardar → verificar banner de éxito y actualización en tabla.
   - Filtrar por texto o pestañas `Activos / Inactivos`, cambiar tamaño de página y verificar que el paginador reinicia en página 1.
   - Desactivar y restaurar un registro desde `ConfirmDialog` → verificar estado `Procesando...`, cierre tras éxito y notificación visible.
   - Pulsar **Exportar Excel** y **Exportar PDF** → descarga desde backend o fallback local CSV/impresión si el endpoint de exportación responde `404`.
3. **Flujos Transaccionales Cabecera-Detalle**
   - En `/harvests/new`: elegir fecha válida (no futura), responsable y uno o más cultivos con merma `<= 20%` → confirmar → verificar código `#HARV-XXX`.
   - En `/activities/new`: elegir cultivo, tipo de labor e insumos con cantidad dentro del stock disponible → confirmar → verificar código `#ACT-XXX`.
   - En `/assignments/new`: elegir actividad, horas entre `0.1` y `24` y al menos un operario activo → confirmar → verificar código `#ASIG-XXX`.

### 2. Flujos Negativos y Manejo de Errores (Negative Path)

1. **Validaciones de formulario y bloqueo de doble envío**
   - En `/login`: enviar campos vacíos o correo inválido → se muestra alerta accesible (`role="alert"`) sin llamar al servidor.
   - En **Nuevo Usuario**: intentar crear sin contraseña o con menos de 6 caracteres → bloqueado con mensaje claro; nunca existe contraseña prellenada.
   - En **Editar Parcela**: editar un registro con `areaHectares = 0` → conserva `0` en el campo para corrección explícita (no lo reemplaza silenciosamente por `1.0`).
   - En **Nueva Cosecha**: ingresar merma `> 20%` → bloquea el envío e indica el porcentaje excedido.
2. **Sesión expirada (HTTP 401) y permisos insuficientes (HTTP 403)**
   - Simular respuesta `401` desde backend → la sesión local se limpia automáticamente y se redirige a `/login` mostrando aviso de sesión expirada.
   - Simular respuesta `403` o `500` al exportar Excel/PDF → muestra error visible en `FeedbackBanner` sin ocultarlo con un fallback silencioso.
3. **Fallo de red / respuesta corrupta / filtro sin resultados**
   - Detener Backend 1 y recargar `/supplies` → se muestra `FeedbackBanner` de error con botón **Reintentar**.
   - Buscar un término inexistente sobre una tabla con datos → muestra mensaje específico de filtro sin resultados junto al botón **Limpiar filtros**.
   - Presionar `Escape` dentro de cualquier modal o ficha técnica → cierra el diálogo y restaura el foco al disparador.
