# Предлагаемая структура данных, версия 1

Модульная модель для GitHub Pages. Первичная миграция реализована: persons.json, families.json, events.json, places.json, statistics.json, research-topics.json и SOURCES.json лежат в корне страницы для совместимости с GitHub Pages; офлайн-копия генерируется автоматически. Структура в таблице — целевой формат более глубокого исследования, миграция claimIds и отдельных персональных событий ещё предстоит. Полные исходные материалы остаются в локальном деле; в открытом репозитории размещаются согласованные к публикации записи.

| Файл | Поля и связи |
|---|---|
| `persons.json` | `id`, `names[]` (оригинал, варианты, тип фамилии), `sex`, `livingStatus`, `birth`, `death`, `residences[]`, `occupation[]`, `education[]`, `literacy`, `estate`, `ethnicity`, `language`, `religion`, `service[]`, `employment[]`, `property[]`, `awards[]`, `memories[]`, `claimIds[]`, `questionIds[]`. Причина смерти входит в `death` отдельным утверждением. |
| `families.json` | `id`, `partnerIds[]`, `childIds[]`, `unionEvents[]` (брак, расторжение), `claimIds[]`; семейная связь имеет свой статус и источник. Число детей вычисляется из зафиксированных связей, полнота отдельным полем. |
| `events.json` | `id`, `title`, `dateRange`, `category`, `placeIds[]`, `description`, `regionalContext`, `personLinks[]` (персональный факт/возможная связь/лицо жило в период), `claimIds[]`, `sourceIds[]`, `questionIds[]`. |
| `places.json` | `id`, `names[]`, `coordinates` (точность), `jurisdictions[]` с периодом, `populationSeries[]`, `infrastructure[]`, `sourceIds[]`. Место проживания человека — отдельная датированная связь, а не автоматическое следствие ссылки на место. |
| `statistics.json` | `id`, `metric`, `value`, `unit`, `numerator`, `denominator`, `sampleSize`, `coverage`, `period`, `placeId`, `population`, `definition`, `sourceIds[]`, `uncertainty`. Семейная статистика вычисляется, региональные данные имеют явную географию и период. |
| `SOURCES.json` | `id`, `title`, `authorOrOrganization`, `documentDate`, `url`, `archiveReference`, `pageOrFrame`, `checkedAt`, `type`, `availability`, `status`, `notes`. Оригинальные цитаты и изображения размещать только если разрешено. |
| `data/claims.json` | `id`, `subjectId`, `field`, `value`, `originalText`, `dateRange`, `status`, `sourceIds[]`, `contradicts[]`, `rationale`, `nextAction`. Сохранять несколько несовместимых утверждений одновременно. |

Даты: объект `{ "raw": "1936", "start": "1936-01-01", "end": "1936-12-31", "precision": "year", "calendar": null, "claimIds": [] }`. При наличии точного дня, start=end; при неизвестной дате null. Не подставлять 1 января как факт рождения. Для возрастов по году — диапазон. Младенческую и детскую смертность считать по наблюдаемой полноте и различать точные и интервальные даты.

Статус каждого утверждения: `primary` (первичный документ), `secondary` (вторичный источник), `family` (семейное свидетельство), `hypothesis` (гипотеза), `context` (общий исторический контекст). Технические состояния реестров `lead-only`, `reviewed`, `single-source` хранятся отдельно, не равны доказательному статусу. `unknown` или `null` для неизвестных значений.

ID стабильны и не определяются отображаемым именем. Ссылки проверяются на существование записи; семейные группы проверяются на дубли и циклы. Персональная карточка собирает утверждения и события по ID. Изменения данных и представления проверяются отдельно. Публичная выгрузка не содержит закрытых полей или исходных файлов, поскольку GitHub Pages обслуживает любые опубликованные файлы.

### Возраст смерти детей

`underOneExact` — число смертей до года по полным датам. `sameCalendarYearDeaths` — смерти в год рождения по годовым датам. `underOneReported` — сумма этих двух групп. `ageOneToFourReported` — смерти после первого дня рождения и до пятого. Один человек входит только в одну возрастную группу. Числа отражают известные семейные записи.
