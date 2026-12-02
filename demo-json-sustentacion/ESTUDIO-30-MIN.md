# AgroPacayales T05 — estudiar en 30 minutos

| Minuto | Qué estudiar |
|---|---|
| 0–6 | 1. La historia del restaurante y el viaje de un dato |
| 6–13 | 2. Kafka, Prometheus, Grafana y aislamiento |
| 13–19 | 3. Demos en vivo |
| 19–26 | 4. Criterios y examen rápido |
| 26–30 | 5. Dónde está el código, y tu `RUTAS.md` |
| Antes de exponer | 6. Rúbrica completa: qué mostrar y qué decir |

**Cómo leer este cuadro:** la izquierda dice cuántos minutos dedicar y la derecha qué parte leer. Empieza arriba y baja. Si un cuadro te cuesta, lee solo el párrafo que está debajo: explica lo mismo con palabras.

Primero entiende la comparación y luego di con tus palabras lo que está en **Dilo así**. No lo memorices todo.

Tu carpeta: [Ana](ana-felix/RUTAS.md) · [Axel](axel-huapaya/RUTAS.md) · [Hugo](hugo-fernandez/RUTAS.md). Trae los JSON, el orden de las rutas y un `postman.json` importable.

| Integrante | Maestro (MongoDB) | Transaccional (SQL Server) | Su sección del dashboard |
|---|---|---|---|
| Ana Félix | Parcelas `/api/parcelas` | Cosechas `/api/harvest` | Cosechas `/api/v1/analytics/cosechas/…` |
| Axel Huapaya | Usuarios `/api/usuarios` | Asignaciones `/api/asignaciones-trabajadores` | Personal `/api/v1/analytics/personal/…` |
| Hugo Fernández | Insumos `/api/insumos` | Actividades `/api/actividades-cultivos` | Campo `/api/v1/analytics/campo/…` |

**Cómo leer este cuadro:** busca tu nombre y lee hacia la derecha. El **maestro** es lo que se registra primero (datos base) y vive en MongoDB. El **transaccional** es lo que pasa en el campo usando esos datos y vive en SQL Server. Por ejemplo: Ana registra una parcela y después una cosecha.

Cultivos y fichas de campo son compartidos. Los JSON usan datos semilla: `idCultivo` 49 y 50 (cosechas de Ana; 47 y 48 de repuesto), `idCultivo` 1 (Hugo), `idActividad` 1 (Axel), `INS-PEST-006` y `USR-OPE-062`. Si los borraste, cámbialos por otro id de la lista.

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

**Cómo leer este cuadro:** la primera columna es algo que ya conoces; la segunda, su nombre técnico; la tercera, para qué sirve. Dilo en orden: "la caja fuerte es SQL Server y guarda las transacciones". Si te preguntan por Kafka, piensa primero en *el buzón* y después di la respuesta técnica. Ninguna pieza trabaja sola: la web recibe, Spring revisa, las bases guardan, Kafka avisa y Flask cuenta.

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

**Cómo leer este cuadro:** es un diccionario. No hace falta memorizarlo: léelo una vez y vuelve cuando aparezca una palabra rara. Las cinco más importantes son **contenedor, pod, nodo, endpoint y JSON**. Un nodo (computadora) tiene pods (cajas) y cada pod tiene contenedores (programas). Tú llenas un JSON (formulario) y lo envías a un endpoint (ventanilla).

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

**Cómo leer este cuadro:** cada fila es una computadora. La columna 2 dice qué programa vive ahí y la 3 la puerta para entrar. Para abrirlo escribes `http://IP:puerto`: la web es `:30000`, Spring `:30001`, Flask `:30002`, Prometheus `:30090` y Grafana `:30300`. MongoDB y RDS están aparte porque son las bases. El puerto 1433 siempre es SQL Server y el 27017 siempre es MongoDB.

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

**Cómo leer este cuadro:** imagina el correo. Spring **escribe** la carta (productor), la deja en un **buzón** con nombre (tópico), cada carta recibe un **número** (offset) y Flask la **lee** (consumidor). Si Flask leyó hasta la carta 10 y hay 13, el LAG es 3: le faltan tres. Cuando llega a 0 está al día.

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

**Cómo leer este cuadro:** lee "la palabra significa…". Todo se resume así: Prometheus hace una **visita** (scrape) a cada **objetivo** (target), anota **números** (métricas), y tú le **preguntas** con PromQL. Si el objetivo no contesta, queda DOWN y ya sabes dónde está el problema.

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

**Cómo leer este cuadro:** son cinco piezas para el mismo fin: que cada programa esté en su computadora. Primero pones el **letrero** al salón (label), luego el alumno tiene su **horario** (nodeSelector), la puerta está **cerrada** (taint) y solo entra quien tiene **llave** (toleration). El **vigilante** (Security Group) está afuera y revisa las conexiones de red, no los pods.

**¿Por qué se necesitan los dos?** La llave (toleration) te deja entrar, pero no te obliga a ir. El horario (nodeSelector) te manda ahí, pero sin llave no entras. Juntos aseguran que **va ahí y que nadie más se mete**.

**NoSchedule** = "no aceptes pods nuevos sin permiso".

**¿Por qué Kafka, Prometheus y Grafana tienen su nodo 4?** Usan bastante memoria. Si se llenan, no les quitan recursos a los backends ni al frontend.

**Los vigilantes (Security Groups):**

| Vigilante | A quién deja pasar |
|---|---|
| `cluster-sg` | A internet por 30000 (web), 30001 (Spring), 30002 (Flask), 30090 (Prometheus), 30300 (Grafana), 22 (SSH), y 1433/27017 para ver las bases |
| `mongodb-sg` | A MongoDB (27017) **solo** desde el clúster |
| `rds-sg` | A SQL Server (1433) **solo** desde el clúster |

**Cómo leer este cuadro:** lee "este vigilante deja pasar a…". Lo importante es que las bases no dejan entrar a internet: solo al clúster. Es como una bóveda a la que solo entran los trabajadores del banco.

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

**Cómo leer este cuadro:** es un traductor: izquierda es inglés, derecha lo que hace. Ejemplo: `kubectl get pods` = "muéstrame los pods". Si algo falla usa siempre este orden: `get` para ver cuál, `describe` para el motivo y `logs` para lo que dijo el programa.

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

**Cómo leer este cuadro:** copia la izquierda en Prometheus; la derecha es la pregunta en español. No memorices la fórmula. Solo di qué mide y si el resultado es bueno: `up` en 1 es bueno, CPU muy alta es señal de carga y LAG en 0 es que Flask está al día.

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

**Cómo leer este cuadro:** lee "EC2 es como alquilar computadoras, las usamos para… y cuestan…". Los tres primeros son cosas que alquilas (computadora, disco, base) y el último es la dirección para llegar a ellas. La suma es lo que pagaríamos si todo quedara prendido todo el mes. El detalle de la cuenta está en la sección 6.1.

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

**Cómo leer este cuadro:** sigue el camino de arriba hacia abajo: la recepción recibe, revisa el formulario, el jefe decide con las reglas y el archivador guarda. Ejemplo: la regla "no cosechar dos veces" está en `service`, porque es una decisión; guardar la fila está en `repository`.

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

**Cómo leer este cuadro:** compara izquierda y derecha, fila por fila. MongoDB es una **carpeta con fichas**: cada ficha puede tener datos dentro de datos. SQL Server es un **cuaderno cuadriculado**: todo va en su casilla y se relaciona. Usamos cada una para lo que hace mejor.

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

**Cómo leer este cuadro:** izquierda lo que quieres hacer, derecha la dirección. El `+` significa "pega esto al final". Ejemplo completo: `/api/parcelas` + `/exportar/pdf?estado=todos` queda `/api/parcelas/exportar/pdf?estado=todos`. Lo que va después de `?` es el filtro.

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

**Cómo leer este cuadro:** toma la fila con tu nombre, abre esa ruta en Swagger y escribe el valor de la columna *Prueba*. Primero ejecútala sin filtro y anota un número; después con filtro y muestra que cambió. Eso demuestra que el parámetro es **dinámico**.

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

**Cómo leer este cuadro:** son los cargos de la orquesta. El Deployment es el contrato ("quiero uno siempre"), el Pod quien trabaja y el Service su número fijo. Si un Pod muere, llega otro con otro nombre, pero el Service sigue siendo el mismo y por eso la web no se entera.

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
| ¿De quién es `rdsadmin`? | De AWS RDS; no se borra ni se usa |
| ¿Qué creó la infraestructura? | CloudFormation |

**Cómo leer este cuadro:** tapa la columna derecha con la mano, responde en voz alta y destapa. Si fallas, vuelve a la sección donde está. Cuando aciertes 9 de 11 ya puedes exponer.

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
| Cerrar cultivo y liberar parcela | `BE/service/impl/CropHarvestService.java` |
| Siembra y parcela ocupada | `BE/service/impl/CropPlotService.java` |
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

**Cómo leer este cuadro:** si el profesor pregunta por algo de la izquierda, abre el archivo de la derecha. El número es la línea. `BE` es la carpeta larga de arriba. No leas todo el código: señala la línea y explica **qué regla cumple**.

## 6. Rúbrica completa: qué mostrar, cómo y qué decir

Cada criterio tiene lo mismo: **qué te piden**, **qué haces** y **qué dices**. Hazlo en este orden y no tendrás que improvisar.

### 6.1 TCC — 4 servicios de AWS y costo (2 pts)

**Qué te piden:** que bd, be, ba y fe funcionen usando 4 servicios **de AWS** y que sepas cuánto cuestan al mes.

**¿Cumplimos? Sí.** Lo revisamos en `aws-levantamiento/cloudformation.yaml`:

| # | Servicio | Qué tenemos | Quién lo usa | Dónde se ve en el código |
|---|---|---|---|---|
| 1 | **Amazon EC2** | 6 computadoras: 3 `t3.small`, 2 `t3.medium` y 1 `t3.large` | fe, be, ba, MongoDB, master y observabilidad | líneas 136 a 251 |
| 2 | **Amazon EBS** | 6 discos `gp3` cifrados: 5 de 20 GB y 1 de 30 GB = 130 GB | Cada EC2; ahí viven MongoDB y Kafka | `BlockDeviceMappings` |
| 3 | **Amazon RDS** | SQL Server Express, `db.t3.small`, 20 GB `gp2` | Las transacciones (bd) | líneas 110 a 132 |
| 4 | **Amazon VPC** | Red propia, 2 subredes, internet gateway, 3 Security Groups y 6 IP públicas | Todos: es la red | líneas 25 a 106 |

**Cómo leer este cuadro:** lee cada fila así: "usamos EC2 (servicio), son 6 computadoras (qué tenemos), para la web y los backends (quién lo usa) y está en estas líneas (prueba)".

**¿Por qué son cuatro y no uno?** Cada uno hace un trabajo distinto: EC2 **piensa** (procesa), EBS **guarda** (disco), RDS **administra la base SQL** y VPC **conecta y protege**. Si quitas EC2 no hay programas; sin EBS no hay disco; sin RDS no hay transacciones; sin VPC no hay red.

> **Si el profesor dice "EBS es parte de EC2":** "Se usan juntos, pero EBS es un servicio con su propia página, su propio precio por GB y sus propios snapshots; un volumen puede seguir existiendo aunque se apague la EC2". Además puedes nombrar **CloudFormation** (crea todo), que es un quinto servicio y no tiene costo adicional para estos recursos de AWS.

**¿De dónde salen los 233.75 USD?** Un mes se calcula con **730 horas**:

| Cuenta | Resultado |
|---|---|
| 3 × t3.small × 0.0208 × 730 | 45.55 |
| 2 × t3.medium × 0.0416 × 730 | 60.74 |
| 1 × t3.large × 0.0832 × 730 | 60.74 |
| **EC2** | **167.03** |
| **EBS:** 130 GB × 0.08 | **10.40** |
| **RDS:** 0.044 × 730 + 20 GB × 0.115 | **34.42** |
| **VPC:** 6 IP × 0.005 × 730 | **21.90** |
| **Total al mes** | **233.75** |

**Cómo leer este cuadro:** es como pagar un taxi por hora. "3 computadoras, a 0.0208 dólares la hora, por 730 horas". Luego sumas EC2 + EBS + RDS + VPC.

**Los números son un estimado** para *US East (N. Virginia)*. Si la calculadora muestra centavos diferentes, confía en la calculadora y di que AWS cambia precios. Los impuestos y el tráfico de internet no están incluidos.

**Cómo llenar la calculadora** (calculator.aws). **Elige N. Virginia en todos.**

1. **Amazon EC2**, tres veces: `t3.small` × 3, `t3.medium` × 2 y `t3.large` × 1. Linux, On-Demand, 730 h. **Deja el disco en 0.**
2. **Amazon Elastic Block Store (EBS)** como servicio aparte: 5 volúmenes `gp3` de 20 GB y 1 de 30 GB.
3. **Amazon RDS for SQL Server:** Single-AZ, Express, License included, `db.t3.small`, On-Demand, `gp2` 20 GB, backup 0.
4. **Amazon VPC:** 6 *In-use public IPv4*.
5. **Share** → copia el enlace.

> **Muy importante:** si pones el disco dentro del formulario de EC2, la calculadora **no muestra EBS como línea aparte**: el resumen diría EC2, RDS y VPC, o sea tres. Por eso EBS va separado y el disco de EC2 en 0. Si lo dejas en los dos, lo cuentas doble.

**Qué mostrar en la consola:** EC2 → Instances (6 running) · EC2 → Volumes (6) · RDS → Databases · VPC → Your VPCs · CloudFormation → Resources.

En **CloudShell** (ícono `>_` arriba en AWS), si está habilitado:
```bash
aws ec2 describe-instances --filters Name=instance-state-name,Values=running --query 'Reservations[].Instances[].[Tags[?Key==`Name`]|[0].Value,InstanceType,PublicIpAddress]' --output table
aws ec2 describe-volumes --query 'Volumes[].[VolumeId,Size,VolumeType,State]' --output table
aws rds describe-db-instances --query 'DBInstances[].[DBInstanceIdentifier,Engine,DBInstanceClass,DBInstanceStatus]' --output table
aws ec2 describe-vpcs --query 'Vpcs[].[VpcId,CidrBlock]' --output table
```
Cada comando enseña un servicio: EC2, EBS, RDS y VPC, en ese orden.

### 6.2 TCC — CODER, cobertura de código (1.5 pts)

**Qué te piden:** pruebas de **tus** revisiones en CODER en tus repos: 2 repos = 0.5, 3 = 1.0, 4 = 1.5. Esto se muestra en CODER con **tu cuenta**; no se puede preparar desde el código.

**Qué haces:** abre CODER → cada repo (be, ba, fe, mo) → tus revisiones → el porcentaje antes y después.
**Qué dices:** "Encontré esta observación, hice este cambio y la cobertura de cumplimiento subió a este valor". Lleva **un ejemplo concreto** por repo.

Para mostrar tus commits (cambia el nombre):
```bash
git log --author="TU_USUARIO" --oneline -15
```

### 6.3 Base de datos — persistencia políglota (2 pts)

**Qué te piden:** que un maestro se guarde en MongoDB, que una transacción use ese maestro y se guarde en SQL Server. **Debe hacerse desde la web o el móvil**, no solo en Swagger.

| Paso | Desde la web o el móvil | Dónde se comprueba |
|---|---|---|
| 1 | Crea una **parcela** | Compass → `plots`: aparece, `enUso: false` |
| 2 | Crea un **cultivo** y elige esa parcela (móvil) | SSMS → `cultivos`; en Compass la parcela ya dice `enUso: true` |
| 3 | Registra la **cosecha** de ese cultivo | SSMS → `harvest` y `harvest_planting_cycle` |
| 4 | Mira Cultivos | Salió de activos y está en eliminados / Cerrado |
| 5 | Vuelve a ver la parcela | `enUso: false`: quedó libre |

**Cómo leer este cuadro:** columna 2 es lo que **haces** y columna 3 la **prueba** de que se guardó. Son las dos bases trabajando en una sola historia.

```sql
SELECT TOP 5 id_cultivo, id_parcela, nombre, estado FROM dbo.cultivos ORDER BY 1 DESC;
SELECT TOP 5 * FROM dbo.harvest ORDER BY 1 DESC;
SELECT TOP 5 * FROM dbo.harvest_planting_cycle ORDER BY 1 DESC;
```
En `cultivos`, `estado = 1` es activo y `0` es cosechado o eliminado. El `id_parcela` es el mismo `_id` de MongoDB: **ese es el puente entre las dos bases**.

**Qué dices:** "La parcela vive en MongoDB y el cultivo en SQL Server guarda su id. Spring pregunta a MongoDB si existe y si está libre; si no, rechaza. Al cosechar, el cultivo se cierra en SQL y la parcela se libera en MongoDB".

*¿Y si MongoDB falla al liberar la parcela?* "La liberación ocurre dentro del flujo de la transacción SQL: si da error, SQL hace rollback. No es una transacción distribuida, pero evitamos guardar una cosecha con error".

Los otros: Axel usa **usuario** (Mongo) → **asignación** (SQL). Hugo usa **insumo** (Mongo) → **actividad** (SQL), y al *finalizar* descuenta stock en Mongo.

#### ¿Por qué en SSMS aparecen dos bases: `agropacayales_db` y `rdsadmin`?

**Explicación fácil:** imagina que alquilas un departamento. `agropacayales_db` es **tu departamento**, con tus cosas. `rdsadmin` es **el cuarto de máquinas del edificio**: lo usa el administrador (AWS) para el mantenimiento. Los dos están en el mismo edificio, pero el segundo no es tuyo.

| Base | Quién la creó | Qué guarda | ¿La usa nuestro sistema? |
|---|---|---|---|
| `agropacayales_db` | Nosotros, con el script SQL que corre solo al levantar | Cultivos, cosechas, actividades, asignaciones y auditoría | **Sí** |
| `rdsadmin` | **AWS**, al crear RDS | Objetos internos para administrar el servicio | **No** |

**Cómo leer este cuadro:** lee cada fila como una pregunta: ¿quién la hizo?, ¿qué tiene?, ¿la usamos? Solo la primera es nuestra. La segunda viene con RDS para SQL Server, aunque no la pidas.

**¿Por qué no se debe borrar `rdsadmin`?**

1. **AWS la necesita** para tareas de administración del servicio.
2. **No tenemos permiso:** el usuario maestro `agroadm` no es `sysadmin`; AWS se reserva ese control. Si lo intentas, debería salir un error de permisos. **No lo pruebes en la sustentación.**
3. **No es un error ni un duplicado:** no es una copia de nuestra base.
4. **No ganamos nada:** nuestro sistema no la usa, y en RDS pagamos por la instancia y el disco, no por cada base.

**¿Y `agropacayales_db`? Tampoco se borra:** ahí están las transacciones. Si se borra, Spring y Flask fallan al consultar SQL Server. El script podría volver a crearla, pero **solo con los datos de ejemplo**; se pierde lo que registraron.

*¿Y las "Bases de datos del sistema" (`master`, `model`, `msdb`, `tempdb`)?* Esas son propias de **SQL Server**. `rdsadmin` es propia de **Amazon RDS**. Tampoco se tocan.

**Comando para demostrarlo** (solo lee, no cambia nada):
```sql
SELECT name, create_date FROM sys.databases ORDER BY name;
USE agropacayales_db;
SELECT name FROM sys.tables ORDER BY name;
```
La primera línea lista todas las bases; las otras dos muestran que las tablas del proyecto están en `agropacayales_db`.

**Dilo así:**
> "Nuestra base es `agropacayales_db`. `rdsadmin` la crea Amazon RDS para administrar el servicio; no la creamos ni la usamos, y no se debe borrar. Que aparezca es además una prueba de que estamos en RDS y no en un SQL Server instalado en nuestra PC".

### 6.4 TSE — un solo request, listar, importar, exportar (3.5 pts)

| Te piden | Ruta (Ana / Axel / Hugo) | JSON |
|---|---|---|
| Transacción en **un** request (1) | `POST /api/harvest` · `/api/asignaciones-trabajadores` · `/api/actividades-cultivos` | tu `2-transaccional…/01-…` |
| Listar con detalles (1) | `GET` de la misma ruta | ninguno |
| Importar, 10 o más (0.5) | `POST /api/parcelas` · `usuarios` · `insumos` + `/importar/csv` o `/excel` | archivo de `csv-y-excel-importacion/` (15 filas) |
| Exportar, 10 o más (1) | `GET` + `/exportar/pdf` y `/exportar/excel` `?estado=todos` | ninguno |

**Cómo leer este cuadro:** busca la fila de lo que te pidan; en la columna 2 toma la ruta de **tu** nombre (siempre el orden Ana, Axel, Hugo).

**Qué dices:** "En un solo JSON va la cabecera (responsable, fecha) y la lista `detalles`. Con un POST se guardan ambas tablas; si un detalle falla, no se guarda nada".
**Al importar, señala la respuesta:** `totalFilas: 15, importados: 15, fallidos: 0`. Se importa una vez: si repites el archivo, los repetidos pueden salir como fallidos.

### 6.5 Móvil (3.5 pts)

| Te piden | Qué haces |
|---|---|
| Login (0.5) | Entra con `ana@agro.com` / `Password123!` |
| CRUD (2) | Tu maestro: listar → crear → editar → eliminar → ver eliminados → restaurar |
| Reporte (0.5) | En la lista del maestro pulsa exportar PDF o Excel |
| Función avanzada (0.5) | **Una por integrante:** GPS en parcelas, QR o foto |

**Cómo leer este cuadro:** izquierda es el puntaje, derecha es lo que tocas en la pantalla.

**Repártanse la función avanzada antes**, por ejemplo: Ana → **GPS** (botón "Capturar Coordenadas GPS" en Parcelas), Axel → **foto** de perfil en Usuarios, Hugo → **QR**. Ensáyenla en el equipo que usarán.
**Mejoras que puedes mostrar:** *Responsable* es una lista de usuarios y ya no se escribe el cultivo a mano, porque el sistema lo llena al sembrar.

### 6.6 Innovación — parámetros y dashboards (2.5 pts)

Swagger de Flask: Output `SwaggerBackend2`. **Tres pasos**, como pide la rúbrica:

1. **Funciona:** ejecuta sin filtros y muestra `200`.
2. **Acepta parámetros:** pon fechas, cultivo, rol o top.
3. **Coincide con la base:** compara con SQL.

```sql
-- Ana: compara con /cosechas/resumen usando las mismas fechas
SELECT SUM(d.kilos_optimos) AS optimos, SUM(d.kilos_merma) AS merma
FROM dbo.harvest h JOIN dbo.harvest_planting_cycle d ON d.id_harvest = h.id_harvest
WHERE h.estado = 1 AND h.fecha_cosecha BETWEEN '2026-11-01' AND '2026-12-31';
```
Los dos números deben ser iguales a `kilos_optimos` y `kilos_merma`. `SUM` suma, `JOIN` une cabecera con detalle y `BETWEEN` es "entre estas fechas".

**Dashboard por sección y general:** abre **Figma a la izquierda y la web a la derecha**. Di: "este gráfico del diseño es este de la web y su dato viene de este endpoint". Prueba: F12 → **Network** → cambia un filtro → se ve la llamada a `/api/v1/analytics/...`. El general junta los indicadores más importantes de Cosechas, Campo y Personal. Verifica que tu Figma se parezca: eso no lo revisa el código.

### 6.7 Orquestadores — nodo 4 (1.5 pts)

```bash
kubectl -n $N get pods -o wide | grep -E 'kafka|prometheus|grafana'
kubectl describe node k8s-node-observability | grep -E 'Taints|role='
agro-demo
```
- **Línea 1:** deben decir `k8s-node-observability`. Si listas sin `grep` verás node-exporter en todos los nodos: es correcto, mide a cada uno.
- **Línea 2:** el taint `role=observability:NoSchedule` es la puerta con llave.
- **Línea 3:** registra una parcela y sigue el evento: Spring → Kafka → Flask/Pandas → MongoDB.

Luego abre **Prometheus → Targets** (todos UP) y **Grafana** (CPU y memoria por nodo, Kafka y tráfico).

### 6.8 Orquestadores — aislamiento y arquitectura (2 pts)

```bash
kubectl get nodes --show-labels
kubectl -n $N get pods -o wide
kubectl describe nodes | grep -E '^Name:|^Taints:'
kubectl -n $N get deploy -o custom-columns='APP:.metadata.name,NODO:.spec.template.spec.nodeSelector,LLAVE:.spec.template.spec.tolerations[*].value'
kubectl -n $N get svc
curl -s localhost:30002/status/database; echo
agro-estado
```
| Comando | Qué prueba |
|---|---|
| 1 | Cada nodo tiene su letrero `role=...` |
| 2 | Cada proyecto corre en su nodo (columna NODE) |
| 3 | Cada nodo tiene su puerta con llave |
| 4 | Cada programa pide su nodo y tiene su llave |
| 5 | Puertos internos (ClusterIP) y externos (NodePort) |
| 6 | El analítico llega a SQL Server y a MongoDB |
| 7 | Todo lo anterior en una sola salida |

**Cómo leer este cuadro:** ejecuta el comando con ese número y di la frase de la derecha mientras señalas la pantalla.

**Security Groups en la consola:** EC2 → Security Groups → `agropacayales-rds-sg` → *Inbound rules*: puerto **1433**, origen `agropacayales-cluster-sg`. Igual en `agropacayales-mongodb-sg` con **27017**. Di: "el origen no es una IP sino el grupo del clúster; solo nuestras máquinas entran a las bases".

**Comunicación interna:** los pods se llaman por nombre (`kafka:9092`). **Externa:** por IP y NodePort. **Documentación:** los dos Swagger.

### 6.9 Tabla final: ¿qué me puede faltar?

| Criterio | Puntos | Estado |
|---|---|---|
| 4 servicios y costo | 2 | Cumple en la plantilla; lleva el enlace de tu calculadora |
| CODER | 1.5 | **Depende de ti:** lleva tus evidencias |
| Políglota | 2 | Listo: hazlo desde web o móvil |
| Transacción y listar | 2 | JSON probados |
| Importar y exportar | 1.5 | Probados con 15 filas |
| Móvil | 3.5 | Ensáyalo en tu equipo |
| Parámetros | 0.5 | Listo |
| Dashboards | 2 | **Ten Figma abierto** |
| Nodo 4 | 1.5 | Corre `agro-demo` antes de empezar |
| Aislamiento | 2 | Corre `agro-estado` antes de empezar |

**Cómo leer este cuadro:** mira la última columna; lo que está en **negrita** es lo que nadie más que tú puede llevar.

### 6.10 Diez minutos antes de exponer

1. `agro-estado`: nodos `Ready`, pods `Running`, targets `UP`.
2. Deja abiertas las pestañas de Outputs, CloudFormation, EC2, RDS y Security Groups.
3. SSMS y Compass conectados.
4. Grafana en *Last 15 minutes*, refresco 5s.
5. Figma, CODER y tu enlace de la calculadora.
6. Tu `RUTAS.md` y los JSON a mano; no uses los de "una vez" mientras ensayas.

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

**Cómo leer este cuadro:** busca a la izquierda lo que ves en pantalla y haz lo de la derecha. Mantén la calma y explica qué estás revisando: saber diagnosticar también demuestra que conoces el sistema.

