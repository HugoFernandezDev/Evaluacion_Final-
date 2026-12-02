# AgroPacayales Mobile (`vg-ms-agropacayales-mobile`)

Aplicación móvil desarrollada con **Expo SDK 57**, **React Native**, **Expo Router** y **TypeScript** para la gestión en campo de AgroPacayales. Toda la comunicación con los backends (Spring Boot y Analytics) se realiza mediante servicios REST tipados con soporte para autenticación JWT, almacenamiento seguro de sesión (`expo-secure-store`) y cancelación/timeout de solicitudes (`AbortController`).

## Módulos funcionales

| Módulo | Persistencia Backend | Operaciones en la app |
| --- | --- | --- |
| Insumos (`supplies`) | MongoDB | listar, buscar, registrar, editar, eliminar (stock 0), restaurar, importar CSV/Excel, exportar Excel/PDF |
| Parcelas (`plots`) | MongoDB (subdocumentos de suelo y riego) | CRUD completo, filtrado activos/eliminados, importar/exportar |
| Usuarios (`users`) | MongoDB | CRUD completo con roles y contraseñas opcionales en edición |
| Cosechas (`harvests`) | SQL Server (cabecera + detalle) | listar, registrar con cultivos cosechados, editar, dar de baja y restaurar |
| Actividades (`activities`) | SQL Server + Insumos MongoDB | registrar con insumos consumidos, editar, dar de baja y restaurar |
| Asignaciones (`assignments`) | SQL Server + Usuarios MongoDB | asignar trabajadores a actividades, editar, dar de baja y restaurar |
| Fichas de Campo (`field-records`) | MongoDB | diario fitosanitario, alertas de riego/fumigación, alta, edición, baja y restauración |
| Mis Labores (`my-tasks`) | SQL Server | flujo diario del operario (`Pendiente` -> `En Proceso` -> `Completado` con descargo automático de insumos) |
| Autenticación (`(auth)/login`) | JWT Backend 1 | inicio de sesión con persistencia segura y guardia de rutas privadas |

## Estructura del proyecto

```text
src/
├── app/                              # Rutas Expo Router (raíz explícita: plugin expo-router con root "src/app" en app.json)
│   ├── _layout.tsx                   # RootLayout + GestureHandlerRootView + SafeAreaProvider + AuthGate
│   ├── index.tsx                     # Redirección inicial según sesión hidratada
│   ├── (auth)/
│   │   ├── _layout.tsx               # Grupo público de autenticación
│   │   └── login.tsx                 # Pantalla pública de inicio de sesión
│   ├── (tabs)/
│   │   ├── _layout.tsx               # Navegación por pestañas (Inicio, Mis Labores, Fichas Campo)
│   │   ├── index.tsx                 # Resumen operativo y accesos por rol
│   │   ├── my-tasks.tsx              # Labores asignadas al operario
│   │   └── field-records.tsx         # Listado de fichas de campo
│   ├── field-records/
│   │   ├── [id].tsx                  # Detalle de ficha de campo
│   │   └── form.tsx                  # Registro y edición de ficha de campo
│   ├── master/[module]/              # supplies | plots | users
│   │   ├── index.tsx, [id].tsx, form.tsx
│   └── transaction/[module]/         # harvests | activities | assignments
│       ├── index.tsx, [id].tsx, form.tsx
├── components/
│   ├── common/                       # Controles reutilizados por varias pantallas (AppButton, AppIcon, TextField, FieldError, ChipSelector, EntitySelector, FormField, SearchInput, StatusTabs, StatusBadge, ListItemCard, SurfaceCard) + index.ts
│   └── ui/                           # Primitivas de presentación (DataRow, Feedback: ErrorBanner/LoadingSpinner/SectionTitle/InvalidRouteFallback, Charts) + index.ts
├── constants/                        # colors.ts (paleta COLORS, CHART_COLORS), theme.ts (RADIUS, SHADOW), config.ts (APP_CONFIG: variables EXPO_PUBLIC_*, extra de app.json y valores por defecto), api.ts (BASE_URL, ANALYTICS_URL, API_TIMEOUT_MS), domain.ts + index.ts
├── hooks/                            # use-fetch.ts (AbortController + guarda contra respuestas obsoletas + recarga al invalidar datos), use-catalog-options.ts, use-entity-form.ts, use-operator-tasks.ts, use-transaction-form.ts + index.ts
├── modules/                          # Definición declarativa de masters, transactions, field-records + index.ts
├── services/                         # *.service.ts (ApiClientService, SecureStorageService, WireMapperService, AuthService, MasterService, TransactionService, FieldRecordService, OperatorTaskService, CatalogService) + index.ts
├── store/                            # auth.store.ts (contexto y hook useAuthStore) y auth-provider.tsx (hidratación, persistencia segura y cierre de sesión) y data-revision.store.ts (`invalidateData()`: refresco coherente de listas y detalles tras guardar, eliminar o restaurar) + index.ts
├── types/                            # *.types.ts (api.types.ts, domain.types.ts, module.types.ts, user.types.ts) + index.ts
├── utils/                            # dialogs.ts, entities.ts, format.ts, forms.ts, permissions.ts, navigation.ts, route-params.ts (normalización de parámetros de ruta) + index.ts
└── __tests__/                        # Pruebas automatizadas (forms, permissions, api-client, payload-guards, data-revision, route-params)
```

## Requisitos y configuración

1. Instalar dependencias:

```bash
npm install
```

2. Crear el archivo `.env` local a partir de la plantilla pública `.env.example` (`.env` está excluido en `.gitignore` y nunca debe versionarse):

```bash
copy .env.example .env
```

3. Configurar `EXPO_PUBLIC_API_URL` y `EXPO_PUBLIC_ANALYTICS_URL` en `.env`:

| Entorno de los backends | `EXPO_PUBLIC_API_URL` | `EXPO_PUBLIC_ANALYTICS_URL` |
| --- | --- | --- |
| Red local Wi-Fi / LAN | `http://<IP_PC>:8081/api` | `http://<IP_PC>:5000/api/v1/analytics` |
| AWS Kubernetes (K3s) | `http://<IP_PUBLICA>:30001/api` | `http://<IP_PUBLICA>:30002/api/v1/analytics` |
| AWS EC2 Docker | `http://<IP_PUBLICA>:8081/api` | `http://<IP_PUBLICA>:5000/api/v1/analytics` |

## Seguridad y manejo de secretos

- `.env` y `.env.*` están excluidos en `.gitignore`; solo se versiona la plantilla `.env.example`, que contiene únicamente URLs de backend (sin credenciales). Verificación: `git ls-files | grep -i "\.env"` devuelve solo `.env.example`.
- La sesión (con el token JWT) se persiste únicamente mediante `SecureStorageService`: `expo-secure-store` (Keychain/Keystore) en nativo y `sessionStorage` en web. No se usa `AsyncStorage` para credenciales (el módulo `@react-native-async-storage/async-storage` `2.2.0` se declara como parte de la base del SDK 57, pero no almacena sesión ni datos sensibles).
- La contraseña no se guarda en ningún almacenamiento: solo se envía en la solicitud de inicio de sesión.
- Las carpetas locales de IDE (`.idea/`, `.vscode/`) y los artefactos de build (`node_modules/`, `.expo/`, `dist/`, `web-build/`) están excluidos del repositorio.

## Comandos de ejecución y verificación

Todos los comandos de desarrollo fijan el puerto `8082`:

```bash
npm start            # expo start --port 8082 (Expo Go)
npm run android      # expo start --android --port 8082 (Emulador o dispositivo Android)
npm run ios          # expo start --ios --port 8082 (Simulador iOS)
npm run web          # expo start --web --port 8082 (Navegador)
npm run lint         # expo lint (ESLint + eslint-config-expo)
npm run typecheck    # tsc --noEmit
npm test             # Pruebas automatizadas (validación, permisos y cliente API)
npm run check:expo   # npx expo install --check
```

### Validación de compatibilidad con Expo SDK 57

Se ejecutó la comprobación real con `npx expo install --check` (evidencia completa en `docs/expo-compatibility-report.txt`, ejecutada el `2026-11-23` con Node.js `v22.22.0`) sin conflictos detectados frente a la base Expo SDK 57 (`expo ~57.0.26` -> `57.0.34`, `react 19.2.3`, `react-dom 19.2.3`, `react-native 0.86.3`, `react-native-web ^0.21.2` -> `0.21.4`, `expo-router ~57.0.24` -> `57.0.32`, `expo-linking ~57.0.11` -> `57.0.14`, `expo-constants ~57.0.20` -> `57.0.25` dentro del rango SemVer `>=57.0.20 <57.1.0`, `expo-status-bar ~57.0.1`, `@expo/vector-icons ^15.1.1`, `react-native-gesture-handler ~2.32.0`, `react-native-reanimated 4.5.1`, `react-native-worklets 0.10.1`, `expo-secure-store ~57.0.4`, `@types/react ~19.2.2`, `typescript ~6.0.3`, `eslint ^9.39.1` y `eslint-config-expo ~57.0.2`):

Módulos Expo del dispositivo declarados como dependencias directas con las versiones del SDK 57 (`expo-font ~57.0.4`, `expo-haptics ~57.0.3`, `expo-image-picker ~57.0.22`, `expo-notifications ~57.0.26`, `expo-splash-screen ~57.0.12`, `@react-native-async-storage/async-storage 2.2.0`): sus versiones se tomaron de `node_modules/expo/bundledNativeModules.json`, se verificaron contra `package-lock.json` y `expo-splash-screen` se usa en `src/app/_layout.tsx` (el splash se oculta al terminar de restaurar la sesión).

```text
$ npx expo install --check
env: load .env
env: export EXPO_PUBLIC_ANALYTICS_URL EXPO_PUBLIC_API_URL
Dependencies are up to date
(exit code: 0)
```

## Protocolos de prueba reproducibles

### 1. Flujo móvil principal (Happy Path en Android / iOS)

1. Iniciar los backends y arrancar la app móvil en Android (`npm run android`) o iOS (`npm run ios`), ambos en el puerto `8082`.
2. **Acceso autenticado (`/(auth)/login`):**
   - **Entrada:** Correo y contraseña de un usuario válido (ej. rol `ADMIN`, `SUPERVISOR` o `OPERARIO`) y pulsar **Iniciar sesión**.
   - **Resultado esperado:** El botón muestra indicador de carga deshabilitado, la sesión JWT se guarda en `expo-secure-store` (Keystore/Keychain) y la app redirige a `/(tabs)` mostrando la pestaña **Inicio** con el saludo y rol del usuario.
3. **Persistencia y restauración de sesión:**
   - **Acción:** Cerrar completamente la app y volver a abrirla.
   - **Resultado esperado:** Se muestra brevemente el estado de hidratación (`Cargando sesión...`) y se abre directamente `/(tabs)` sin volver a pedir credenciales.
4. **Navegación por pestañas y operación en campo:**
   - **Acción:** Cambiar a la pestaña **Mis Labores** (`/(tabs)/my-tasks`), pulsar **En Proceso** en una labor pendiente y luego **Completado** (confirmando el diálogo). Cambiar a **Fichas Campo** (`/(tabs)/field-records`) y abrir el detalle de una ficha.
   - **Resultado esperado:** La labor se actualiza y descuenta los insumos en el backend; el listado de fichas muestra claves estables y permite ver detalle, editar o archivar según el rol.
5. **Cierre de sesión seguro:**
   - **Acción:** En la pestaña **Inicio**, pulsar **Salir**.
   - **Resultado esperado:** Se elimina la sesión de `expo-secure-store`, se limpia el estado en memoria y la app redirige mediante `router.replace('/(auth)/login')`, impidiendo regresar a pantallas privadas con el botón atrás.

### 2. Casos negativos y manejo de errores

1. **Campos vacíos en Login:**
   - **Entrada:** Pulsar **Iniciar sesión** con correo o contraseña vacíos.
   - **Resultado esperado:** No se dispara petición HTTP y se muestra la alerta accesible `Ingrese correo y contraseña`.
2. **Credenciales inválidas (HTTP 401):**
   - **Entrada:** Ingresar `usuario@invalido.com` y contraseña errónea, luego pulsar **Iniciar sesión**.
   - **Resultado esperado:** El servicio devuelve `ApiError` con estado `401`, el botón se rehabilita y se muestra el mensaje de error conservando el correo ingresado.
3. **Pérdida de red o tiempo de espera agotado (`API_TIMEOUT_MS = 15000`):**
   - **Entrada:** Configurar una URL inalcanzable en `.env` o desactivar la red del dispositivo e intentar iniciar sesión o recargar una lista.
   - **Resultado esperado:** `ApiClientService` controla el error de red (`status: 0`) o aborta por timeout (`status: 408`) y muestra un banner de error legible sin bloquear ni cerrar la aplicación.
4. **Restricción de permisos por rol:**
   - **Entrada:** Iniciar sesión con rol `OPERARIO` y abrir un catálogo maestro (por ejemplo `Parcelas`).
   - **Resultado esperado:** La interfaz muestra la insignia **Solo lectura**, oculta los botones de creación/edición/eliminación y bloquea cualquier acceso directo a `/master/[module]/form` con una vista controlada de **Acceso Restringido**.

> Regla de negocio: un insumo solo puede eliminarse cuando su **stock es 0** (edítelo primero antes de archivarlo).
