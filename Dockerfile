FROM php:8.2-apache

# Install PDO MySQL extension and enable Apache mod_rewrite
RUN docker-php-ext-install pdo pdo_mysql mysqli \
    && a2enmod rewrite

# Allow .htaccess overrides
RUN sed -i '/<Directory \/var\/www\/>/,/<\/Directory>/ s/AllowOverride None/AllowOverride All/' /etc/apache2/apache2.conf

# Copy project files
COPY . /var/www/html/

# Copy example config if config.php is not present
RUN if [ ! -f /var/www/html/backend/config/config.php ] && [ -f /var/www/html/backend/config/config.example.php ]; then \
        cp /var/www/html/backend/config/config.example.php /var/www/html/backend/config/config.php; \
    fi

# Set permissions for uploads/logs and product images
RUN mkdir -p /var/www/html/backend/logs /var/www/html/backend/uploads/suggestions /var/www/html/backend/uploads/products /var/www/html/frontend/assets/images/products \
    && chown -R www-data:www-data /var/www/html/backend/logs /var/www/html/backend/uploads /var/www/html/frontend/assets/images/products

# Use Render's PORT environment variable
CMD ["sh", "-c", "sed -i \"s/Listen 80/Listen ${PORT:-80}/g\" /etc/apache2/ports.conf && sed -i \"s/:80/:${PORT:-80}/g\" /etc/apache2/sites-available/000-default.conf && apache2-foreground"]
