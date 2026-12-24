# syntax=docker/dockerfile:1
# Imagem de produção do hello.* (Render, plano grátis, sem worker).
# Etapas: o front (Vite e o PHP em WebAssembly), as dependências do PHP sem as de desenvolvimento e a imagem
# final com PHP-FPM e nginx. As migrações e o cache de configuração rodam no start (docker/entrypoint.sh),
# porque dependem do ambiente real e do banco.

FROM node:22-bookworm-slim AS front
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY vite.config.ts tsconfig.json ./
COPY resources ./resources
COPY public ./public
# build:producao confere o sha256 do PHP em WebAssembly contra public/wasm/php/MANIFESTO.json e depois roda o Vite.
RUN npm run build:producao

FROM php:8.4-cli-bookworm AS vendor
RUN apt-get update \
 && apt-get install -y --no-install-recommends git unzip \
 && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --no-progress --prefer-dist --no-scripts --optimize-autoloader

FROM php:8.4-fpm-bookworm AS final
RUN apt-get update \
 && apt-get install -y --no-install-recommends nginx ca-certificates libpq5 libpq-dev \
 && docker-php-ext-install -j"$(nproc)" pdo_pgsql opcache \
 && apt-get purge -y --auto-remove libpq-dev \
 && rm -rf /var/lib/apt/lists/* /etc/nginx/sites-enabled/default

COPY docker/php.ini /usr/local/etc/php/conf.d/hello.ini
COPY docker/fpm-pool.conf /usr/local/etc/php-fpm.d/www.conf

WORKDIR /app
COPY . .
COPY --from=vendor /app/vendor ./vendor
COPY --from=front /app/public/build ./public/build
COPY --from=front /app/public/wasm/php ./public/wasm/php

# Só o que roda sem ambiente: o descobrimento de pacotes e as views compiladas. O config:cache fica no start.
RUN chmod +x /app/docker/entrypoint.sh \
 && mkdir -p storage/framework/cache/data storage/framework/cache/locks storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
 && php artisan package:discover --ansi \
 && php artisan view:cache \
 && chown -R www-data:www-data storage bootstrap/cache

ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    PORT=10000
EXPOSE 10000
ENTRYPOINT ["/app/docker/entrypoint.sh"]
