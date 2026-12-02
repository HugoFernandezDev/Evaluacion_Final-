#!/bin/bash
# Respaldo: entrega el endpoint de RDS a mano si el rol IAM no puede consultarlo.
[ -n "${1:-}" ] || { echo "Uso: sudo agro-rds ENDPOINT_RDS"; exit 1; }
echo "${1%%:*}" > /opt/agro/sql_host && echo "Endpoint guardado; el levantamiento continua solo."
