# AgroPacayales Backend - Guía de Referencia y Ayuda (Spring WebFlux)

Este proyecto es el backend reactivo del sistema agrícola **AgroPacayales S.A.C.** desarrollado con **Spring Boot 3 (WebFlux)**, persistencia políglota (**MongoDB Reactive + SQL Server R2DBC**) y arquitectura en capas.

## Referencia de Documentación
* [Official Apache Maven documentation](https://maven.apache.org/guides/index.html)
* [Spring Boot Maven Plugin Reference Guide](https://docs.spring.io/spring-boot/docs/current/maven-plugin/reference/html/)
* [Spring Reactive Web](https://docs.spring.io/spring-boot/docs/current/reference/htmlsingle/#web.reactive)
* [Spring Data Reactive MongoDB](https://docs.spring.io/spring-boot/docs/current/reference/htmlsingle/#data.nosql.mongodb)
* [Spring Data R2DBC](https://docs.spring.io/spring-boot/docs/current/reference/htmlsingle/#data.sql.r2dbc)

## Guías Rápidas
* [Building a Reactive RESTful Web Service](https://spring.io/guides/gs/reactive-rest-service/)
* [Accessing Data Reactively with MongoDB](https://spring.io/guides/gs/accessing-data-mongodb-reactive/)

## Ejecución del Proyecto
```bash
# Ejecutar localmente con perfil dev
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Compilar y empaquetar
./mvnw clean package -DskipTests
```
