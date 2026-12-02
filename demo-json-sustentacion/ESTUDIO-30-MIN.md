# AgroPacayales T05 — estudiar en 30 minutos

| Minuto | Qué estudiar |
|---|---|
| 0–6 | 1. La historia del restaurante y el viaje de un dato |
| 6–13 | 2. Kafka, Prometheus, Grafana y aislamiento |
| 13–19 | 3. Demos en vivo |
| 19–26 | 4. Criterios y examen rápido |
| 26–30 | 5. Dónde está el código, y tu `RUTAS.md` |

Primero entiende la comparación y luego di con tus palabras lo que está en **Dilo así**. No lo memorices todo.

Tu carpeta: [Ana](ana-felix/RUTAS.md) · [Axel](axel-huapaya/RUTAS.md) · [Hugo](hugo-fernandez/RUTAS.md). Trae los JSON, el orden de las rutas y un `postman.json` importable.

| Integrante | Maestro (MongoDB) | Transaccional (SQL Server) | Su sección del dashboard |
|---|---|---|---|
| Ana Félix | Parcelas `/api/parcelas` | Cosechas `/api/harvest` | Cosechas `/api/v1/analytics/cosechas/…` |
| Axel Huapaya | Usuarios `/api/usuarios` | Asignaciones `/api/asignaciones-trabajadores` | Personal `/api/v1/analytics/personal/…` |
| Hugo Fernández | Insumos `/api/insumos` | Actividades `/api/actividades-cultivos` | Campo `/api/v1/analytics/campo/…` |

Cultivos y fichas de campo son compartidos. Los transaccionales usan `idCultivo` 1 y 2, `idActividad` 1, `INS-PEST-006` y `USR-OPE-062`, que vienen en los datos semilla. Si los borraste, cámbialos por otro id de la lista.

## 1. El sistema, explicado fácil

### 1.1 La historia

Imagina que AgroPacayales es **un restaurante muy ordenado**.

| En el restaurante | En nuestro sistema | Qué hace |
|---|---|---|
| El salón donde entra el cliente | **Frontend** (React) y **app móvil** | Pantallas y botones que ve la persona |
| El mozo que recibe el pedido y revisa que esté bien | **Backend 1** (Spring Boot) | Registra y valida |
| El contador que cuenta cuánto se vendió | **Backend 2** (Flask + Pandas) | Calcula resúmenes y gráficos |
| La caja fuerte con la contabilidad | **SQL Server** (RDS) | Guarda transacciones: cosechas, actividades, asignaciones |
| El archivador de fichas flexibles | **MongoDB** | Guarda maestros: parcelas, usuarios, insumos |
| El buzón de pedidos en la cocina | **Kafka** | Lleva avisos de un backend al otro |
| El inspector que mide cada 10 segundos | **Prometheus** | Anota si todo está vivo y cuánto consume |
| El televisor con los gráficos | **Grafana** | Muestra lo que anotó el inspector |
| El gerente que reemplaza a quien se enferma | **Kubernetes (K3s)** | Vigila y vuelve a levantar lo que se cae |
| El terreno y los locales alquilados | **AWS** | Nos presta computadoras por internet |
| El plano para construir todo igual siempre | **CloudFormation** | Archivo que crea toda la infraestructura |

### 1.2 Palabras que debes saber

| Palabra | Explicación fácil |
|---|---|
| **Servidor / nodo** | Una computadora. Las nuestras están en AWS y se llaman EC2 |
| **Contenedor** | Una lonchera cerrada: trae el programa y todo lo que necesita para funcionar |
| **Imagen Docker** | El molde con el que se fabrican esas loncheras |
| **Pod** | La caja más pequeña de Kubernetes; lleva uno o más contenedores |
| **Clúster** | Varias computadoras trabajando en equipo |
| **Master** | El jefe del clúster: decide dónde va cada pod |
| **Worker** | La computadora donde corren los pods |
| **Puerto** | El número de puerta de un programa. Frontend 30000, Spring 30001, Flask 30002 |
| **API** | La ventanilla por la que un programa le pide algo a otro |
| **Endpoint / ruta** | La dirección exacta de la ventanilla, por ejemplo `/api/parcelas` |
| **JSON** | El formulario lleno que entregas en la ventanilla |
| **Swagger** | La página para probar las ventanillas |
| **CRUD** | Crear, leer, actualizar y eliminar |
| **Maestro** | Datos base que se reutilizan (un usuario, un insumo) |
| **Transaccional** | Algo que ocurrió (una cosecha, una asignación) y usa los maestros |
| **Eliminado lógico** | No se borra: se marca como inactivo y se puede restaurar |

**Métodos:** `GET` = mirar · `POST` = crear · `PUT` = reemplazar los datos · `PATCH` = cambiar una parte · `DELETE` = borrar.

**Respuestas:** `200` = salió bien · `201` = se creó · `400` = enviaste algo que no cumple una regla · `404` = no existe · `422` = Flask no acepta el formato (una fecha mala, por ejemplo) · `500` = falló el servidor.

### 1.3 El viaje de un dato, paso a paso

Ana registra una cosecha:

```text
Pantalla → Spring → ¿los datos están bien? → SQL Server guarda
                                     │
                                     └→ Kafka → Flask/Pandas → MongoDB guarda el evento

Prometheus mide todo mientras tanto → Grafana lo muestra
```

1. Ana pulsa **Guardar** y la pantalla envía un JSON a Spring.
2. Spring revisa las reglas. Por ejemplo: la merma no puede pasar de 20%.
3. Si algo está mal, responde 400 y **no guarda nada**.
4. Si está bien, guarda la cosecha y sus detalles en SQL Server y responde 201.
5. Como salió bien, Spring deja un aviso en Kafka: "se creó una COSECHA".
6. Flask recoge el aviso, Pandas cuenta los eventos y se guarda en MongoDB.
7. El dashboard consulta a Flask y muestra los totales.

**Dilo así:**
> "AgroPacayales gestiona parcelas, insumos, personal y cosechas. Spring registra y Flask analiza. Los maestros están en MongoDB y las transacciones en SQL Server. Kafka comunica los backends sin que uno tenga que esperar al otro. Prometheus mide, Grafana muestra y K3s mantiene todo funcionando en AWS."

### 1.4 Dónde está cada cosa

| Nodo | Qué corre | Puerto |
|---|---|---|
| k8s-master | El jefe del clúster, y el paso hacia las bases (1433 y 27017) | 6443 |
| k8s-node-frontend (1) | React + Nginx | 30000 |
| k8s-node-backend1 (2) | Spring Boot | 30001 |
| k8s-node-backend2 (3) | Flask + consumidor Kafka | 30002 |
| k8s-node-observability (4) | Kafka, Prometheus, Grafana | 30090 y 30300 |
| EC2 aparte | MongoDB | 27017 |
| RDS | SQL Server Express | 1433 |

## 2. Kafka, Prometheus, Grafana y aislamiento, explicado fácil

### 2.1 Kafka = el buzón

**Sin Kafka:** Spring llama por teléfono a Flask. Si Flask no contesta, el aviso se pierde o Spring se queda esperando.

**Con Kafka:** Spring deja una carta en el buzón y sigue trabajando. Flask la lee cuando puede. Si Flask estaba apagado, **la carta sigue ahí**.

| Palabra de Kafka | Es como… | En nuestro proyecto |
|---|---|---|
| **Broker** | La oficina de correos | Un pod `kafka` en el nodo 4 |
| **Productor** | Quien envía la carta | Spring Boot |
| **Consumidor** | Quien la lee | Flask, contenedor `kafka-consumer` |
| **Tópico** | Un buzón con nombre | `agropacayales-business-events` |
| **Partición** | Los compartimentos del buzón | 3 por defecto |
| **Offset** | El número de la carta | Sirve para saber por dónde vamos |
| **Grupo** | El equipo que lee las cartas | `agropacayales-analytics-consumer` |
| **LAG** | Cartas sin leer | 0 = está al día |
| **KRaft** | El correo se organiza solo | No necesitamos otro programa llamado ZooKeeper |

Hay un segundo buzón, `agropacayales-analytics-results`, donde Flask deja el resumen que calculó Pandas.

**¿Y si llega la misma carta dos veces?** No se duplica. El `_id` se arma con la partición, el offset y la hora del mensaje; si llega otra vez, reemplaza al mismo documento. Eso se llama **idempotencia**.

**Dilo así:**
> "Usamos Kafka para que los backends no dependan de estar prendidos al mismo tiempo. Si Flask se cae, Spring sigue registrando y los eventos esperan."

**Si repreguntan:**
- *¿Kafka es una base de datos?* No es nuestra base principal. Guarda mensajes un tiempo para transportarlos; los datos viven en SQL Server y MongoDB.
- *¿Por qué un solo broker?* Es una demo y cuesta menos. En producción serían 3 para tener copias.
- *¿Y si se cae Kafka?* Los datos ya guardados siguen en la base; lo que se detiene es el envío de eventos. Sus mensajes están en el disco del nodo 4, así que no se borran porque se reinicie el pod.

### 2.2 Prometheus = el inspector

Cada **10 segundos** visita a todos y pregunta: "¿Estás vivo? ¿Cuánta CPU y memoria usas?". Apunta la respuesta con la hora. Como **él va a preguntar**, se dice que trabaja en modo **pull** (jalar).

| Palabra | Significa |
|---|---|
| **Métrica** | Un número medido, como la memoria libre |
| **Target** | Alguien a quien visita. Tenemos 16 |
| **Job** | Un grupo de targets. Tenemos 8 |
| **Scrape** | Una visita para recoger números |
| **Exporter** | Un traductor que muestra los números en el idioma de Prometheus |
| **PromQL** | El idioma para preguntarle cosas |
| **UP / DOWN** | Contestó / no contestó |

Los traductores son: **node-exporter** (computadoras), **cAdvisor** (contenedores) y **kafka-exporter** (Kafka).

**Dilo así:**
> "Prometheus nos avisa con números si algo está caído o usa demasiados recursos, sin entrar a cada servidor."

### 2.3 Grafana = el televisor

Prometheus tiene miles de números y es difícil leerlos. Grafana los convierte en gráficos. **Grafana no mide**: le pregunta a Prometheus y dibuja.

- **Datasource**: de dónde saca los datos (Prometheus).
- **Panel**: un gráfico.
- **Dashboard**: varios paneles juntos.

*¿Es lo mismo que el dashboard de nuestra web?* **No.** Grafana muestra la salud de las **computadoras**; nuestro dashboard muestra el **negocio** (kilos, costos, trabajadores).

> **Memoriza: Kafka transporta, Prometheus mide y Grafana muestra.**

### 2.4 Aislamiento = cada uno en su salón

Imagina un colegio donde cada salón es una computadora.

| En el colegio | En Kubernetes | Para qué |
|---|---|---|
| El letrero "Salón frontend" | **Label** `role=frontend` | Ponerle nombre al nodo |
| Tu horario dice "te toca en frontend" | **nodeSelector** | El pod pide ese nodo |
| La puerta con llave | **Taint** `role=frontend:NoSchedule` | No entra quien no tenga permiso |
| Tu llave | **Toleration** | El permiso para entrar |
| El vigilante de la puerta del colegio | **Security Group** | Decide qué conexiones de red entran |

**¿Por qué se necesitan los dos?** La llave (toleration) te deja entrar, pero no te obliga a ir. El horario (nodeSelector) te manda ahí, pero sin llave no entras. Juntos aseguran que **va ahí y que nadie más se mete**.

**NoSchedule** = "no aceptes pods nuevos sin permiso".

**¿Por qué Kafka, Prometheus y Grafana tienen su nodo 4?** Usan bastante memoria. Si se llenan, no les quitan recursos a los backends ni al frontend.

**Los vigilantes (Security Groups):**

| Vigilante | A quién deja pasar |
|---|---|
| `cluster-sg` | A internet por 30000 (web), 30001 (Spring), 30002 (Flask), 30090 (Prometheus), 30300 (Grafana), 22 (SSH), y 1433/27017 para ver las bases |
| `mongodb-sg` | A MongoDB (27017) **solo** desde el clúster |
| `rds-sg` | A SQL Server (1433) **solo** desde el clúster |

Cuando conectas SSMS o Compass, hablas con el **master**, y él pasa la conexión a la base. Las bases no reciben internet directamente.

*¿No es peligroso tener `DbCidr` abierto a todos?* Respuesta honesta: "Sí, es más abierto de lo ideal. Lo dejamos así para la demo; siguen pidiendo usuario y clave, y en producción pondríamos solo nuestra IP".

## 3. Demos en vivo, paso a paso

**Cómo entrar:** consola AWS → EC2 → Instances → marca `k8s-master` → botón **Connect** → **Connect**. Se abre una pantalla negra. Pega esto primero:

```bash
sudo -i
export KUBECONFIG=/etc/rancher/k3s/k3s.yaml
N=agropacayales-namespace
```
Línea 1: entra como administrador. Línea 2: dice dónde está la llave del clúster. Línea 3: guarda el nombre largo en `N` para no repetirlo. **Si cierras la pantalla, vuelve a pegar las tres.**

**Cómo leer un comando:** `kubectl -n $N get pods` = "Kubernetes (`kubectl`), en nuestro espacio (`-n $N`), muéstrame (`get`) los pods".

| Verbo | Significa |
|---|---|
| `get` | muéstrame la lista |
| `describe` | cuéntame todos los detalles |
| `logs` | muéstrame lo que escribió el programa |
| `exec` | ejecuta algo dentro del contenedor |
| `scale` | cambia cuántas copias hay |
| `delete` | borra |
| `rollout restart` | reinicia |

### Demo 1 — Todo está vivo
```bash
kubectl get nodes -o wide
kubectl -n $N get pods -o wide
kubectl -n $N get svc
```
- **Qué verás:** nodos en `Ready`, pods en `Running` y los puertos de cada servicio.
- **Di:** "Tenemos un master y cuatro workers. La columna NODE muestra que cada pod está en su nodo".

### Demo 2 — Seguir una carta por Kafka
Crea un registro con tu `01-….json` en Swagger. Luego:
```bash
kubectl -n $N logs deploy/backend-transaccional --tail=200 | grep PUBLICADO | tail -3
kubectl -n $N logs deploy/backend-analitico -c kafka-consumer --tail=50 | grep CONSUMIDO | tail -3
kubectl -n $N exec deploy/kafka -c kafka -- /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:9092 --list
kubectl -n $N exec deploy/kafka -c kafka -- /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server kafka:9092 --describe --group agropacayales-analytics-consumer
```
- **Qué hace cada línea:** 1) Spring envió la carta. 2) Flask la leyó. 3) lista los buzones. 4) muestra cuántas faltan leer.
- `grep PUBLICADO` = solo las líneas con esa palabra. `tail -3` = las últimas tres.
- **Qué verás:** el mismo número de `offset` en PUBLICADO y CONSUMIDO (si coincide la partición) y `LAG` en 0.
- **Di:** "Es el mismo evento: salió de Spring y llegó a Flask".
- **Más fácil:** escribe `agro-demo` y hace todo el recorrido solo.

### Demo 3 — Apagar Flask y no perder nada (la mejor)
```bash
kubectl -n $N scale deploy/backend-analitico --replicas=0
```
`replicas=0` = cero copias, queda apagado. Ahora crea **2 registros** en Swagger de Spring: responden **201** igual. Mira las cartas esperando (`LAG` mayor que 0; puede tardar unos segundos):
```bash
kubectl -n $N exec deploy/kafka -c kafka -- /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server kafka:9092 --describe --group agropacayales-analytics-consumer
```
Vuelve a prenderlo:
```bash
kubectl -n $N scale deploy/backend-analitico --replicas=1
kubectl -n $N rollout status deploy/backend-analitico
kubectl -n $N logs deploy/backend-analitico -c kafka-consumer --tail=10
```
- **Espera** cerca de un minuto.
- **Qué verás:** líneas `CONSUMIDO` de los registros que hiciste mientras estaba apagado.
- **Di:** "Flask dormía, las cartas esperaron en Kafka y al despertar las leyó. No se perdió ninguna".
- **No olvides volver a `replicas=1`**: mientras esté en 0, el dashboard no carga.

### Demo 4 — La puerta con llave (labels y taints)
```bash
kubectl get nodes --show-labels | grep role=
kubectl describe nodes | grep -E '^Name:|^Taints:'
kubectl -n $N run intruso --image=nginx --overrides='{"spec":{"nodeSelector":{"role":"frontend"}}}'
kubectl -n $N get pod intruso
kubectl -n $N describe pod intruso | tail -4
kubectl -n $N delete pod intruso
```
- **Qué pasa:** creamos un pod que quiere entrar al salón frontend **sin llave**.
- **Qué verás:** `Pending` (esperando) y un mensaje sobre un *taint* no tolerado.
- **Di:** "Kubernetes no lo deja entrar porque no tiene la toleration".
- La última línea borra al intruso.

### Demo 5 — Se cura solo
```bash
kubectl -n $N delete pod -l app=frontend
kubectl -n $N get pods -w
```
- `-w` = quedarse mirando. Sal con **Ctrl+C**.
- **Qué verás:** se borra uno y aparece **otro con distinto nombre**.
- **Di:** "El Deployment pide una copia; si falta, Kubernetes crea otra".

### Demo 6 — Prometheus
Abre el puerto `30090` → **Status → Targets**: todos en `UP`. Luego, en la pestaña de consultas, pega una y pulsa **Execute**:

| Consulta | Pregunta en español |
|---|---|
| `up` | ¿Quién está vivo? 1 = sí, 0 = no |
| `100 - (avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[2m])) * 100)` | ¿Cuánta CPU usa cada computadora, en %? (100 menos lo que está descansando) |
| `sum by (instance) (node_memory_MemAvailable_bytes) / 1024 / 1024` | ¿Cuántos MB de memoria le quedan a cada una? |
| `sum(kafka_consumergroup_lag) by (consumergroup)` | ¿Cuántas cartas faltan leer? |

### Demo 7 — Grafana
Abre el puerto `30300` y déjalo en pantalla mientras haces la demo 2 o 3. **Di:** "Estos gráficos no los dibujamos a mano: salen de lo que Prometheus está midiendo ahora".

### Demo 8 — Dos bases trabajando juntas (políglota)
1. **Axel o Hugo:** envía tu `03-error-….json`. Responde 400: "no existe en MongoDB".
2. **Di:** "Spring preguntó a MongoDB antes de guardar; como no existe, SQL Server no guardó nada".
3. **Ana:** envía `03-error-merma.json`. Responde 400 por pasar de 20%.
4. Envía tu `01-….json` del transaccional y muestra la fila nueva en SSMS:

```sql
SELECT TOP 5 * FROM dbo.harvest ORDER BY 1 DESC;              -- Ana
SELECT TOP 5 * FROM dbo.harvest_planting_cycle ORDER BY 1 DESC;
SELECT TOP 5 * FROM dbo.asignacion_cabecera ORDER BY 1 DESC;  -- Axel
SELECT TOP 5 * FROM dbo.asignacion_detalle ORDER BY 1 DESC;
SELECT TOP 5 * FROM dbo.actividad_cultivo ORDER BY 1 DESC;    -- Hugo
SELECT TOP 5 * FROM dbo.detalle_actividad ORDER BY 1 DESC;
```
`TOP 5` = solo cinco; `ORDER BY 1 DESC` = primero las últimas.

5. Muestra el maestro en Compass, base `agropacayales_db`, colección `plots`, `users` o `supplies`, filtro `{ "_id": "pega aquí el id" }`.

## 4. Cada criterio, explicado fácil

### TCC — cuatro servicios de AWS y costos

| Servicio | Es como… | Para qué lo usamos | USD/mes aprox. |
|---|---|---|---|
| **EC2** | Alquilar computadoras | Master, 4 workers y MongoDB | 167.03 |
| **EBS** | El disco duro de esas computadoras | Guardar archivos y datos | 10.40 |
| **RDS** | Alquilar una base con técnico incluido | SQL Server | 34.42 |
| **VPC** (IP públicas) | El barrio privado y sus direcciones | Red, Security Groups, IP | 21.90 |
| **Total** | | | **233.75** |

Es un **estimado** con todo prendido el mes completo. Si se apagan las EC2, baja su costo, pero los discos se siguen cobrando.

- *¿Por qué RDS para SQL Server?* "AWS se encarga del mantenimiento del motor; nosotros solo usamos la base".
- *¿Por qué MongoDB en EC2?* "Es más barato que DocumentDB, el servicio administrado de AWS".
- *¿Por qué K3s y no EKS?* "EKS cobra aparte por el master. K3s también es Kubernetes, pero liviano".
- *¿Por qué CloudFormation?* "Es una receta: siempre crea lo mismo y al borrar el stack se borra lo que creó. A mano es fácil olvidarse de algo".
- *¿Cómo ahorramos?* "Apagando las máquinas cuando no se usan, o eliminando el stack al terminar".

### CODER — código ordenado

Es como una empresa con áreas:

| Capa | Trabajo |
|---|---|
| `rest` | Recepción: recibe el pedido |
| `dto` | El formulario: qué datos se piden y se devuelven |
| `service` | El jefe: aplica las reglas |
| `repository` | El archivador: habla con la base |
| `model` | Cómo es cada dato guardado |

- *¿Por qué separarlo?* "Si cambia una regla, toco solo el service y no rompo lo demás".
- *¿Qué es WebFlux?* "Un mozo que no se queda parado esperando la cocina: mientras sale un plato, atiende otra mesa. Por eso es **no bloqueante**".
- *¿Qué es Mono y Flux?* "`Mono` es cero o un resultado; `Flux` es varios".
- *¿Por qué dos backends?* "Uno registra y otro analiza. Si el análisis trabaja mucho, no molesta al registro".

### Persistencia políglota

Políglota = habla varios idiomas. Nosotros usamos **dos tipos de base**.

| MongoDB (fichas flexibles) | SQL Server (tablas estrictas) |
|---|---|
| Documentos, parecidos a JSON | Filas y columnas |
| Parcelas, usuarios, insumos, fichas de campo | Cultivos, cosechas, actividades, asignaciones |
| Permite datos dentro de datos: `sistemaRiego` dentro de la parcela | Permite relaciones: una cosecha tiene varios detalles |
| Flexible | Seguro para movimientos con varios pasos |

**Ejemplo:** la asignación está en SQL Server y guarda `USR-OPE-062`. El usuario `USR-OPE-062` está en MongoDB.

- *¿Cómo se unen si son bases diferentes?* "SQL no puede poner una clave foránea hacia Mongo, así que Spring revisa en código que el id exista".
- *¿La transacción cubre las dos?* "No. Protege lo que se guarda en SQL Server: cabecera y detalles".

### TSE — transacciones, listar, importar y exportar

**Transacción = todo o nada.** Como comprar: si pagas, te dan el producto; si falla, te devuelven el dinero. No se queda a medias.

- **Cabecera:** los datos generales de la boleta (responsable, fecha).
- **Detalle:** cada línea de la boleta (cultivo, kilos).
- **Commit:** confirmar todo. **Rollback:** deshacer todo.

**Ejemplo de Ana:** envía 2 detalles y uno tiene 90% de merma. Se rechaza la cosecha entera.

**Merma** = lo que se pierde. Cálculo: `merma ÷ (óptimos + merma)`. Con 50 de merma y 900 óptimos: `50 ÷ 950 = 5.3%`, pasa. Con 90 y 10: `90 ÷ 100 = 90%`, se rechaza.

| Operación | Ruta |
|---|---|
| Listar | `GET` de tu ruta; la cabecera viene con sus detalles |
| Importar | `POST /api/parcelas` (o `usuarios`, `insumos`) + `/importar/csv` o `/importar/excel`, campo `file` |
| Exportar | `GET` de tu maestro + `/exportar/excel?estado=activos` o `/exportar/pdf?estado=todos` |

Importar = meter muchos registros desde un archivo. Exportar = descargarlos. `estado` puede ser `activos`, `inactivos` o `todos`. Los archivos están en `csv-y-excel-importacion/`.

**Regla del ciclo:** al cosechar, el cultivo sale de activos y pasa a eliminados, y su parcela queda libre para sembrar otra cosa. Un cultivo ya cosechado no se puede cosechar dos veces (400). Código: `CropHarvestService.java`, en `service/impl`.

### Móvil

"La app usa **la misma API** que la web. Por eso, si registro en el celular, aparece en la web". Tiene CRUD, QR, foto y ubicación.

**Mostrar:** en la carpeta `ASE251S4_T05_mo` ejecuta `npm run web` y abre `http://localhost:8082`.

**Si sale "No se pudo conectar con el servidor":** mira la URL.
- Mal: `http://3.93.174.29/:30001/api` (hay una `/` entre la IP y `:30001`)
- Bien: `http://3.93.174.29:30001/api`

La IP cambia con cada levantamiento: copia la actual de CloudFormation → Outputs. No afirmes que funciona en un teléfono real si no lo probaste.

### Innovación — parámetros dinámicos y dashboards

Es como el filtro de una tienda: dices "solo zapatillas" y cambian los resultados. En Swagger de Flask (puerto 30002):

| Quién | Ruta | Prueba | Significa |
|---|---|---|---|
| Ana | `/api/v1/analytics/cosechas/resumen` | `?fecha_inicio=2026-11-01&fecha_fin=2026-12-31` | Cosechas entre esas fechas |
| Axel | `/api/v1/analytics/personal/ranking-trabajadores` | `?top=3`, luego `?top=5` | Los primeros 3, luego 5 |
| Hugo | `/api/v1/analytics/campo/actividades/resumen` | `?tipo_actividad=CONTROL%20FITOSANITARIO` | Solo ese tipo. `%20` es un espacio |
| Todos | `/api/v1/analytics/cosechas/resumen` | `?fecha_inicio=malo` | Da 422: no es una fecha |

En Swagger escribe el valor en su casilla, con espacio normal: `CONTROL FITOSANITARIO`.

*¿Los números están escritos a mano?* "No. Consulto, creo una cosecha, vuelvo a consultar y `total_cosechas` sube en 1". Hazlo con la fecha de la cosecha dentro del filtro.

### Orquestadores — Kubernetes y el nodo 4

Un **orquestador** es el director de una orquesta: no toca los instrumentos, pero hace que todos toquen donde y cuando deben.

| Pieza | Explicación |
|---|---|
| **Pod** | El músico |
| **Deployment** | La orden: "siempre quiero un músico tocando"; si se va, llama a otro |
| **Service** | El número fijo para llamarlo, aunque cambie el músico |
| **NodePort** | La puerta hacia afuera, entre 30000 y 32767 |
| **Namespace** | La sala separada del proyecto: `agropacayales-namespace` |
| **Secret** | La caja donde van las claves |
| **DaemonSet** | "Uno en cada computadora", como node-exporter |

Para Kafka, Prometheus, Grafana, labels, taints y Security Groups usa la sección 2 y las demos 1 a 7.

### Examen rápido (tápate las respuestas)

| Pregunta | Respuesta |
|---|---|
| ¿Quién produce y quién consume? | Spring produce, Flask consume |
| ¿Qué es LAG 0? | No hay mensajes pendientes |
| ¿Quién mide y quién muestra? | Prometheus mide, Grafana muestra |
| ¿Taint o toleration es la llave? | La toleration. El taint es la puerta cerrada |
| ¿Dónde están los maestros? | MongoDB |
| ¿Y las transacciones? | SQL Server |
| ¿Qué es rollback? | Deshacer todo si algo falla |
| ¿Qué pasa si Flask cae? | Los eventos esperan en Kafka |
| ¿Qué pasa si muere un pod? | El Deployment crea otro |
| ¿Qué creó la infraestructura? | CloudFormation |

**Si no sabes una respuesta**, di: "Se lo muestro en el código" y busca en la tabla siguiente. No inventes.

## 5. Dónde está el código

**Cómo buscar rápido en VS Code:** `Ctrl+P` escribe el nombre del archivo · `Ctrl+G` escribe la línea · `Ctrl+Shift+F` busca una palabra en todo el proyecto.

Base de Spring (`BE`): `ASE251S4_T05-be/src/main/java/pe/edu/vallegrande/agropacayales/`

| Si preguntan por… | Abre |
|---|---|
| Rutas | `BE/rest/*Rest.java` |
| Regla de merma 20% (Ana) | `BE/service/impl/HarvestServiceImpl.java`: 35 y 175 |
| Usuario no existe (Axel) | `BE/service/impl/WorkerAssignmentServiceImpl.java`: 36 |
| Insumo y stock (Hugo) | `BE/service/impl/CropActivityServiceImpl.java`: 34, 37 y 191 |
| Transacción | `HarvestServiceImpl`: 82 · `WorkerAssignmentServiceImpl`: 93 · `CropActivityServiceImpl`: 76 |
| Bean de transacción | `BE/config/DatabaseConfig.java`: 31 |
| Dos bases | `BE/repository/mongo` y `BE/repository/r2dbc` |
| Importar / exportar | `BE/rest/ImportExportRest.java`: 29, 36, 43 y 58 |
| Seguridad JWT | `BE/security/JwtUtil.java` y `AuthWebFilter.java` |
| Cuándo se publica a Kafka | `BE/events/BusinessEventWebFilter.java`: 43–67 (solo si respondió 2xx) |
| Productor Kafka | `BE/events/KafkaEventProducer.java`: 34–40 |
| Consumidor Kafka | `ASE251S4_T05_ba/app/kafka_consumer.py`: 107 |
| Pandas | `kafka_consumer.py`: 50–63 |
| Guardar en Mongo | `kafka_consumer.py`: 66 |
| API analítica | `ASE251S4_T05_ba/app/routes/` |
| Dashboard | `ASE251S4_T05-fe/src/features/dashboard/` |
| Móvil | `ASE251S4_T05_mo/src/app/master` y `transaction` |
| Labels y taints | `aws-levantamiento/cloudformation.yaml`: 194, 213, 232 y 251 |
| nodeSelector y tolerations | `aws-levantamiento/k8s/02-apps-nodos-1-2-3.yaml`: 13 · `03-observabilidad-nodo-4.yaml`: 13 |
| Jobs de Prometheus | `aws-levantamiento/k8s/03-observabilidad-nodo-4.yaml`: 130 |
| Security Groups | `aws-levantamiento/cloudformation.yaml`: 67–106 |
| Tablas SQL | `aws-levantamiento/db-init/sqlserver.sql`: 51 |

## Si algo falla en vivo

| Ves | Haz |
|---|---|
| "ya fue cosechado o está eliminado" | Usa otro `idCultivo` activo de `GET /api/cultivos` |
| "Ya existe…" al crear | Cambia el nombre (o correo) del JSON; los JSON se usan una vez |
| No borra un insumo | Debe tener stock 0: por eso `02-editar.json` de Hugo lo pone en 0 |
| 400 por stock | `INS-PEST-006` se gasta con cada *finalizar*; usa otro insumo |
| Pod no Running | `kubectl -n $N describe pod NOMBRE \| tail` y `kubectl -n $N logs NOMBRE --previous` |
| Servicio raro | `kubectl -n $N rollout restart deploy/NOMBRE` |
| Nodo NotReady | Revisa la EC2 en la consola; si está detenida, iníciala |
