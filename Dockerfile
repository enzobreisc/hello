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
COPY design ./design
COPY docs ./docs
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

# Números da folha /spec (spec:numeros): conta os testes e roda tsc, Pint e Larastan. Precisa das ferramentas de
# desenvolvimento, então esta etapa tem PHP com as dependências de dev e o Node copiado da etapa do front.
# Não derruba o deploy: se algo falhar, a folha sai sem o rodapé (NumerosDoSpec devolve null sem o arquivo).
FROM php:8.4-cli-bookworm AS numeros
RUN apt-get update \
 && apt-get install -y --no-install-recommends git unzip libstdc++6 \
 && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
COPY --from=front /usr/local/bin/node /usr/local/bin/node
COPY --from=front /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
WORKDIR /app
COPY . .
COPY --from=front /app/node_modules ./node_modules
RUN (composer install --no-interaction --no-progress --prefer-dist --no-scripts --ignore-platform-req=ext-* \
    && php artisan spec:numeros) \
    || echo "spec:numeros não rodou: a folha /spec sai sem o rodapé" >&2; \
    [ -f public/spec-numeros.json ] || echo '{}' > public/spec-numeros.json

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
# Os números da folha /spec, gerados pela etapa numeros (o arquivo é ignorado pelo git).
COPY --from=numeros /app/public/spec-numeros.json ./public/spec-numeros.json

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
