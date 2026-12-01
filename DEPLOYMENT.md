# VPS: Все в дом

Развёрнуто 01.12.2026 на `91.199.160.72`, Ubuntu 26.04.

- Проект: `/home/user/vse_v_dom_web`.
- Сайт: https://91.199.160.72/ — Nginx отдаёт папку `site/` на порту 443.
- CMS: https://91.199.160.72/admin. HTTP перенаправляется на HTTPS.
- CMS: production-сборка Next.js, `127.0.0.1:4196`, сервис `vsevdom-cms`.
- Пользователь процесса: `vsevdom`. Node.js 24.23.0: `/opt/vsevdom-node/bin/node`.
- Автозапуск Nginx и CMS включён. Сохранены запреты индексации.

## HTTPS для IP

Сертификат Let's Encrypt выпущен для IP `91.199.160.72`, профиль `shortlived`.
Certbot установлен отдельно в `/opt/vsevdom-certbot`; системный Certbot 4
не используется для продления IP-сертификата.

- Сертификат: `/etc/letsencrypt/live/91.199.160.72/fullchain.pem`.
- Закрытый ключ: `/etc/letsencrypt/live/91.199.160.72/privkey.pem` (только на VPS).
- HTTP-01 webroot: `/var/lib/vsevdom-acme`.
- Проверка продления: `vsevdom-certbot-renew.timer`, каждые шесть часов.
- После обновления сертификата deploy-hook проверяет и перезагружает Nginx.
- Прежний системный `certbot.timer` отключён, чтобы старая версия не обрабатывала IP.
- `CMS_PUBLIC_URL=https://91.199.160.72`, `SITE_PUBLIC_URL=https://91.199.160.72/`.
- Cookie CMS получает атрибут Secure при использовании HTTPS.

Проверить продление вручную:

```bash
/opt/vsevdom-certbot/bin/certbot renew --dry-run --run-deploy-hooks --no-random-sleep-on-renew
systemctl list-timers vsevdom-certbot-renew.timer
journalctl -u vsevdom-certbot-renew.service -n 30 --no-pager
```

Сертификат действует около шести дней. Продление выполняется автоматически;
порт 80 остаётся открытым для HTTP-01, кроме challenge все запросы перенаправляются
на HTTPS. Порт 4196 остаётся доступен только на loopback.

Домен `egor-koshkin-dev.online` пока не подключён к публичному DNS. Для него
потребуются DNS-запись A на IP VPS, отдельный сертификат для имени, настройка
виртуального сервера Nginx и смена публичных URL CMS.

## Управление

```bash
systemctl status vsevdom-cms nginx
systemctl restart vsevdom-cms
journalctl -u vsevdom-cms -n 50 --no-pager
```

После изменения кода CMS:

```bash
cd /home/user/vse_v_dom_web
runuser -u vsevdom -- env PATH=/opt/vsevdom-node/bin:/usr/bin:/bin NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=1152 npm run cms:build
systemctl restart vsevdom-cms
```

Рабочие конфиги: `/etc/nginx/sites-available/vsevdom` и
`/etc/systemd/system/vsevdom-cms.service`. Исходные копии — в `deploy/`.
IP-сертификат выпускается через webroot; Nginx настраивается файлом из `deploy/`.
При переносе на новый VPS сначала выпустить сертификат через HTTP-01, затем
подключить HTTPS-конфигурацию, которая ссылается на существующие файлы сертификата.

Учётные данные администратора остались серверными, файл `cms/local-state.json`;
секреты не включены в документацию. Пароль SSH не сохранялся в проект.

Перед запуском создана резервная копия данных, конфигурации и изображений:
`/root/vsevdom-backups/pre-production-20261201-161509.tar.gz`.
Перед следующей резервной копией остановить CMS и сохранить `cms/data/`,
`cms/.env`, `cms/local-state.json`, `site/uploads/` и статические экспорты.

## Проверка

Production build и TypeScript завершились успешно. Nginx и CMS активны.
Публичный IP возвращает HTTP 200. На VPS проверены 52 страницы и 76 ресурсов
без ошибок, авторизация CMS, чтение главной, 50 товаров и 5 категорий.
Вход и сессия через публичный HTTPS проверены, HTTP перенаправляется на HTTPS.
Домен ожидает настройки DNS. Сертификат и ключ не включаются в Git.

## Совместимость cookie и проверки входа

Payload 3.94.2 отклоняет cookie, если запрос не содержит ни `Origin`, ни
`Sec-Fetch-Site`. Браузеры не отправляют Fetch Metadata для публичного HTTP,
а навигация GET обычно не содержит Origin. Поэтому API входа возвращал 200,
но открытие `/admin` снова показывало форму входа.

Nginx дополняет Origin текущим адресом только для GET/HEAD, когда исходные
Origin и Sec-Fetch-Site отсутствуют. Исходные заголовки сохраняются;
для POST и других изменяющих запросов Origin не подставляется.
Список CSRF-доверенных адресов Payload остаётся включённым.

Регрессионная проверка на VPS:

```bash
cd /home/user/vse_v_dom_web
python3 scripts/check-public-cms.py
```

Проверка воспроизвела сбой до изменения Nginx и прошла после него:
cookie открывает панель при прямой навигации и переходе со страницы входа;
запросы без авторизации, с посторонним Origin, cross-site fetch и POST
без Origin не получают авторизацию. Значения паролей и токенов не выводятся.
