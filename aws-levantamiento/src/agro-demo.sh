#!/bin/bash
# Demo en vivo: POST real a Spring -> Kafka -> Flask/Pandas -> MongoDB
export KUBECONFIG=/etc/rancher/k3s/k3s.yaml
N=agropacayales-namespace
echo ">>> 1. Login y registro de una parcela en Spring Boot"
curl -s -X POST localhost:30001/api/auth/login -H 'Content-Type: application/json' -d '{"correo":"ana@agro.com","password":"Password123!"}' | cut -c1-160; echo
curl -s -X POST localhost:30001/api/parcelas -H 'Content-Type: application/json' -d "{\"nombre\":\"Parcela demo $(date +%d-%H%M%S)\",\"areaHectareas\":5.5,\"hectareas\":5.5,\"tipoSuelo\":\"Franco\",\"estadoRiego\":\"Pendiente\",\"responsable\":\"Ana Felix\",\"ubicacion\":\"Canete\"}" | cut -c1-300; echo
sleep 6
echo; echo ">>> 2. PRODUCTOR (log de Spring, nodo k8s-node-backend1)"
kubectl -n $N logs deploy/backend-transaccional --tail=200 | grep 'KAFKA PUBLICADO' | tail -3
echo; echo ">>> 3. CONSUMIDOR (log de Flask/Pandas, nodo k8s-node-backend2)"
kubectl -n $N logs deploy/backend-analitico -c kafka-consumer --tail=50 | grep 'KAFKA CONSUMIDO' | tail -3
echo; echo ">>> 4. TOPICO DE RESULTADOS PANDAS (nodo k8s-node-observability)"
kubectl -n $N exec deploy/kafka -c kafka -- /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server kafka:9092 --topic agropacayales-analytics-results --from-beginning --timeout-ms 8000 2>/dev/null | tail -2
echo; echo ">>> 5. GRUPO CONSUMIDOR (LAG 0 = todo procesado)"
kubectl -n $N exec deploy/kafka -c kafka -- /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server kafka:9092 --describe --group agropacayales-analytics-consumer 2>/dev/null
echo; echo ">>> 6. EVENTOS EN MONGODB, leidos por la API Flask"
curl -s 'localhost:30002/api/v1/analytics/eventos/ultimos?top=3'; echo
