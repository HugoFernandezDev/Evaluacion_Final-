# Estimación de Costos Mensuales en AWS — AgroPacayales S.A.C. (Equipo T05)

**Región:** US East (N. Virginia) `us-east-1` · **Modalidad:** On-Demand (730 horas/mes) · **100% Servicios AWS** (4 servicios diferentes)

> [!TIP]
> Para generar el reporte oficial en PDF/enlace en **AWS Pricing Calculator** (`https://calculator.aws/#/createCalculator`), agrega exactamente los 4 servicios de la tabla inferior en `us-east-1`.

---

## Desglose de los 4 Servicios AWS

| # | Servicio AWS | Recurso / Especificación | Cantidad | Costo Unitario / Mes | Subtotal Mensual (USD) |
| :-: | :--- | :--- | :-: | --: | --: |
| 1 | **Amazon VPC** | VPC dedicada (`10.40.0.0/16`), 2 Subnets Públicas (2 AZs), Internet Gateway, Route Tables, 3 Security Groups estrictos (`1433`, `27017`, `30000-30300`) | 1 VPC | \$0.00 | **\$0.00** |
| 2 | **Amazon EC2** | `t3.small` (2 vCPU, 2 GiB RAM) — `k8s-master`, `k8s-node-frontend`, `k8s-node-backend2`, `ec2-mongodb` | 4 instancias | \$15.18 | **\$60.74** |
| 2 | **Amazon EC2** | `t3.medium` (2 vCPU, 4 GiB RAM) — `k8s-node-backend1` (Spring WebFlux) | 1 instancia | \$30.37 | **\$30.37** |
| 2 | **Amazon EC2** | `t3.large` (2 vCPU, 8 GiB RAM) — `k8s-node-observability` (Kafka + Prometheus + Grafana) | 1 instancia | \$60.74 | **\$60.74** |
| 3 | **Amazon RDS** | **SQL Server Express** (`db.t3.small`, 2 vCPU, 2 GiB RAM, Single-AZ, License Included, 20 GB gp2) | 1 instancia | \$34.62 | **\$34.62** |
| 4 | **Amazon EBS** | Volúmenes raíz **GP3** (5 × 20 GB + 1 × 30 GB = **130 GB** a \$0.08/GB-mes) | 130 GB | \$0.08/GB | **\$10.40** |
| | | **TOTAL ESTIMADO MENSUAL (On-Demand 24/7)** | | | **\$196.87 / mes** |

> **Nota sobre costo en Laboratorio (AWS Academy Learner Lab):**
> El consumo real por hora de toda la arquitectura encendida es de aproximadamente **\$0.27 / hora** (usando el crédito de \$50 o \$100 del Learner Lab puedes tener todo activo durante la sustentación gastando menos de \$1.50). Al terminar tu sustentación, basta eliminar el stack en **CloudFormation → Delete** para detener el 100% de la facturación.

---

## Evidencias de los 3 Criterios de Evaluación cubiertos por el Stack

1. **Taller de Cloud Computing (2 pts):**
   - 4 servicios diferentes 100% AWS: **VPC**, **EC2**, **RDS (SQL Server)** y **EBS (gp3)**. Cero servicios externos (sin MongoDB Atlas).
   - Presupuesto mensual calculado en AWS Pricing Calculator (**\$196.87/mes**).
2. **Orquestación y Aislamiento Multi-Nodo en Kubernetes (2 pts):**
   - `kubectl get nodes --show-labels` y `kubectl get pods -n agropacayales-namespace -o wide` demuestran:
     - `k8s-node-frontend` (`role=frontend`, taint `role=frontend:NoSchedule`) → `frontend` (`:30000`)
     - `k8s-node-backend1` (`role=backend1`, taint `role=backend1:NoSchedule`) → `backend-transaccional` (`:30001/swagger-ui.html`)
     - `k8s-node-backend2` (`role=backend2`, taint `role=backend2:NoSchedule`) → `backend-analitico` (`:30002/docs/`)
   - Security Groups estrictos: `sg-agropacayales-rds-sqlserver` (`1433`) y `sg-agropacayales-ec2-mongodb` (`27017`) permiten tráfico **EXCLUSIVAMENTE** desde `sg-agropacayales-k8s-cluster`.
3. **Observabilidad y Streaming de Eventos en Nodo 4 (1.5 pts):**
   - `k8s-node-observability` (`role=observability`, taint `role=observability:NoSchedule`) ejecuta **EXCLUSIVAMENTE**: `kafka` (KRaft), `kafka-event-bridge` (productor + consumidor + métricas), `prometheus` (`:30090/targets` todos `UP`) y `grafana` (`:30300`, dashboard multi-nodo + eventos Kafka pre-cargado).
   - Flujo en vivo: cualquier registro en Backend 1 (o ejecutando `/home/ubuntu/verificar-sustentacion.sh` en `k8s-master`) publica en el tópico `agropacayales-business-events` de Kafka, el consumidor lo procesa en tiempo real, lo reenvía a Flask y actualiza el contador en Grafana.
