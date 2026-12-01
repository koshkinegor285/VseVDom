"""Подготовка предварительного каталога из проверенных открытых страниц."""
import json
from collections import Counter
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
DATE = '2026-11-30'
SOURCES = {
    'tomat': ('АЭЛИТА — томаты', 'https://www.ailita.ru/catalog/tomat/'),
    'ogurets': ('АЭЛИТА — огурцы', 'https://www.ailita.ru/catalog/ogurets3061/'),
    'perets': ('АЭЛИТА — перец', 'https://www.ailita.ru/catalog/perets2759/'),
    'ukrop': ('АЭЛИТА — укроп', 'https://www.ailita.ru/catalog/ukrop2775/'),
    'redis': ('АЭЛИТА — редис', 'https://www.ailita.ru/catalog/redis2762/'),
    'morkov': ('АЭЛИТА — морковь Нантская 4', 'https://www.ailita.ru/catalog/morkov/212863/'),
    'soil': ('БХЗ — грунты и субстраты', 'https://bhzshop.ru/catalog/grunty-torfa/'),
    'mineral': ('БХЗ — минеральные удобрения', 'https://bhzshop.ru/catalog/traditsionnye-udobreniya/'),
    'akvarin': ('БХЗ — Акварин', 'https://bhzshop.ru/catalog/akvarin-garden/'),
    'tools1': ('Мегаинструмент — PALISAD', 'https://www.mi-spb.ru/__brand_palisad/'),
    'tools2': ('ВсеИнструменты — PALISAD', 'https://www.vseinstrumenti.ru/category/stroitelnyj-instrument-6474/palisad-11020/'),
    'accessories': ('Фирменный магазин PALISAD — прайс-лист', 'https://palisad-russia.ru/pricelist/'),
    'gloves': ('Фирменный магазин PALISAD — перчатки', 'https://palisad-russia.ru/category/perchatki-sadovye/'),
}
CATEGORIES = [
    ('semena', 'Семена'), ('grunty', 'Грунты и субстраты'),
    ('udobreniya', 'Удобрения'), ('instrumenty', 'Садовые инструменты'),
    ('prochee', 'Сопутствующие товары'),
]
# Название, бренд, подтверждённая характеристика, источник, артикул производителя.
ROWS = {
    'semena': [
        ('Томат Агата', 'АЭЛИТА', 'Ранний; открытый грунт', 'tomat', None),
        ('Томат 33 богатыря', 'АЭЛИТА', 'Салатный; теплица', 'tomat', None),
        ('Огурец 12 Вилок', 'АЭЛИТА', 'Пчёлоопыляемый; для заготовок', 'ogurets', None),
        ('Огурец 12 месяцев F1', 'АЭЛИТА', 'Партенокарпический гибрид', 'ogurets', None),
        ('Перец декоративный Зажигалка', 'АЭЛИТА', 'Компактный; острые плоды', 'perets', None),
        ('Укроп Ажур', 'АЭЛИТА', 'Среднеспелый; на зелень', 'ukrop', None),
        ('Укроп Аллигатор', 'АЭЛИТА', 'Кустовой; многоразовая срезка', 'ukrop', None),
        ('Редис 16 дней', 'АЭЛИТА', 'Ультраскороспелый', 'redis', None),
        ('Редис 18 дней', 'АЭЛИТА', 'Скороспелый; удлинённые корнеплоды', 'redis', None),
        ('Морковь Нантская 4', 'АЭЛИТА', None, 'morkov', None),
    ],
    'grunty': [
        ('Волшебная грядка — для рассады', 'Буйский химический завод', '10 л', 'soil', None),
        ('Волшебная грядка — для голубики, брусники, клюквы', 'Буйский химический завод', '25 л', 'soil', None),
        ('Цветочный рай — для цветов', 'Буйский химический завод', '10 л', 'soil', None),
        ('Цветочный рай — для гераниевых', 'Буйский химический завод', '3 л', 'soil', None),
        ('Цветочный рай — для цитрусовых', 'Буйский химический завод', '3 л', 'soil', None),
        ('Цветочный рай — для примулы и фиалки', 'Буйский химический завод', '3 л', 'soil', None),
        ('Цветочный рай — для роз, бегоний, хризантем', 'Буйский химический завод', '3 л', 'soil', None),
        ('Субстрат для орхидей', 'Буйский химический завод', '2,5 л', 'soil', None),
        ('Волшебная грядка — для хвойных культур', 'Буйский химический завод', '10 л', 'soil', None),
        ('Цветочный рай — для пальм, фикусов, юкки и драцены', 'Буйский химический завод', '3 л', 'soil', None),
    ],
    'udobreniya': [
        ('Аммофос', 'Буйский химический завод', '1 кг', 'mineral', None),
        ('Азофоска', 'Буйский химический завод', '1 кг', 'mineral', None),
        ('Суперфосфат', 'Буйский химический завод', '1 кг', 'mineral', None),
        ('Карбамид (мочевина)', 'Буйский химический завод', '1 кг', 'mineral', None),
        ('Сульфат калия', 'Буйский химический завод', '1 кг', 'mineral', None),
        ('Акварин — для петуний', 'Буйский химический завод', '100 г', 'akvarin', None),
        ('Акварин — для роз', 'Буйский химический завод', '100 г', 'akvarin', None),
        ('Акварин — для газонов', 'Буйский химический завод', '500 г', 'akvarin', None),
        ('Акварин — для ягодных культур', 'Буйский химический завод', '500 г', 'akvarin', None),
        ('Акварин — для яблонь, груш и других семечковых культур', 'Буйский химический завод', '500 г', 'akvarin', None),
    ],
    'instrumenty': [
        ('Совок посадочный широкий LSR1', 'PALISAD', '85 × 335 мм', 'tools1', '62060'),
        ('Грабли ручные LSR1', 'PALISAD', '6 зубьев; 110 × 300 мм', 'tools1', '62061'),
        ('Мотыжка комбинированная LSR1', 'PALISAD', '75 × 300 мм', 'tools1', '62062'),
        ('Рыхлитель LSR1', 'PALISAD', '3 зуба; 60 × 400 мм', 'tools1', '62063'),
        ('Корнеудалитель LSR1', 'PALISAD', '380 мм', 'tools1', '62064'),
        ('Секатор прямого реза LUXE', 'PALISAD', '220 мм', 'tools2', '60473'),
        ('Грабли веерные раздвижные', 'PALISAD', '15 зубьев', 'tools2', '6175655'),
        ('Удалитель сорняков телескопический LUXE', 'PALISAD', 'Телескопический', 'tools2', '62033'),
        ('Лопата совковая LUXE', 'PALISAD', '240 × 290 × 1200 мм', 'tools2', '61373'),
        ('Грабли веерные пластиковые', 'PALISAD', '23 зуба; 495 × 1680 мм', 'tools2', '61805'),
    ],
    'prochee': [
        ('Перчатки садовые с нитрильным покрытием', 'PALISAD', 'M; зелёные', 'gloves', '67742'),
        ('Лейка садовая', 'Россия (как указано в источнике)', '5 л', 'accessories', '67510'),
        ('Автополив для цветов', 'PALISAD', '0,4 л', 'accessories', '67522'),
        ('Опрыскиватель ручной', 'PALISAD', '0,75 л', 'accessories', '64741'),
        ('Опрыскиватель с клапаном сброса давления', 'PALISAD', '2 л', 'accessories', '64739'),
        ('Головка распыляющая для бутылки', 'PALISAD', None, 'accessories', '64732'),
        ('Набор подключения шланга', 'PALISAD', '1/2 дюйма; распылитель и 3 адаптера', 'accessories', '65176'),
        ('Соединитель шланга латунный', 'PALISAD', '1/2 дюйма', 'accessories', '65708'),
        ('Пистолет-распылитель', 'PALISAD', '7 режимов', 'accessories', '65163'),
        ('Колышек для крепления плёнки', 'PALISAD', '20 см; с кольцом', 'accessories', '64433'),
    ],
}

products = []
for category_id, _ in CATEGORIES:
    for number, (name, brand, specification, source_id, article) in enumerate(ROWS[category_id], 1):
        products.append({
            'id': f'{category_id}-{number:02}', 'category_id': category_id,
            'name': name, 'brand': brand, 'specification': specification,
            'manufacturer_article': article, 'source_id': source_id,
            'source_checked_on': DATE, 'price_rub': None,
            'availability': 'not_confirmed', 'image': None,
            'store_assortment_confirmed': False, 'publish': False,
        })

store = {
    'name': 'Все в дом', 'address': 'г. Новочебоксарск, ул. Пионерская, 18/1',
    'opening_hours': 'Пн–Вс 09:00–19:00', 'timezone': 'Europe/Moscow',
    'opening_hours_schema': ['Mo-Su 09:00-19:00'],
    'phone': None, 'facts_source': 'user',
    'yandex_maps_url': 'https://yandex.ru/maps/?text=' + quote('Все в дом Новочебоксарск Пионерская 18'),
    'yandex_maps_link_type': 'search', 'yandex_maps_org_url': None,
    'address_verified_on_map': False,
    'address_note': 'В справочниках встречается 18 к1. Соответствие адресу 18/1 и вход проверить.',
}
catalog = {
    'schema_version': 1, 'prepared_on': DATE, 'status': 'draft_open_sources',
    'notice': 'Предварительная подборка. Ассортимент, цены и наличие в магазине не подтверждены.',
    'categories': [{'id': key, 'name': value} for key, value in CATEGORIES],
    'sources': {key: {'title': value[0], 'url': value[1]} for key, value in SOURCES.items()},
    'products': products,
}
data_dir = ROOT / 'data'
data_dir.mkdir(exist_ok=True)
for filename, value in [('catalog.json', catalog), ('store.json', store)]:
    (data_dir / filename).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

lines = [
    '# Предварительный каталог магазина «Все в дом»', '',
    f'Дата подготовки и проверки источников: {DATE}. Всего 50 позиций, по 10 на категорию.', '',
    '**Статус:** подборка для проектирования и наполнения макета. Наличие этих товаров в «Все в дом» не подтверждено. До сверки с магазином карточки не предназначены для публичной индексации.', '',
    'Цены сторонних продавцов не перенесены. Фасовки и характеристики взяты из открытых страниц; они не описывают склад магазина. Для семян масса пакета не задана: её необходимо выбрать по конкретной поставке. При отсутствии достоверных характеристик поле оставлено пустым.', '',
    'Фотографии не скопированы: для сайта понадобятся собственные снимки или изображения с разрешением на использование. Названия нормализованы для каталога; рекламные описания источников не воспроизводятся.', '',
    'Машинные данные: [catalog.json](data/catalog.json), [store.json](data/store.json). У всех товаров `publish: false`, `price_rub: null`, `availability: not_confirmed`. Значение `not_confirmed` означает отсутствие подтверждения, а не отсутствие товара.', '',
    '## Данные магазина', '',
    f'- Название: **{store["name"]}**.',
    f'- Адрес от владельца: **{store["address"]}**.',
    '- Часы работы от владельца: **ежедневно 09:00–19:00**.',
    f'- [Найти магазин на Яндекс Картах]({store["yandex_maps_url"]}). Это поисковая ссылка по названию и адресу, а не подтверждённая карточка организации.',
    '- В [открытом справочнике](https://mestam.info/ru/novocheboksarsk/mesto/5987509-vse-v-dom-pionerskaya-18-k1-cokolnii-etaj) указан адрес 18 к1 и график 08:00–19:00. В проекте приоритет имеют данные владельца: 18/1, 09:00–19:00. Точку входа проверить; часы в сторонних карточках при необходимости актуализировать.', '',
]
for category_id, category_name in CATEGORIES:
    lines += [f'## {category_name}', '', '| ID | Товар | Бренд / обозначение источника | Характеристика / фасовка | Артикул | Источник |', '|---|---|---|---|---|---|']
    for product in products:
        if product['category_id'] != category_id:
            continue
        source = catalog['sources'][product['source_id']]
        lines.append(f'| {product["id"]} | {product["name"]} | {product["brand"]} | {product["specification"] or "Уточнить"} | {product["manufacturer_article"] or "—"} | [{source["title"]}]({source["url"]}) |')
    lines.append('')
lines += [
    '## Перед публикацией', '',
    'Сверить каждую позицию с реальным ассортиментом, выбрать точную фасовку и упаковку, добавить разрешённые фотографии. Цены и наличие заполнять только из данных магазина. После сверки выставлять `store_assortment_confirmed: true` и `publish: true` отдельно для каждой карточки. Уточнить контактный телефон и заменить поисковую ссылку на точную карточку организации после проверки адреса и входа.', '',
    'Подборка показывает возможный состав пяти категорий. Она не доказывает наличие перечисленных брендов у магазина и не заменяет товарный учёт.',
]
(ROOT / 'CATALOG_DRAFT.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')

counts = Counter(product['category_id'] for product in products)
assert len(products) == 50 and len({p['id'] for p in products}) == 50
assert all(counts[key] == 10 for key, _ in CATEGORIES)
assert all(p['source_id'] in SOURCES and p['price_rub'] is None and not p['publish'] for p in products)
for filename in ('catalog.json', 'store.json'):
    json.loads((data_dir / filename).read_text(encoding='utf-8'))
print(json.dumps({'products': len(products), 'categories': dict(counts), 'store': store['name'], 'hours': store['opening_hours']}, ensure_ascii=False))
