# Manual de levantamiento — AgroPacayales T05

Un solo stack de CloudFormation crea toda la arquitectura. No hay que instalar nada a mano dentro de las instancias.

## 1. Qué se levanta

| Nodo / recurso | Tipo | IP privada | Contenido | Puerto |
|---|---|---|---|---|
| `k8s-node-frontend` (nodo 1) | t3.small | 10.40.1.11 | React + TypeScript (Nginx) | 30000 |
| `k8s-node-backend1` (nodo 2) | t3.medium | 10.40.1.12 | Spring Boot: **productor** Kafka | 30001 |
| `k8s-node-backend2` (nodo 3) | t3.small | 10.40.1.13 | Flask + Pandas: **consumidor** Kafka | 30002 |
| `k8s-node-observability` (nodo 4) | t3.large | 10.40.1.14 | Kafka, Prometheus, Grafana | 30090, 30300 |
| `k8s-master` | t3.medium | 10.40.1.10 | Control-plane K3s | — |
| `ec2-mongodb` (fuera del clúster) | t3.small | 10.40.1.20 | MongoDB 8 | 27017, solo desde el clúster |
| `agropacayales-sqlserver` | RDS db.t3.small | privada | SQL Server Express | 1433, solo desde el clúster |

Servicios AWS: **VPC, EC2, RDS y EBS** (más CloudFormation, que orquesta).

Flujo de un evento:

```
Frontend → Spring Boot → SQL Server / MongoDB
               │ publica
               ▼
   Kafka: agropacayales-business-events
               │ consume
               ▼
        Flask + Pandas → MongoDB (business_events)
               │ publica el resumen
               ▼
   Kafka: agropacayales-analytics-results
```

### Por qué es rápido
RDS, MongoDB y los 5 nodos se crean **en paralelo**. Mientras RDS termina, el clúster ya está armado, el frontend y Grafana ya responden, y las imágenes de `be` y `ba` se descargan. Esos dos pods esperan (estado `CreateContainerConfigError`, **es normal**) hasta que el ConfigMap `agro-db` aparece, justo después de cargar las bases.

| Minuto aprox. | Qué ocurre |
|---|---|
| 0 – 2 | VPC, Security Groups, 6 EC2 encendidas, RDS empieza |
| 3 – 6 | Nodos `Ready`; frontend, Kafka, Prometheus y Grafana arriba; MongoDB sembrado |
| 8 – 15 | RDS disponible (**es lo que manda; el tiempo lo decide AWS**) |
| +1 – 3 | Carga de SQL Server, arrancan Spring y Flask |

Los tiempos son estimados. `levantar.ps1` mide el real: haz un ensayo antes de la sustentación.

## 2. Requisitos (una sola vez)

> **Las imágenes `4.0` ya están subidas y son públicas. Si levantas por la consola web (opción A), salta al paso 3.**

1. Subir las imágenes. Abre Docker Desktop y ejecuta desde `aws-levantamiento`:

```powershell
docker login -u anafelixmendoza21
```
```powershell
.\subir-imagenes.ps1
```
   En hub.docker.com verifica que los 4 repositorios sean **públicos** con tag `4.0`: `agropacayales-backend`, `-backend-analitico`, `-frontend`, `-db-init`.

2. Solo si usarás la terminal: en Learner Lab pulsa **Start Lab**, espera el círculo verde, **AWS Details → AWS CLI → Show** y pega ese bloque en `C:\Users\TU_USUARIO\.aws\credentials`. Comprueba:

```powershell
aws sts get-caller-identity
```

## 3. Levantamiento

### Opción A — Consola AWS
1. Región **N. Virginia (us-east-1)** → CloudFormation → **Create stack** → *With new resources*.
2. **Upload a template file** → `cloudformation.yaml` → Next.
3. Nombre: `agropacayales` (minúsculas). Deja los parámetros por defecto:
   - `KeyName`: `vockey`
   - `InstanceProfile`: `LabInstanceProfile`
   - Fuera de Learner Lab: usa tu propia llave y un perfil con `rds:DescribeDBInstances`, o deja `InstanceProfile` vacío y mira el paso 6.
4. Next → en *Stack failure options* elige **Preserve successfully provisioned resources** → Next → **Submit**.
5. Cuando diga `CREATE_COMPLETE`, abre **Outputs**: ahí están todas las URL. Espera 1–3 minutos a que Spring y Flask arranquen.

### Opción B — Terminal (un comando, con cronómetro)
```powershell
.\levantar.ps1
```
Termina cuando las 5 URL responden e imprime el tiempo total.

### Seguir el avance
EC2 → `k8s-master` → **Connect** → EC2 Instance Connect → usuario `ubuntu`:
```bash
tail -f /var/log/agro-bootstrap.log
```
Termina con `LEVANTAMIENTO COMPLETO`.

### Accesos

| Qué | Usuario | Clave |
|---|---|---|
| Frontend | `ana@agro.com` | `Password123!` |
| Grafana (se ve sin entrar) | `admin` | parámetro `SqlPassword` (defecto `AgroPacayales2026x`) |
| SQL Server | `agroadm` | parámetro `SqlPassword` |
| MongoDB | `admin` | parámetro `MongoPassword` (defecto `Mongo12345`) |

## 3.1 Cómo entrar a cada cosa, paso a paso

Todos los links: CloudFormation → stack `agropacayales` → pestaña **Outputs**. Usa `http://` (no `https://`).

### Grafana (output `Grafana`, puerto 30300)
1. Abre el link. **Se ve sin iniciar sesión** y muestra directo el dashboard *AgroPacayales - Cluster, servicios y Kafka*.
2. Si no aparece: menú ☰ → **Dashboards** → carpeta **AgroPacayales** → clic en el dashboard.
3. Para entrar como administrador (opcional): **Sign in**, arriba a la derecha.
   - Usuario: `admin`
   - Clave: `AgroPacayales2026x` (o la que pusiste en `SqlPassword`)
4. **No pide cambiar la contraseña**: esa pantalla solo sale cuando la clave es `admin`, y el yml ya pone otra. Si aun así apareciera, pulsa **Skip**.
5. Arriba a la derecha elige **Last 15 minutes** y refresco **5s**.
6. Conexión con Prometheus (ya está hecha): ☰ → **Connections** → **Data sources** → **Prometheus** (requiere entrar como admin).

### Prometheus (output `PrometheusTargets`, puerto 30090)
1. Abre el link. No pide usuario.
2. Deben verse todos los targets en **UP** (verde): 8 jobs, 16 targets. Si no: menú **Status → Targets**.
3. Para consultar: pestaña **Graph**, escribe `up` y pulsa **Execute**.

### Kafka (no tiene página web)
Kafka se muestra por consola y en los paneles de Grafana.
1. EC2 → marca `k8s-master` → **Connect** → **EC2 Instance Connect** → usuario `ubuntu` → **Connect**.
2. Ver los tópicos:
```bash
kubectl -n agropacayales-namespace exec deploy/kafka -c kafka -- /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:9092 --list
```
3. Generar un evento y verlo publicarse y consumirse:
```bash
agro-demo
```
4. Vuelve a Grafana: suben *Publicados* y *Procesados*, y *Pendientes (lag)* queda en 0.

### Frontend (output `Frontend`, puerto 30000)
Correo `ana@agro.com`, clave `Password123!`. Registrar parcelas, insumos, usuarios, cosechas, actividades o asignaciones genera un evento en Kafka (el login también). **Cultivos y fichas de campo no generan evento**: no los uses para la demo.

### Swagger (outputs `SwaggerBackend1` y `SwaggerBackend2`)
Abre el link, sin usuario. Elige un endpoint → **Try it out** → **Execute**.

### SQL Server y MongoDB
Son privados a propósito. Con `agro-estado` (bloque 6) ves que ambos están en UP. Para abrirlos con Compass y SSMS mira la sección 3.2.

## 3.2 Conectar MongoDB Compass y SQL Server Management Studio

**No hay que ejecutar ningún comando.** CloudFormation deja al `k8s-master` reenviando las conexiones desde cualquier red (casa, instituto o celular). RDS y MongoDB siguen aceptando únicamente conexiones del clúster, como pide la rúbrica.

```
Compass / SSMS → k8s-master (27017 / 1433) → MongoDB / RDS
```

### MongoDB Compass
1. CloudFormation → **Outputs** → copia `CompassUri`.
2. Compass → **Add new connection** → pega **tal cual**; ya trae la IP, el usuario y la clave.
3. **Connect** → base `agropacayales_db`. La colección `business_events` guarda los eventos que llegan de Kafka.

### SQL Server Management Studio

| Campo | Valor |
|---|---|
| Server name | output `SsmsServidor` (`IP_MASTER,1433`, con **coma**) |
| Authentication | SQL Server Authentication |
| Login | output `SsmsLogin` |
| Password | output `SsmsClave` |
| Encryption | Optional (o marca **Trust server certificate**) |

**Connect** → Databases → `agropacayales_db` → Tables. SQL Server responde recién cuando RDS termina de crearse.

Los Outputs muestran las claves: no los compartas ni los publiques en el repositorio.

## 3.3 Conectar la app móvil (corre en tu PC, usa los backends de AWS)

La app no se despliega en AWS: Expo corre en tu PC y la app llama a Spring y Flask por sus IP públicas.

1. Espera a que abran `SwaggerBackend1` y `SwaggerBackend2`.
2. En PowerShell entra a la carpeta:
```powershell
cd "C:\Users\anacr\OneDrive\Imágenes\Desktop\ultimo levantamiento\Evaluacion_Final-\ASE251S4_T05_mo"
```
3. Instala dependencias (la primera vez o si cambió `package.json`):
```powershell
npm install
```
4. Abre la configuración (si pregunta si deseas crear el archivo, di que sí):
```powershell
notepad .env
```
5. Deja **solo estas dos líneas**, copiadas de los outputs `MovilApiUrl` y `MovilAnalyticsUrl`, y guarda:
```
EXPO_PUBLIC_API_URL=http://IP_BACKEND1:30001/api
EXPO_PUBLIC_ANALYTICS_URL=http://IP_BACKEND2:30002/api/v1/analytics
```
   Son **dos IP distintas**: cada backend está en su nodo.
6. Ejecuta la app (`-c` limpia la caché; úsalo cada vez que cambies `.env`):
```powershell
npx expo start -c --port 8082
```
7. Ábrela:
   - **Celular:** instala **Expo Go** compatible con SDK 57, usa el **mismo Wi-Fi** que la PC y escanea el QR (Android: desde Expo Go; iPhone: con la cámara).
   - **Emulador Android:** pulsa `a` en esa terminal.
   - **Navegador:** ejecuta `npm run web`.
8. Entra con `ana@agro.com` / `Password123!`.

| Problema | Solución |
|---|---|
| El QR no conecta | Mismo Wi-Fi y permitir Node.js en el firewall. Si el Wi-Fi aísla equipos: `npx expo start -c --tunnel` (acepta instalar `@expo/ngrok`) |
| Abre pero no inicia sesión | En el navegador del celular abre `http://IP_BACKEND1:30001/api-docs`. Si no abre, la IP cambió |
| Sigue usando la IP vieja | Ctrl+C y repite el paso 6 |
| Reiniciaste el lab | Copia las IP nuevas de EC2 al `.env` |

## 4. Evidencias: Monitoreo, Kafka, Prometheus, Grafana (1.5 pts)

| Evidencia pedida | Cómo mostrarla |
|---|---|
| Kafka, Prometheus y Grafana solo en el nodo 4 | `kubectl get pods -n agropacayales-namespace -o wide \| grep -E 'kafka\|prometheus\|grafana'` → todos en `k8s-node-observability` |
| Publicación y consumo en vivo | `agro-demo` (hace login y registra una parcela en Spring; muestra productor, consumidor, resultado Pandas, LAG y MongoDB) |
| Targets UP | Output `PrometheusTargets` |
| Dashboards | Output `Grafana`: abre directo el dashboard (nodos, contenedores, tráfico HTTP, Kafka) |

**Demo más vistosa:** en una terminal del master deja corriendo
```bash
kubectl -n agropacayales-namespace logs -f deploy/backend-analitico -c kafka-consumer
```
y en otra
```bash
kubectl -n agropacayales-namespace exec -it deploy/kafka -c kafka -- /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server kafka:9092 --topic agropacayales-business-events
```
Registra una cosecha desde el frontend: el evento aparece en ambas y el contador de Grafana sube.

> `node-exporter` sale en todos los nodos a propósito: es el agente que lee la CPU/RAM de cada host. No es parte de Kafka, Prometheus ni Grafana.

## 5. Evidencias: Orquestación y aislamiento (2 pts)

| Evidencia pedida | Cómo mostrarla |
|---|---|
| Labels de nodos | `kubectl get nodes --show-labels` |
| Taints | `kubectl describe nodes \| grep -E '^Name:\|Taints'` |
| Cada proyecto en su nodo | `kubectl get pods -n agropacayales-namespace -o wide` |
| Tolerations y nodeSelector | `cat ~/k8s-manifests/02-apps-nodos-1-2-3.yaml` |
| Todo junto | `agro-estado` |
| 4 servicios AWS | Consola: VPC, EC2 (6 instancias), RDS, EC2 → Volumes (EBS gp3) |
| Security Groups | `agropacayales-rds-sg`: 1433 con origen `cluster-sg`. `agropacayales-mongodb-sg`: 27017 con origen `cluster-sg` |
| Endpoints documentados | Outputs `SwaggerBackend1` y `SwaggerBackend2`; Postman: `ASE251S4_T05-be/src/main/resources/doc/agropacayales-collection.json` |
| Conexión a las BD | `curl -s localhost:30002/health` → `mongodb: UP`, `sqlserver: UP` |

Prueba de que el taint funciona (el pod queda `Pending` porque no tolera el nodo 4):
```bash
kubectl run intruso --image=busybox --overrides='{"spec":{"nodeSelector":{"role":"observability"}}}' -- sleep 60
kubectl describe pod intruso | grep -i taint
kubectl delete pod intruso --now
```

## 5.1 Si preguntan por qué K3s y no EKS

K3s es Kubernetes certificado: los mismos `kubectl`, labels, taints y tolerations, sobre EC2 dedicadas. CloudFormation crea las máquinas, y el `UserData` de cada EC2 instala K3s y aplica los manifiestos de `k8s/`; por eso todo se levanta con un solo archivo.

Labels y taints se asignan al registrar cada nodo (`--node-label` y `--node-taint` en `cloudformation.yaml`); tolerations y nodeSelector están en `k8s/02-*.yaml` y `k8s/03-*.yaml`.

## 6. Si algo falla

| Síntoma | Qué hacer |
|---|---|
| `be`/`ba` en `CreateContainerConfigError` | Normal hasta que RDS termine |
| El log repite error de permisos o credenciales al buscar RDS | Copia el endpoint (RDS → Connectivity) y en el master: `sudo agro-rds ENDPOINT` |
| `ImagePullBackOff` | La imagen no existe o es privada: paso 2 |
| Job `db-init` reintenta | `kubectl -n agropacayales-namespace logs job/db-init`. Si espera a Mongo: en `ec2-mongodb` mira `/var/log/agro-mongo.log` |
| Un nodo no aparece | En ese nodo: `tail /var/log/agro-worker.log` |
| `KeyPair does not exist` | Cambia `KeyName` por una llave que exista en us-east-1 |
| `DB instance class not available` | Cambia `RdsClass` a `db.t3.medium` o `db.t3.micro` |
| Cambiaron las IP tras reiniciar el lab | Los Outputs quedan viejos: usa la IP pública actual de cada EC2. Verifica que RDS esté iniciado (Actions → Start) |

## 7. Al terminar
```powershell
.\eliminar.ps1
```
o CloudFormation → stack → **Delete**. Borra también las bases, sin copia.

## 8. Modificar algo
- Cambias código de `fe`/`be`/`ba`: `.\subir-imagenes.ps1`
- Cambias `k8s/` o `src/`: `python build.py` regenera `cloudformation.yaml`
- `cloudformation.yaml` lleva los manifiestos comprimidos (base64) para que baste subir un solo archivo. La versión legible está en `k8s/`, y en el master en `~/k8s-manifests`.

## 9. Guía por criterio (rúbrica completa)

### 9.1 Cloud Computing: 4 servicios y costo mensual (2 pts)
Servicios: **VPC, EC2, RDS, EBS**. MongoDB está en EC2; no uses Atlas.

En https://calculator.aws → **Create estimate**, región **US East (N. Virginia)**, 730 h/mes, **On-Demand**:

| Servicio | Qué poner | USD/mes |
|---|---|---|
| EC2 | 3 × t3.small Linux | 45.55 |
| EC2 | 2 × t3.medium Linux | 60.74 |
| EC2 | 1 × t3.large Linux | 60.74 |
| EBS | 130 GB gp3 (5 × 20 + 1 × 30) | 10.40 |
| RDS for SQL Server | Express, db.t3.small, Single-AZ, License included, 20 GB gp2 | 34.42 |
| VPC | 6 direcciones IPv4 públicas | 21.90 |
| **Total estimado** | | **233.75** |

Guarda el link con **Share**. El total oficial es el que dé la calculadora. `aws-final-stack/COSTOS_AWS_CALCULADORA.md` quedó viejo (no cuenta las IPv4 y usa otros tamaños).

### 9.2 Persistencia políglota (2 pts), desde la web
1. **Maestro → MongoDB:** web → Parcelas → registra una. En Compass: `plots` → refresca → aparece.
2. **Transacción → SQL Server:** web → Cosechas → registra usando cultivos existentes. En SSMS:
```sql
SELECT TOP 1 * FROM harvest ORDER BY id_harvest DESC;
SELECT TOP 5 * FROM harvest_planting_cycle ORDER BY 1 DESC;
```
3. **Usa datos del maestro:** web → Actividades → elige un insumo. La fila de `detalle_actividad` en SQL Server guarda `id_insumo`, el mismo `_id` de `supplies` en MongoDB, con su precio.
4. **Valida:** en Swagger usa un insumo que no existe (`INS-XXX-999`) → 400 "no existe en MongoDB".
5. **Scripts:** `bd-scripts-agropacayales/`. Se ejecutaron solos al levantar. *No los vuelvas a correr en plena demo: borran y recrean los datos.*

### 9.3 Transacción cabecera + detalle en un request (1 + 1 pts)
`SwaggerBackend1` → **Try it out**. Los tres se probaron con estos datos:

`POST /api/harvest`
```json
{"responsable":"Ana Félix","fechaCosecha":"2026-11-20","detalles":[{"idCultivo":1,"kilosOptimos":900,"kilosMerma":50},{"idCultivo":2,"kilosOptimos":500,"kilosMerma":20}]}
```
`POST /api/actividades-cultivos` (anota el `idActividad` de la respuesta)
```json
{"idCultivo":1,"tipoActividad":"FERTILIZACION","descripcion":"demo","detalles":[{"idInsumo":"INS-PEST-006","cantidad":2}]}
```
`POST /api/asignaciones-trabajadores`
```json
{"idActividad":151,"horasTrabajadas":4,"observacion":"demo","detalles":[{"idUsuario":"USR-OPE-062","costoManoObra":60}]}
```
Listar con detalles: `GET` de las mismas rutas. Regla de negocio: `kilosOptimos` 10 y `kilosMerma` 90 → 400 (merma > 20%).

### 9.4 Importar CSV/Excel (0.5) y exportar PDF/Excel (1)
- Archivos de 15 filas en `csv-y-excel-importacion/` (Ana: parcelas, Axel: usuarios, Hugo: insumos).
- Swagger: `POST /api/parcelas/importar/csv` o `/excel` → `"importados":15,"fallidos":0`.
- **Importa cada archivo una sola vez**: los nombres y correos son únicos y la segunda vez fallan. Para ensayar usa el CSV y guarda el Excel para la evaluación.
- `GET /api/parcelas/exportar/pdf` y `/excel`, parámetro `estado`: `activos`, `inactivos`, `todos`.

### 9.5 Móvil (3.5 pts)
| Criterio | Cómo mostrarlo |
|---|---|
| Login | `ana@agro.com` / `Password123!` |
| CRUD | Parcelas: listar, crear, editar, eliminar, restaurar |
| Reportes | Parcelas → botones **Excel** / **PDF** |
| Avanzada | Ver aviso |

> **Aviso:** con el código actual, el GPS real y el escaneo QR **en vivo** funcionan en navegador (`npm run web`, en `http://localhost:8082`). En Expo Go, el GPS puede devolver una coordenada fija del fundo y la cámara QR en vivo no se activa. Fotos y lectura de QR desde imagen usan la galería.

### 9.6 Parámetros dinámicos, backend analítico (0.5)
En `SwaggerBackend2`, ejecuta primero sin filtros y luego con filtros:

| Endpoint | Filtro |
|---|---|
| `/api/v1/analytics/cosechas/resumen` | `fecha_inicio=2026-11-20`, `fecha_fin=2026-11-20` |
| `/api/v1/analytics/campo/actividades/por-tipo` | `tipo_actividad=FERTIRRIEGO NUTRICIONAL` |
| `/api/v1/analytics/campo/insumos/stock-critico` | `limite=5` |
| `/api/v1/analytics/personal/mensual` | `agrupar_por=actividad` |
| `/api/v1/analytics/personal/parcelas-por-suelo` | `en_uso=true` |

Que coincide con la base (compara con `kilos_optimos` y `kilos_merma` del primero):
```sql
SELECT SUM(d.kilos_optimos), SUM(d.kilos_merma) FROM harvest h
JOIN harvest_planting_cycle d ON d.id_harvest = h.id_harvest
WHERE h.estado = 1 AND h.fecha_cosecha = '2026-11-20';
```

### 9.7 Dashboards (1 + 1)
Web → Dashboard → pestañas *Resumen Ejecutivo* (general) y *Labores e Insumos*, *Cosechas*, *Mano de Obra* (secciones). Abre F12 → **Network** para mostrar que los datos vienen de `/api/v1/analytics/...`. **Pon al lado tu Figma.**

### 9.8 Lo que depende de ti
- **CODER (1.5):** tus revisiones y cobertura en be, ba, fe, mo.
- **Figma:** los diseños del dashboard general y de tu sección.
- **Calculadora AWS:** el link guardado.

### 9.9 Orden sugerido
Levantar → `agro-estado` → Compass y SSMS → app móvil → `agro-demo` dos veces → dejar todas las pestañas abiertas.
