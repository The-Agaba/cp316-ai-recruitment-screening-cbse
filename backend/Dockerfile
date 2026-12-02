# Multi-stage Dockerfile for TalentScreen Spring Boot Backend
# Stage 1: Compile and package fat JAR with Maven + Java 21
FROM maven:3.9.9-eclipse-temurin-21 AS builder
WORKDIR /build

COPY pom.xml .
RUN mvn -B dependency:go-offline

COPY src ./src
RUN mvn -B package -DskipTests

# Stage 2: Slim JRE 21 runtime with native Tesseract OCR (for Tess4J)
FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
        tesseract-ocr \
        tesseract-ocr-eng \
        curl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /build/target/*.jar /app/app.jar
COPY tessdata /app/tessdata
COPY docker-entrypoint.sh /app/docker-entrypoint.sh

RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

ENV PORT=8080
ENV OCR_TESSDATA_PATH=/app/tessdata
ENV OCR_LANGUAGE=eng

EXPOSE 8080

ENTRYPOINT ["/app/docker-entrypoint.sh"]
