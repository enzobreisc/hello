#!/bin/sh
# Sobe o hello.* no Render. Ordem: nginx na porta que o Render pede, config:cache com o ambiente real,
# migrações, PHP-FPM em segundo plano e nginx em primeiro plano (é ele que segura o contêiner vivo).
set -eu
cd /app

PORTA="${PORT:-10000}"
sed "s/__PORTA__/${PORTA}/g" /app/docker/nginx.conf > /etc/nginx/conf.d/hello.conf

# Roda como www-data para os arquivos de storage e de bootstrap/cache continuarem do usuário do PHP-FPM.
runuser -u www-data -- php artisan config:cache
runuser -u www-data -- php artisan migrate --force

php-fpm -D
exec nginx -g 'daemon off;'
