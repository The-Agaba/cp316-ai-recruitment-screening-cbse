#!/bin/sh
set -e

# Parse Render/Railway/Heroku DATABASE_URL (postgres:// or postgresql://) into Spring Boot JDBC properties
# when SPRING_DATASOURCE_URL is not already explicitly provided.
if [ -z "${SPRING_DATASOURCE_URL:-}" ] && [ -n "${DATABASE_URL:-}" ]; then
  raw="${DATABASE_URL#postgres://}"
  raw="${raw#postgresql://}"

  creds="${raw%%@*}"
  rest="${raw#*@}"

  if [ "$creds" != "$raw" ]; then
    db_user="${creds%%:*}"
    db_pass="${creds#*:}"
    if [ "$db_pass" = "$creds" ]; then
      db_pass=""
    fi
  else
    rest="$raw"
    db_user=""
    db_pass=""
  fi

  hostport="${rest%%/*}"
  path_and_query="${rest#*/}"
  db_name="${path_and_query%%\?*}"
  query=""
  case "$path_and_query" in
    *\?*) query="${path_and_query#*\?}" ;;
  esac

  case "$hostport" in
    *:*)
      db_host="${hostport%%:*}"
      db_port="${hostport##*:}"
      ;;
    *)
      db_host="$hostport"
      db_port="5432"
      ;;
  esac

  jdbc_url="jdbc:postgresql://${db_host}:${db_port}/${db_name}"
  if [ -n "$query" ]; then
    jdbc_url="${jdbc_url}?${query}"
  elif echo "$db_host" | grep -q "\.render\.com"; then
    jdbc_url="${jdbc_url}?sslmode=require"
  fi

  export SPRING_DATASOURCE_URL="$jdbc_url"
  if [ -z "${SPRING_DATASOURCE_USERNAME:-}" ] && [ -n "$db_user" ]; then
    export SPRING_DATASOURCE_USERNAME="$db_user"
  fi
  if [ -z "${SPRING_DATASOURCE_PASSWORD:-}" ] && [ -n "$db_pass" ]; then
    export SPRING_DATASOURCE_PASSWORD="$db_pass"
  fi
fi

exec java -XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom -jar /app/app.jar
