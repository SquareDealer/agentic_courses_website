````md
Нужно исправить существующий парсер товаров для сайта `swimtraining.online`.

Сейчас парсер работает плохо:
- забирает нерелевантные товары
- ошибочно матчится на слишком общие слова
- почти всем товарам ставит один и тот же `Type`
- иногда принимает не товарные страницы за товарные
- не использует реальную структуру сайта как источник истины

Нужно переписать логику так, чтобы парсер работал строго от структуры каталога сайта и выдавал только релевантные товары.

# Цель

На выходе нужен CSV файл:

`matched_products.csv`

Формат:
```csv
category,title,url
Dry-Land Training Equipment,MiniForce 2.0,https://...
Swimming Equipment,Training Goggles,https://...
````

Разделитель: `,`

Колонки:

* `category`
* `title`
* `url`

# Главная идея исправления

Не нужно больше пытаться матчить весь сайт глобально по словарю.

Нужно использовать структуру сайта как основной источник правды:

* сначала обходить только нужные страницы коллекций
* собирать товарные ссылки только из этих коллекций
* назначать категорию по странице коллекции, из которой товар был найден
* только потом при необходимости делать дополнительную фильтрацию по названию

То есть логика должна быть:

1. есть список разрешенных collection URLs
2. с каждой collection page собираются product URLs
3. каждому найденному товару сразу назначается category по collection source
4. затем проверяется, не является ли это мусором или нерелевантным товаром
5. результат пишется в CSV

# Структура каталога, которую нужно использовать

## Dry-Land Training Equipment

Collection URL:

* `https://swimtraining.online/collection/suhoe-plavanie`

## In-Water Training Equipment

Collection URL:

* `https://swimtraining.online/collection/trenazhery-dlya-basseyna`

## Swimming Equipment

### Kickboards

Collection URL:

* `https://swimtraining.online/collection/doski`

### Pull Buoys

Collection URL:

* `https://swimtraining.online/collection/kolobashki`

### Fins

Collection URL:

* `https://swimtraining.online/collection/lasty`

### Hand Paddles

Collection URL:

* `https://swimtraining.online/collection/lopatki`

### Swimming Goggles

Collection URL:

* `https://swimtraining.online/collection/ochki-dlya-plavaniya`

#### Training Glasses

Collection URL:

* `https://swimtraining.online/collection/ochki-trenirovochnye`

#### Junior Glasses

Collection URL:

* `https://swimtraining.online/collection/ochki-detskie`

### Swim Caps

Collection URL:

* `https://swimtraining.online/collection/shapki-dlya-plavaniya`

### Backpacks & Bags

Collection URL:

* `https://swimtraining.online/collection/ryukzaki-i-sumki`

### Open Water

#### Buoys

Direct product URLs:

* Big buoy:

  * `https://swimtraining.online/product/buy-bolshoy-dlya-plavaniya-swimtraining`
* Small buoy:

  * `https://swimtraining.online/product/buy-malenkiy-dlya-plavaniya-swimtraining`

# Что нужно изменить в архитектуре

Нужно перейти с "site-wide fuzzy crawler" на "catalog-driven collector".

Сделай так:

## 1. В config/catalog source задать whitelist страниц каталога

Нужна явная структура вроде:

```python
CATALOG_SOURCES = {
    "Dry-Land Training Equipment": [
        "https://swimtraining.online/collection/suhoe-plavanie",
    ],
    "In-Water Training Equipment": [
        "https://swimtraining.online/collection/trenazhery-dlya-basseyna",
    ],
    "Swimming Equipment": [
        "https://swimtraining.online/collection/doski",
        "https://swimtraining.online/collection/kolobashki",
        "https://swimtraining.online/collection/lasty",
        "https://swimtraining.online/collection/lopatki",
        "https://swimtraining.online/collection/ochki-dlya-plavaniya",
        "https://swimtraining.online/collection/ochki-trenirovochnye",
        "https://swimtraining.online/collection/ochki-detskie",
        "https://swimtraining.online/collection/shapki-dlya-plavaniya",
        "https://swimtraining.online/collection/ryukzaki-i-sumki",
    ],
    "Open Water": [
        "https://swimtraining.online/product/buy-bolshoy-dlya-plavaniya-swimtraining",
        "https://swimtraining.online/product/buy-malenkiy-dlya-plavaniya-swimtraining",
    ],
}
```

Важно:

* категорию назначать по source collection
* не пытаться вычислять category через глобальный fuzzy match, если товар уже найден в конкретной коллекции

## 2. Обходить только разрешенные collection pages

Не нужно больше ходить по всему сайту.

Нужно:

* открыть collection URL
* собрать product links на этой странице
* если есть пагинация, пройти все страницы пагинации внутри этой коллекции
* не уходить в посторонние разделы

## 3. Явно различать collection page и product page

Нельзя считать collection page товаром.

Сделай:

* если URL содержит `/collection/` -> это collection page
* если URL содержит `/product/` -> это product page candidate
* collection page не должна попадать в output

## 4. Источник категории = collection source

Если товар найден на:

* `/collection/doski` -> category = `Swimming Equipment`
* `/collection/ryukzaki-i-sumki` -> category = `Swimming Equipment` или `Backpacks & Bags` в зависимости от выбранной финальной схемы

Нужно сделать это явно и не смешивать.

Финальная схема категорий для output:

* `Dry-Land Training Equipment`
* `In-Water Training Equipment`
* `Swimming Equipment`
* `Open Water`

Если нужно сохранить подкатегорию для внутренней логики, можно хранить ее отдельно, но в output пока писать только `category,title,url`.

## 5. Добавить subcategory для внутреннего учета

Сделай внутреннюю структуру:

```python
SOURCE_TO_META = {
    "https://swimtraining.online/collection/doski": {
        "category": "Swimming Equipment",
        "subcategory": "Kickboards",
    },
    ...
}
```

Это нужно, чтобы при желании потом можно было расширить CSV.

Но в текущий CSV пишем только:

* category
* title
* url

## 6. Убрать слишком широкий глобальный fuzzy matching

Сейчас это ломает результат.

Нужно:

* если товар найден в нужной collection, считать его кандидатом
* дополнительный matcher использовать только как фильтр от мусора
* matcher не должен переопределять category
* matcher не должен подставлять всем один и тот же type
* matcher не должен матчить по одному общему слову типа:

  * сумка
  * очки
  * шапка
  * доска
  * плавки
  * купальник
  * ласты

## 7. Ввести blacklist мусорных товаров

Даже внутри нужных коллекций могут быть нерелевантные позиции.

Нужно ввести blacklist или ruleset для исключения нерелевантного:

* дневник
* брелок
* чехол
* брюки
* аксессуары, которых нет в нужном каталоге
* служебные карточки
* подарочные товары
* неинвентарные lifestyle items

Важно:
не исключать по одному слову грубо, а сделать конфиг blacklist keywords.

## 8. Исправить дедупликацию

Если один и тот же product URL найден в нескольких местах:

* оставить только одну запись
* приоритет оставить за первой найденной валидной категорией
* логировать дубликаты

## 9. Исправить extraction title

Для product title использовать:

1. h1
2. og:title
3. title
4. schema product name

В CSV писать реальное название товара, как на сайте.

## 10. Исправить exporter

Использовать обычный CSV через стандартный `csv.writer`.

Формат:

```csv
category,title,url
...
```

Нужны:

* UTF-8
* header row
* корректное экранирование запятых и кавычек

# Что нужно сделать в коде

## Переписать pipeline так:

### Новый flow:

1. загрузить whitelist collection sources
2. для каждой collection page:

   * скачать HTML
   * извлечь product links
   * обработать пагинацию, если есть
3. для каждого product link:

   * скачать product page
   * извлечь title
   * проверить, что страница реально товарная
   * отфильтровать blacklist
   * сохранить `(category, title, url)`
4. дедупликация
5. экспорт в CSV

## Удалить или ослабить старую логику:

* глобальный site crawl
* попытки определять category по fuzzy названиям
* попытки тащить type/subtype в output
* слишком широкий матч по словам

# Требования к extractor product links

Нужно стабильно извлекать ссылки товаров из collection pages.

Скорее всего на сайте Tilda / e-commerce layout, поэтому:

* искать ссылки вида `/product/...`
* нормализовать относительные URL в абсолютные
* собирать только внутренние ссылки домена `swimtraining.online`
* игнорировать ссылки на:

  * collection
  * blog
  * reviews
  * account
  * cart
  * checkout
  * search
  * pages

## Пагинация

Если коллекция разбита на несколько страниц:

* пройти все страницы пагинации
* не зациклиться
* ограничить max pages per collection

# Нужны изменения в структуре файлов

Если текущая структура уже есть, не ломай ее полностью, но переработай роли модулей так:

* `config.py`

  * site config
  * pagination limits
  * blacklist keywords
  * allowed collection sources

* `catalog.py`

  * mapping collection URL -> category/subcategory
  * optional whitelist/blacklist aliases

* `crawler.py`

  * fetch collection pages
  * paginate collection pages
  * extract product URLs
  * fetch product pages

* `extractor.py`

  * extract title
  * detect product page
  * canonicalize URL

* `matcher.py`

  * only optional validation filter
  * no category reassignment
  * no global type inference

* `exporter.py`

  * export final CSV

* `main.py`

  * orchestration

# Важные ограничения

* не делать обход всего сайта без необходимости
* не использовать homepage как источник товаров
* не использовать favicon/logo page как товар
* не записывать collection pages в output
* не записывать товары, если title пустой
* не менять category после того, как она назначена по collection source
* не использовать общее слово как достаточное основание для матчинга

# Что нужно вернуть

1. Обновленный код всех файлов
2. Кратко перечислить, какие именно ошибки были исправлены
3. Пример итогового CSV
4. Инструкцию по запуску

# Критически важные исправления

Обязательно исправь эти конкретные баги:

* убрать ситуацию, когда всем товарам присваивается один и тот же `Type`
* исключить из output нетоварные страницы
* исключить нерелевантные товары вроде брелков, дневников и брюк
* перестать матчить по одному общему слову
* назначать category только от collection source
* собирать товары только из явно заданных collection URLs и direct product URLs
