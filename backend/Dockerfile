# Usando a versão CLI mais leve do PHP 8.4
FROM php:8.4-cli

# Instalando dependências do sistema e a extensão do PostgreSQL
RUN apt-get update && apt-get install -y libpq-dev unzip zip git libssl-dev \
    && docker-php-ext-install pdo pdo_pgsql pcntl

# Instalando a extensão do Redis via PECL
RUN pecl install redis \
    && docker-php-ext-enable redis

# Instalando a extensão do MongoDB via PECL
RUN pecl install mongodb \
    && docker-php-ext-enable mongodb

# Instala e ativa o driver de cobertura PCOV
RUN pecl install pcov && docker-php-ext-enable pcov

# Copiando o Composer da imagem oficial para o nosso container
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Definindo o diretório de trabalho padrão
WORKDIR /app