#!/bin/bash
set -euo pipefail
exec > >(tee -a /var/log/k3s-master-bootstrap.log) 2>&1

export DEBIAN_FRONTEND=noninteractive
echo 'DPkg::Lock::Timeout "600";' > /etc/apt/apt.conf.d/99agro-lock

echo "=== [1/6] Instalando K3s Control Plane (k8s-master) ==="
apt-get update -y && apt-get install -y curl python3 python3-pip netcat-openbsd jq
curl -sfL https://get.k3s.io | K3S_TOKEN="${K3S_TOKEN}" sh -s - server \
  --node-name k8s-master \
  --write-kubeconfig-mode 644 \
  --disable traefik

until kubectl get nodes >/dev/null 2>&1; do sleep 3; done
echo "[OK] K3s Control Plane activo."

echo "=== [2/6] Inicializando Amazon RDS SQL Server (${RDS_HOST}:1433) ==="
pip3 install --break-system-packages pymssql >/dev/null 2>&1 || pip3 install pymssql >/dev/null 2>&1
curl -fsSL "https://raw.githubusercontent.com/HugoFernandezDev/Evaluacion_Final-/main/bd-scripts-agropacayales/01_sqlserver_agropacayales_ssms.sql" -o /root/init_sqlserver.sql

cat > /root/run_rds_init.py <<'PYEOF'
import os, re, time, pymssql

host = os.environ["RDS_HOST"]
user = "agroadm"
pwd = os.environ.get("SQL_PASS", "AgroPacayales2026!")

for attempt in range(40):
    try:
        conn = pymssql.connect(server=host, port=1433, user=user, password=pwd, database="master", autocommit=True, login_timeout=10)
        break
    except Exception as e:
        print(f"Esperando RDS SQL Server ({attempt+1}/40): {e}")
        time.sleep(10)
else:
    raise SystemExit("No se pudo conectar a RDS SQL Server")

cur = conn.cursor()
cur.execute("SELECT name FROM sys.databases WHERE name = 'agropacayales_db'")
if cur.fetchone():
    print("[OK] Base agropacayales_db ya existe en RDS.")
    conn.close()
    raise SystemExit(0)

sql_text = open("/root/init_sqlserver.sql", encoding="utf-8-sig").read()
# En RDS recién creado evitamos DROP/SINGLE_USER y creamos limpio
cur.execute("CREATE DATABASE [agropacayales_db]")
conn.close()

conn = pymssql.connect(server=host, port=1433, user=user, password=pwd, database="agropacayales_db", autocommit=True, login_timeout=15)
cur = conn.cursor()
batches = re.split(r"(?im)^\s*GO\s*$", sql_text)
for idx, b in enumerate(batches):
    stmt = b.strip()
    if not stmt:
        continue
    upper = stmt.upper()
    if "USE MASTER" in upper or "DROP DATABASE" in upper or "CREATE DATABASE" in upper or "USE [AGROPACAYALES_DB]" in upper or "SET NOCOUNT ON" == upper:
        continue
    try:
        cur.execute(stmt)
    except Exception as e:
        print(f"[WARN] Batch {idx}: {e}")
cur.execute("SELECT COUNT(*) FROM dbo.cultivos")
print("[OK] RDS SQL Server inicializado! Cultivos:", cur.fetchone()[0])
conn.close()
PYEOF

RDS_HOST="${RDS_HOST}" python3 /root/run_rds_init.py

echo "=== [3/6] Esperando a los 4 Worker Nodes dedicados ==="
mkdir -p /home/ubuntu/k8s-manifests

cat > /home/ubuntu/k8s-manifests/01-config-secrets.yaml <<EOF
apiVersion: v1
kind: Namespace
metadata:
  name: agropacayales-namespace
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: agropacayales-config
  namespace: agropacayales-namespace
data:
  SPRING_PROFILES_ACTIVE: "cloud"
  SERVER_PORT: "8081"
  SQL_HOST: "${RDS_HOST}"
  SQL_SERVER: "${RDS_HOST}"
  SQL_PORT: "1433"
  SQL_DATABASE: "agropacayales_db"
  SQL_USERNAME: "agroadm"
  SQL_USER: "agroadm"
  R2DBC_URL: "r2dbc:sqlserver://${RDS_HOST}:1433/agropacayales_db?sendStringParametersAsUnicode=false"
  R2DBC_POOL_SIZE: "2"
  MONGO_DATABASE: "agropacayales_db"
  MONGO_DB_NAME: "agropacayales_db"
  ANALYTICS_URL: "http://kafka-event-bridge.agropacayales-namespace.svc.cluster.local:5050"
  ANALYTICS_EVENTS_ENABLED: "true"
  SECURITY_ENFORCE: "false"
  FLASK_PORT: "5000"
  FLASK_ENV: "production"
  FLASK_DEBUG: "False"
  KAFKA_BOOTSTRAP_SERVERS: "kafka.agropacayales-namespace.svc.cluster.local:9092"
  KAFKA_TOPIC: "agropacayales-business-events"
  BACKEND2_URL: "http://backend-analitico.agropacayales-namespace.svc.cluster.local:5000"
  BACKEND1_URL: "http://backend-transaccional.agropacayales-namespace.svc.cluster.local:8081"
  FRONTEND_URL: "http://frontend.agropacayales-namespace.svc.cluster.local:80"
---
apiVersion: v1
kind: Secret
metadata:
  name: agropacayales-secrets
  namespace: agropacayales-namespace
type: Opaque
stringData:
  SQL_PASSWORD: "AgroPacayales2026!"
  MONGO_URI: "mongodb://admin:Mongo12345@${MONGO_IP}:27017/agropacayales_db?authSource=admin"
  JWT_SECRET: "agropacayales-aws-final-2026-secret-key-prod"
EOF

cat > /home/ubuntu/k8s-manifests/02-workloads-nodos-1-2-3.yaml <<EOF
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
  namespace: agropacayales-namespace
  labels:
    app: frontend
    tier: web
spec:
  replicas: 1
  selector:
    matchLabels:
      app: frontend
  template:
    metadata:
      labels:
        app: frontend
        tier: web
    spec:
      nodeSelector:
        role: frontend
      tolerations:
        - key: "role"
          operator: "Equal"
          value: "frontend"
          effect: "NoSchedule"
      containers:
        - name: frontend
          image: ${DOCKER_USER}/agropacayales-frontend:${IMG_TAG}
          imagePullPolicy: Always
          ports:
            - containerPort: 80
          resources:
            requests:
              cpu: "100m"
              memory: "128Mi"
            limits:
              cpu: "500m"
              memory: "512Mi"
---
apiVersion: v1
kind: Service
metadata:
  name: frontend
  namespace: agropacayales-namespace
spec:
  type: NodePort
  selector:
    app: frontend
  ports:
    - name: http
      port: 80
      targetPort: 80
      nodePort: 30000
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend-transaccional
  namespace: agropacayales-namespace
  labels:
    app: backend-transaccional
    tier: api
spec:
  replicas: 1
  selector:
    matchLabels:
      app: backend-transaccional
  template:
    metadata:
      labels:
        app: backend-transaccional
        tier: api
    spec:
      nodeSelector:
        role: backend1
      tolerations:
        - key: "role"
          operator: "Equal"
          value: "backend1"
          effect: "NoSchedule"
      containers:
        - name: backend-transaccional
          image: ${DOCKER_USER}/agropacayales-backend1:${IMG_TAG}
          imagePullPolicy: Always
          ports:
            - containerPort: 8081
          env:
            - name: JAVA_TOOL_OPTIONS
              value: "-Xms256m -Xmx768m"
          envFrom:
            - configMapRef:
                name: agropacayales-config
            - secretRef:
                name: agropacayales-secrets
          readinessProbe:
            httpGet:
              path: /api-docs
              port: 8081
            initialDelaySeconds: 25
            periodSeconds: 10
          resources:
            requests:
              cpu: "250m"
              memory: "512Mi"
            limits:
              cpu: "1000m"
              memory: "1200Mi"
---
apiVersion: v1
kind: Service
metadata:
  name: backend-transaccional
  namespace: agropacayales-namespace
spec:
  type: NodePort
  selector:
    app: backend-transaccional
  ports:
    - name: http
      port: 8081
      targetPort: 8081
      nodePort: 30001
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: backend-analitico
  namespace: agropacayales-namespace
  labels:
    app: backend-analitico
    tier: analytics
spec:
  replicas: 1
  selector:
    matchLabels:
      app: backend-analitico
  template:
    metadata:
      labels:
        app: backend-analitico
        tier: analytics
    spec:
      nodeSelector:
        role: backend2
      tolerations:
        - key: "role"
          operator: "Equal"
          value: "backend2"
          effect: "NoSchedule"
      containers:
        - name: backend-analitico
          image: ${DOCKER_USER}/agropacayales-backend-analitico:${IMG_TAG}
          imagePullPolicy: Always
          ports:
            - containerPort: 5000
          envFrom:
            - configMapRef:
                name: agropacayales-config
            - secretRef:
                name: agropacayales-secrets
          readinessProbe:
            httpGet:
              path: /health
              port: 5000
            initialDelaySeconds: 15
            periodSeconds: 10
          resources:
            requests:
              cpu: "200m"
              memory: "384Mi"
            limits:
              cpu: "800m"
              memory: "1024Mi"
---
apiVersion: v1
kind: Service
metadata:
  name: backend-analitico
  namespace: agropacayales-namespace
spec:
  type: NodePort
  selector:
    app: backend-analitico
  ports:
    - name: http
      port: 5000
      targetPort: 5000
      nodePort: 30002
EOF

cat > /home/ubuntu/k8s-manifests/03-observability-node4.yaml <<'EOF'
apiVersion: v1
kind: ServiceAccount
metadata:
  name: prometheus
  namespace: agropacayales-namespace
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: prometheus-agropacayales
rules:
  - apiGroups: [""]
    resources: ["nodes", "nodes/proxy", "services", "endpoints", "pods"]
    verbs: ["get", "list", "watch"]
  - nonResourceURLs: ["/metrics"]
    verbs: ["get"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: prometheus-agropacayales
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: prometheus-agropacayales
subjects:
  - kind: ServiceAccount
    name: prometheus
    namespace: agropacayales-namespace
---
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: node-exporter
  namespace: agropacayales-namespace
  labels:
    app: node-exporter
spec:
  selector:
    matchLabels:
      app: node-exporter
  template:
    metadata:
      labels:
        app: node-exporter
    spec:
      hostNetwork: true
      hostPID: true
      tolerations:
        - operator: Exists
      containers:
        - name: node-exporter
          image: prom/node-exporter:v1.8.2
          args:
            - "--path.procfs=/host/proc"
            - "--path.sysfs=/host/sys"
            - "--path.rootfs=/host/root"
          ports:
            - containerPort: 9100
              hostPort: 9100
              name: metrics
          volumeMounts:
            - name: proc
              mountPath: /host/proc
              readOnly: true
            - name: sys
              mountPath: /host/sys
              readOnly: true
            - name: root
              mountPath: /host/root
              readOnly: true
      volumes:
        - name: proc
          hostPath:
            path: /proc
        - name: sys
          hostPath:
            path: /sys
        - name: root
          hostPath:
            path: /
---
apiVersion: v1
kind: Service
metadata:
  name: node-exporter
  namespace: agropacayales-namespace
spec:
  clusterIP: None
  selector:
    app: node-exporter
  ports:
    - name: metrics
      port: 9100
      targetPort: 9100
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: kafka
  namespace: agropacayales-namespace
  labels:
    app: kafka
    tier: streaming
spec:
  replicas: 1
  selector:
    matchLabels:
      app: kafka
  template:
    metadata:
      labels:
        app: kafka
        tier: streaming
    spec:
      nodeSelector:
        role: observability
      tolerations:
        - key: "role"
          operator: "Equal"
          value: "observability"
          effect: "NoSchedule"
      containers:
        - name: kafka
          image: apache/kafka:3.8.1
          ports:
            - containerPort: 9092
            - containerPort: 9093
          env:
            - name: KAFKA_NODE_ID
              value: "1"
            - name: KAFKA_PROCESS_ROLES
              value: "broker,controller"
            - name: KAFKA_LISTENERS
              value: "PLAINTEXT://0.0.0.0:9092,CONTROLLER://0.0.0.0:9093"
            - name: KAFKA_ADVERTISED_LISTENERS
              value: "PLAINTEXT://kafka.agropacayales-namespace.svc.cluster.local:9092"
            - name: KAFKA_CONTROLLER_LISTENER_NAMES
              value: "CONTROLLER"
            - name: KAFKA_LISTENER_SECURITY_PROTOCOL_MAP
              value: "CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT"
            - name: KAFKA_CONTROLLER_QUORUM_VOTERS
              value: "1@localhost:9093"
            - name: KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR
              value: "1"
            - name: KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR
              value: "1"
            - name: KAFKA_TRANSACTION_STATE_LOG_MIN_ISR
              value: "1"
            - name: KAFKA_AUTO_CREATE_TOPICS_ENABLE
              value: "true"
            - name: KAFKA_HEAP_OPTS
              value: "-Xmx768m -Xms384m"
          resources:
            requests:
              cpu: "250m"
              memory: "768Mi"
            limits:
              cpu: "1000m"
              memory: "1400Mi"
---
apiVersion: v1
kind: Service
metadata:
  name: kafka
  namespace: agropacayales-namespace
spec:
  selector:
    app: kafka
  ports:
    - name: kafka
      port: 9092
      targetPort: 9092
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: kafka-bridge-code
  namespace: agropacayales-namespace
data:
  bridge.py: |
    import json, os, threading, time
    from datetime import datetime, timezone
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
    import requests
    from kafka import KafkaProducer, KafkaConsumer
    from pymongo import MongoClient

    BOOTSTRAP = os.environ.get("KAFKA_BOOTSTRAP_SERVERS", "kafka:9092")
    TOPIC = os.environ.get("KAFKA_TOPIC", "agropacayales-business-events")
    BE1 = os.environ.get("BACKEND1_URL", "http://backend-transaccional:8081")
    BE2 = os.environ.get("BACKEND2_URL", "http://backend-analitico:5000")
    FE = os.environ.get("FRONTEND_URL", "http://frontend:80")
    MONGO_URI = os.environ.get("MONGO_URI", "")

    stats = {"published": 0, "consumed": 0, "forwarded": 0, "errors": 0}
    svc_up = {"frontend": 0, "backend1": 0, "backend2": 0, "kafka": 0}
    recent_events = []
    producer = None
    lock = threading.Lock()

    def get_producer():
        global producer
        if producer is None:
            producer = KafkaProducer(
                bootstrap_servers=[BOOTSTRAP],
                value_serializer=lambda v: json.dumps(v).encode("utf-8"),
                acks="all",
                retries=3,
            )
        return producer

    def consumer_loop():
        mongo_col = None
        if MONGO_URI:
            try:
                mongo_col = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)["agropacayales_db"]["business_events"]
            except Exception as e:
                print(f"[CONSUMER WARN] Mongo init: {e}", flush=True)
        while True:
            try:
                consumer = KafkaConsumer(
                    TOPIC,
                    bootstrap_servers=[BOOTSTRAP],
                    group_id="agropacayales-analytics-consumer",
                    auto_offset_reset="earliest",
                    value_deserializer=lambda m: json.loads(m.decode("utf-8")),
                )
                print(f"[KAFKA CONSUMER READY] Suscrito a {TOPIC} en {BOOTSTRAP}", flush=True)
                svc_up["kafka"] = 1
                for msg in consumer:
                    ev = msg.value
                    with lock:
                        stats["consumed"] += 1
                        recent_events.append({"offset": msg.offset, "ts": datetime.now(timezone.utc).isoformat(), "event": ev})
                        if len(recent_events) > 30:
                            recent_events.pop(0)
                    print(f"[KAFKA CONSUMED] topic={TOPIC} partition={msg.partition} offset={msg.offset} payload={json.dumps(ev, ensure_ascii=False)}", flush=True)
                    if mongo_col is not None:
                        try:
                            mongo_col.insert_one({
                                "_id": f"EVT-KAFKA-{msg.offset}-{int(time.time()*1000)}",
                                "tipo_evento": "KAFKA_SYNC",
                                "entidad": str(ev.get("entidad", ev.get("entity", "ACTIVIDAD"))).upper()[:20],
                                "entidad_id": str(ev.get("entidad_id", ev.get("entityId", "N/A"))),
                                "origen": "kafka-node4-consumer",
                                "usuario": str(ev.get("usuario", "sistema-kafka")),
                                "detalle": json.dumps(ev, ensure_ascii=False)[:400],
                                "fecha_evento": datetime.now(timezone.utc),
                            })
                        except Exception:
                            pass
            except Exception as e:
                svc_up["kafka"] = 0
                print(f"[KAFKA CONSUMER RETRY] {e}", flush=True)
                time.sleep(5)

    def probe_loop():
        while True:
            for name, url in [("frontend", f"{FE}/"), ("backend1", f"{BE1}/api-docs"), ("backend2", f"{BE2}/health")]:
                try:
                    r = requests.get(url, timeout=4)
                    svc_up[name] = 1 if r.status_code < 500 else 0
                except Exception:
                    svc_up[name] = 0
            time.sleep(10)

    def publish_event(payload):
        p = get_producer()
        fut = p.send(TOPIC, payload)
        rec = fut.get(timeout=8)
        with lock:
            stats["published"] += 1
        print(f"[KAFKA PUBLISHED] topic={TOPIC} partition={rec.partition} offset={rec.offset} payload={json.dumps(payload, ensure_ascii=False)}", flush=True)
        try:
            requests.post(f"{BE2}/api/v1/analytics/eventos", json=payload, timeout=3)
            with lock:
                stats["forwarded"] += 1
        except Exception as e:
            print(f"[FORWARD WARN] {e}", flush=True)
        return {"status": "published", "topic": TOPIC, "offset": rec.offset}

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            pass

        def _send(self, code, body, ctype="application/json"):
            data = body.encode("utf-8") if isinstance(body, str) else json.dumps(body).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            if self.path == "/metrics":
                lines = [
                    "# HELP agropacayales_kafka_events_published_total Total business events published to Kafka",
                    "# TYPE agropacayales_kafka_events_published_total counter",
                    f"agropacayales_kafka_events_published_total {stats['published']}",
                    "# HELP agropacayales_kafka_events_consumed_total Total business events consumed from Kafka",
                    "# TYPE agropacayales_kafka_events_consumed_total counter",
                    f"agropacayales_kafka_events_consumed_total {stats['consumed']}",
                    "# HELP agropacayales_kafka_events_forwarded_total Total events forwarded to Flask Analytics",
                    "# TYPE agropacayales_kafka_events_forwarded_total counter",
                    f"agropacayales_kafka_events_forwarded_total {stats['forwarded']}",
                    "# HELP agropacayales_service_up Health status of AgroPacayales microservices (1=UP)",
                    "# TYPE agropacayales_service_up gauge",
                ]
                for s, v in svc_up.items():
                    lines.append(f'agropacayales_service_up{{service="{s}"}} {v}')
                self._send(200, "\n".join(lines) + "\n", "text/plain; version=0.0.4")
            elif self.path == "/health":
                self._send(200, {"status": "UP", "stats": stats, "services": svc_up})
            elif self.path == "/events":
                self._send(200, {"stats": stats, "recent": recent_events})
            else:
                self._send(404, {"error": "not found"})

        def do_POST(self):
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
            try:
                payload = json.loads(raw)
                res = publish_event(payload)
                self._send(202, res)
            except Exception as e:
                with lock:
                    stats["errors"] += 1
                self._send(500, {"error": str(e)})

    threading.Thread(target=consumer_loop, daemon=True).start()
    threading.Thread(target=probe_loop, daemon=True).start()
    print("[KAFKA BRIDGE] Escuchando en :5050 (/api/v1/analytics/eventos, /metrics, /events)", flush=True)
    ThreadingHTTPServer(("0.0.0.0", 5050), Handler).serve_forever()
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: kafka-event-bridge
  namespace: agropacayales-namespace
  labels:
    app: kafka-event-bridge
    tier: streaming
spec:
  replicas: 1
  selector:
    matchLabels:
      app: kafka-event-bridge
  template:
    metadata:
      labels:
        app: kafka-event-bridge
        tier: streaming
    spec:
      nodeSelector:
        role: observability
      tolerations:
        - key: "role"
          operator: "Equal"
          value: "observability"
          effect: "NoSchedule"
      containers:
        - name: bridge
          image: python:3.12-slim
          command:
            - /bin/sh
            - -c
            - "pip install --no-cache-dir kafka-python-ng requests pymongo && python3 /app/bridge.py"
          ports:
            - containerPort: 5050
          envFrom:
            - configMapRef:
                name: agropacayales-config
            - secretRef:
                name: agropacayales-secrets
          volumeMounts:
            - name: code
              mountPath: /app
      volumes:
        - name: code
          configMap:
            name: kafka-bridge-code
---
apiVersion: v1
kind: Service
metadata:
  name: kafka-event-bridge
  namespace: agropacayales-namespace
spec:
  selector:
    app: kafka-event-bridge
  ports:
    - name: http
      port: 5050
      targetPort: 5050
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: prometheus-config
  namespace: agropacayales-namespace
data:
  prometheus.yml: |
    global:
      scrape_interval: 10s
      evaluation_interval: 10s
    scrape_configs:
      - job_name: 'prometheus'
        static_configs:
          - targets: ['localhost:9090']
      - job_name: 'kafka-event-bridge'
        static_configs:
          - targets: ['kafka-event-bridge.agropacayales-namespace.svc.cluster.local:5050']
      - job_name: 'k8s-nodes-exporter'
        kubernetes_sd_configs:
          - role: endpoints
            namespaces:
              names: ['agropacayales-namespace']
        relabel_configs:
          - source_labels: [__meta_kubernetes_service_name]
            action: keep
            regex: node-exporter
          - source_labels: [__meta_kubernetes_endpoint_node_name]
            target_label: node
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: prometheus
  namespace: agropacayales-namespace
  labels:
    app: prometheus
    tier: observability
spec:
  replicas: 1
  selector:
    matchLabels:
      app: prometheus
  template:
    metadata:
      labels:
        app: prometheus
        tier: observability
    spec:
      serviceAccountName: prometheus
      nodeSelector:
        role: observability
      tolerations:
        - key: "role"
          operator: "Equal"
          value: "observability"
          effect: "NoSchedule"
      containers:
        - name: prometheus
          image: prom/prometheus:v2.55.1
          args:
            - "--config.file=/etc/prometheus/prometheus.yml"
            - "--storage.tsdb.retention.time=2d"
          ports:
            - containerPort: 9090
          volumeMounts:
            - name: config
              mountPath: /etc/prometheus
      volumes:
        - name: config
          configMap:
            name: prometheus-config
---
apiVersion: v1
kind: Service
metadata:
  name: prometheus
  namespace: agropacayales-namespace
spec:
  type: NodePort
  selector:
    app: prometheus
  ports:
    - name: http
      port: 9090
      targetPort: 9090
      nodePort: 30090
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: grafana-provisioning
  namespace: agropacayales-namespace
data:
  datasource.yaml: |
    apiVersion: 1
    datasources:
      - name: Prometheus
        type: prometheus
        uid: prometheus-uid
        access: proxy
        url: http://prometheus.agropacayales-namespace.svc.cluster.local:9090
        isDefault: true
  dashboards.yaml: |
    apiVersion: 1
    providers:
      - name: 'agropacayales'
        orgId: 1
        folder: 'AgroPacayales'
        type: file
        disableDeletion: false
        editable: true
        options:
          path: /var/lib/grafana/dashboards
  agropacayales-multinode.json: |
    {
      "uid": "agropacayales-k8s-aws",
      "title": "AgroPacayales AWS - Cluster Multi-Nodo & Streaming Kafka",
      "timezone": "browser",
      "schemaVersion": 39,
      "version": 1,
      "refresh": "10s",
      "panels": [
        {
          "id": 1,
          "type": "stat",
          "title": "Estado Microservicios & Kafka (1=UP)",
          "gridPos": {"h": 6, "w": 12, "x": 0, "y": 0},
          "datasource": {"type": "prometheus", "uid": "prometheus-uid"},
          "targets": [{"expr": "agropacayales_service_up", "legendFormat": "{{service}}"}],
          "fieldConfig": {"defaults": {"mappings": [{"type": "value", "options": {"1": {"text": "UP", "color": "green"}, "0": {"text": "DOWN", "color": "red"}}}]}}
        },
        {
          "id": 2,
          "type": "stat",
          "title": "Eventos Kafka Publicados vs Consumidos",
          "gridPos": {"h": 6, "w": 12, "x": 12, "y": 0},
          "datasource": {"type": "prometheus", "uid": "prometheus-uid"},
          "targets": [
            {"expr": "agropacayales_kafka_events_published_total", "legendFormat": "Publicados"},
            {"expr": "agropacayales_kafka_events_consumed_total", "legendFormat": "Consumidos"},
            {"expr": "agropacayales_kafka_events_forwarded_total", "legendFormat": "Enviados a Flask"}
          ]
        },
        {
          "id": 3,
          "type": "timeseries",
          "title": "Uso de CPU por Nodo EC2 (%)",
          "gridPos": {"h": 8, "w": 12, "x": 0, "y": 6},
          "datasource": {"type": "prometheus", "uid": "prometheus-uid"},
          "targets": [{"expr": "100 - (avg by (node) (rate(node_cpu_seconds_total{mode=\"idle\"}[1m])) * 100)", "legendFormat": "{{node}}"}],
          "fieldConfig": {"defaults": {"unit": "percent", "min": 0, "max": 100}}
        },
        {
          "id": 4,
          "type": "timeseries",
          "title": "Uso de Memoria RAM por Nodo EC2 (%)",
          "gridPos": {"h": 8, "w": 12, "x": 12, "y": 6},
          "datasource": {"type": "prometheus", "uid": "prometheus-uid"},
          "targets": [{"expr": "(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100", "legendFormat": "{{node}}"}],
          "fieldConfig": {"defaults": {"unit": "percent", "min": 0, "max": 100}}
        },
        {
          "id": 5,
          "type": "timeseries",
          "title": "Trafico de Red Recibido por Nodo (Bytes/s)",
          "gridPos": {"h": 8, "w": 12, "x": 0, "y": 14},
          "datasource": {"type": "prometheus", "uid": "prometheus-uid"},
          "targets": [{"expr": "sum by (node) (rate(node_network_receive_bytes_total{device!~\"lo|veth.*\"}[1m]))", "legendFormat": "{{node}}"}],
          "fieldConfig": {"defaults": {"unit": "Bps"}}
        },
        {
          "id": 6,
          "type": "bargauge",
          "title": "Uso de Disco EBS por Nodo (%)",
          "gridPos": {"h": 8, "w": 12, "x": 12, "y": 14},
          "datasource": {"type": "prometheus", "uid": "prometheus-uid"},
          "targets": [{"expr": "(1 - (node_filesystem_avail_bytes{mountpoint=\"/\"} / node_filesystem_size_bytes{mountpoint=\"/\"})) * 100", "legendFormat": "{{node}}"}],
          "fieldConfig": {"defaults": {"unit": "percent", "min": 0, "max": 100}}
        }
      ]
    }
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: grafana
  namespace: agropacayales-namespace
  labels:
    app: grafana
    tier: observability
spec:
  replicas: 1
  selector:
    matchLabels:
      app: grafana
  template:
    metadata:
      labels:
        app: grafana
        tier: observability
    spec:
      nodeSelector:
        role: observability
      tolerations:
        - key: "role"
          operator: "Equal"
          value: "observability"
          effect: "NoSchedule"
      containers:
        - name: grafana
          image: grafana/grafana:11.3.0
          ports:
            - containerPort: 3000
          env:
            - name: GF_SECURITY_ADMIN_USER
              value: "admin"
            - name: GF_SECURITY_ADMIN_PASSWORD
              value: "AgroPacayales2026!"
            - name: GF_AUTH_ANONYMOUS_ENABLED
              value: "true"
            - name: GF_AUTH_ANONYMOUS_ORG_ROLE
              value: "Viewer"
          volumeMounts:
            - name: ds
              mountPath: /etc/grafana/provisioning/datasources/datasource.yaml
              subPath: datasource.yaml
            - name: ds
              mountPath: /etc/grafana/provisioning/dashboards/dashboards.yaml
              subPath: dashboards.yaml
            - name: ds
              mountPath: /var/lib/grafana/dashboards/agropacayales-multinode.json
              subPath: agropacayales-multinode.json
      volumes:
        - name: ds
          configMap:
            name: grafana-provisioning
---
apiVersion: v1
kind: Service
metadata:
  name: grafana
  namespace: agropacayales-namespace
spec:
  type: NodePort
  selector:
    app: grafana
  ports:
    - name: http
      port: 3000
      targetPort: 3000
      nodePort: 30300
EOF

echo "=== [4/6] Aplicando Manifiestos Kubernetes ==="
kubectl apply -f /home/ubuntu/k8s-manifests/01-config-secrets.yaml
kubectl apply -f /home/ubuntu/k8s-manifests/02-workloads-nodos-1-2-3.yaml
kubectl apply -f /home/ubuntu/k8s-manifests/03-observability-node4.yaml

echo "=== [5/6] Creando script de verificacion en vivo para sustentacion ==="
cat > /home/ubuntu/verificar-sustentacion.sh <<'VEOF'
#!/bin/bash
echo "==================================================================="
echo " 1. NODOS CON LABELS Y TAINTS (AISLAMIENTO MULTI-NODO)"
echo "==================================================================="
kubectl get nodes --show-labels
echo ""
kubectl get nodes -o custom-columns=NAME:.metadata.name,TAINTS:.spec.taints

echo ""
echo "==================================================================="
echo " 2. PODS DISTRIBUIDOS POR NODO DEDICADO (fe | be1 | be2 | obs)"
echo "==================================================================="
kubectl get pods -n agropacayales-namespace -o wide

echo ""
echo "==================================================================="
echo " 3. DEMO EN VIVO: EVENTO EN BACKEND 1 -> KAFKA -> CONSUMER (NODO 4)"
echo "==================================================================="
kubectl run demo-event-curl --rm -i --restart=Never --image=curlimages/curl:8.10.1 -n agropacayales-namespace -- \
  curl -s -X POST http://kafka-event-bridge:5050/api/v1/analytics/eventos \
  -H "Content-Type: application/json" \
  -d '{"tipo_evento":"CREACION","entidad":"COSECHA","entidad_id":"DEMO-LIVE-01","origen":"backend1-spring","usuario":"hugo@agro.com","detalle":"Prueba en vivo de streaming Kafka AgroPacayales"}'
echo ""
sleep 2
echo "--- Ultimos logs del Kafka Event Bridge / Consumer (Nodo 4) ---"
kubectl logs -l app=kafka-event-bridge -n agropacayales-namespace --tail=15
VEOF
chmod +x /home/ubuntu/verificar-sustentacion.sh
chown -R ubuntu:ubuntu /home/ubuntu/k8s-manifests /home/ubuntu/verificar-sustentacion.sh

echo "=== [6/6] BOOTSTRAP COMPLETADO CON EXITO ==="
