# Yojna - IQI

A modernized Spring Boot 4 web application supporting IQI operations.

## Creator
Sunil Vishwakarma

## Tech Stack
- **Java:** 21
- **Framework:** Spring Boot 4.2.1 (Spring Framework 7, Hibernate 7, Jakarta EE 11)
- **Database:** Embedded H2 for local development (`dev` profile); Oracle Database (`ojdbc11`) for `uat` / `prod`
- **Frontend:** Bootstrap 5.3.8, Font Awesome 7.3.0 (via WebJars), modern ES6 JavaScript

## Running Locally
The default `dev` profile uses an in-memory H2 database seeded with sample products, so no external database is required.

```bash
mvn spring-boot:run
```
(Or with the included Maven wrapper if present: `./mvnw spring-boot:run`.)

Once started, open:
- App UI: http://localhost:12345
- Products API: http://localhost:12345/products
- Orders API: http://localhost:12345/orders
- H2 Console (`dev`): http://localhost:12345/h2-console (JDBC URL: `jdbc:h2:mem:yojnadb`, user: `sa`, empty password)

## Running with Oracle (`uat` / `prod`)
Supply database credentials via environment variables:

```bash
export YOJNA_DB_URL=jdbc:oracle:thin:@//localhost:1521/XEPDB1
export YOJNA_DB_USERNAME=hr
export YOJNA_DB_PASSWORD=your_password
mvn spring-boot:run -Dspring-boot.run.profiles=uat
```

## Running Tests
```bash
mvn test
```

## Application Startup
```java
@SpringBootApplication
public class Application {

    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}
```
