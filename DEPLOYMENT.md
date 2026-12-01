# VPS: Все в дом

Развёрнуто 01.12.2026 на `91.199.160.72`, Ubuntu 26.04.

- Проект: `/home/user/vse_v_dom_web`.
- Сайт: http://91.199.160.72/ — Nginx отдаёт папку `site/` на порту 80.
- CMS: production-сборка Next.js, `127.0.0.1:4196`, сервис `vsevdom-cms`.
- Пользователь процесса: `vsevdom`. Node.js 24.23.0: `/opt/vsevdom-node/bin/node`.
- Автозапуск Nginx и CMS включён. Сохранены запреты индексации.

## Домен и HTTPS: ожидается DNS

Публичные A, AAAA и NS для `egor-koshkin-dev.online` возвращают NXDOMAIN.
Имя присутствует только в `/etc/hosts` VPS; это не публичная DNS-запись.
Нужно зарегистрировать домен, если он ещё не зарегистрирован, подключить DNS
у регистратора и добавить A-запись `@` → `91.199.160.72`.

После появления публичной записи выполнить на VPS:

```bash
cd /home/user/vse_v_dom_web
sed -i 's|^CMS_PUBLIC_URL=.*|CMS_PUBLIC_URL=https://egor-koshkin-dev.online|; s|^SITE_PUBLIC_URL=.*|SITE_PUBLIC_URL=https://egor-koshkin-dev.online/|' cms/.env
certbot --nginx -d egor-koshkin-dev.online --non-interactive --agree-tos --register-unsafely-without-email --redirect
nginx -t
systemctl reload nginx
systemctl restart vsevdom-cms
```

Пока DNS не настроен, в серверном `cms/.env` установлены
`CMS_PUBLIC_URL=http://91.199.160.72` и `SITE_PUBLIC_URL=http://91.199.160.72/`.
CMS доступна по публичному адресу `http://91.199.160.72/admin`, без SSH-туннеля.
Вход и сессия через публичный адрес проверены. Пока используется HTTP;
после настройки DNS нужно подключить HTTPS командами выше.
Админка после подключения HTTPS: `https://egor-koshkin-dev.online/admin`.
Внешний доступ к порту 4196 не нужен. Таймер `certbot.timer` включён;
сертификат пока не выпущен из-за DNS.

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
Certbot изменит рабочий конфиг Nginx при выпуске сертификата; не заменять
его исходной HTTP-версией без сохранения HTTPS-настроек.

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
Вход и сессия через публичный IP проверены. Внешний вход через домен и HTTPS
ожидает DNS и выпуск сертификата.

## Исправление входа через HTTP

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
