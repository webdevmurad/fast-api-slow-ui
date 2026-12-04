# Task 13 — Final technical audit and release readiness

Дата: 4 декабря 2026 года. Язык отчёта: русский.

Проверяемая ревизия: `336d7839bc9e762261684ae48fde4c180a5924ae`, актуальный
`origin/dev` на момент начала проверки. Ветка аудита:
`audit/final-release-readiness`, создана от обновлённого `dev`.
Проверены текущий код, исправления коммита `572613e` из PR #11, локализация PR #12,
тесты, документация, production-preview и доступные настройки GitHub.
Предыдущие отчёты использованы как контекст, а не как доказательство корректности.

## Executive Summary

Все три исправления PR #11 сохраняются: единая политика Long Tasks v2,
ограничение относительных rAF-сравнений и отмена ручного замера при resize до
DOM Ready. Регрессий этих исправлений не обнаружено. Автоматические проверки
прошли: **205 тестов в 18 файлах**, typecheck, ESLint, Prettier и production build.
Обе реальные браузерные серии benchmark завершились **18/18**.

Обнаружен **один новый подтверждённый дефект P2, FIN-01**: два объяснения Long Tasks
на How it works сохраняют предыдущий язык при переключении локали без ухода со
страницы. Дефект воспроизведён в обоих направлениях. Он не меняет измеряемые
интервалы или сохранённые числа, но нарушает заявленную полноту EN/RU.
Новых подтверждённых P0/P1 не найдено; это не гарантия отсутствия неизвестных ошибок.

Итог для финального приложения: **Requires fixes** из-за FIN-01.
Итог для числовых выводов технической статьи: **Requires fixes** — требуется
отдельная проверка сырых записей и независимое профилирование в контролируемых
условиях. Отсутствие такой трассы не классифицируется как дефект приложения.

Исходный код, зависимости, методология и release gate в рамках аудита не менялись.
Создан только этот отчёт. Commit/push отчёта в отдельную ветку разрешены прямым
сообщением пользователя, которое уточняет ограничения вложенного задания.
Merge и публикация приложения в задачу не входят.

## Previous Audit Findings

| Замечание                             | Статус       | Доказательства актуальной реализации                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AUD-01: сопоставимость Long Tasks     | **Verified** | Общий lifecycle передаёт именно `fetchStart, domReady` в `collector.finish`, независимо от rAF: [useExperimentPerformance.ts:161](../../src/composables/useExperimentPerformance.ts#L161). Политика v2 содержит все правила включения и доставки: [measurement-policy.ts:4](../../src/utils/measurement-policy.ts#L4).                                                                                            |
| AUD-02: частично доступные rAF-оценки | **Verified** | Относительные оценки требуют пяти доступных конечных числовых значений в каждой серии; частичная серия имеет предупреждение и доступность: [ComparisonResults.vue:56](../../src/components/comparison/ComparisonResults.vue#L56), [ComparisonResults.vue:71](../../src/components/comparison/ComparisonResults.vue#L71), [ComparisonResults.vue:213](../../src/components/comparison/ComparisonResults.vue#L213). |
| AUD-03: resize ручного измерения      | **Verified** | Размеры контролируются до DOM Ready, проверяются ещё раз синхронно, затем guard отключается: [useExperimentPerformance.ts:91](../../src/composables/useExperimentPerformance.ts#L91), [useExperimentPerformance.ts:144](../../src/composables/useExperimentPerformance.ts#L144). Сохранение выполняется отдельной копией: [useExperimentResults.ts:9](../../src/composables/useExperimentResults.ts#L9).          |

Long Tasks включаются по **началу** в полуинтервале `[fetchStart, domReady)`;
длительность учитывается целиком. Задачи до начала и на правой границе исключаются,
повторы start/duration удаляются. Это не пересечение длительностей с интервалом
и не TBT: [performance.ts:40](../../src/utils/performance.ts#L40).
Относительные сравнения отклоняют отсутствующую/устаревшую/другую методологию,
незавершённый сбор и недоступные значения:
[measurement-policy.ts:37](../../src/utils/measurement-policy.ts#L37),
[ComparisonResults.vue:44](../../src/components/comparison/ComparisonResults.vue#L44).

У каждого запуска свой observer, `buffered: false`, две выгрузки `takeRecords()`
вокруг ограниченного видимого ожидания 100 мс, защита от stale callback и отмены.
Unsupported/incomplete дают `null`; поддерживаемый законченный сбор без подходящих
записей может дать измеренный ноль:
[performance.ts:98](../../src/utils/performance.ts#L98).
Ограниченное ожидание не доказывает полноту всех возможных будущих доставок.

Независимые доказательства регрессий: boundary/delayed delivery/queue failure/
hidden/abort/stale/zero тесты в
[performance.test.ts:231](../../tests/performance.test.ts#L231),
проверки общих границ и resize в
[experiment-performance.test.ts:84](../../tests/experiment-performance.test.ts#L84),
совместимость метаданных и частичная серия 3/5 в
[comparison.test.ts:39](../../tests/comparison.test.ts#L39).
В настоящем браузере наблюдались Baseline rAF N/A и доступные оценки остальных
стратегий при одной политике Long Tasks v2. Обе серии показали 0/5 против 5/5
и корректное N/A относительного rAF-сравнения. Естественная серия 1–4/5 не получена;
её контракт проверен детерминированным тестом, а не выдан за браузерное наблюдение.

Реальный resize 1440 → 768 во время ручного Virtualization отменил запуск с
объяснением до DOM Ready: ноль текущих строк, язык разблокирован, обычного успешного
результата нет. Retry завершился успешно. Отдельный resize после завершения
benchmark не изменил сохранённый текст его условий. Unit-тест дополнительно
проверяет resize между DOM Ready и окончанием observer finalization.

AUD-04 из исторического аудита остаётся **Methodological limitation**:
экспорт сырых Resource Timing/Long Tasks entries и независимая трасса DevTools
в этой задаче не выполнены. Подтверждение контракта кода не равно доказательству
полноты реальной доставки observer или точного Paint.

## Localization Review

Архитектура соответствует поставленной задаче: одна типизированная инстанция
vue-i18n Composition API (`legacy: false`), EN по умолчанию и как fallback,
проверка допустимого значения localStorage и обработка ошибок чтения/записи,
обновление `html.lang`, собственные русские plural rules:
[i18n/index.ts:9](../../src/i18n/index.ts#L9),
[i18n/index.ts:18](../../src/i18n/index.ts#L18),
[i18n/index.ts:25](../../src/i18n/index.ts#L25),
[i18n/index.ts:35](../../src/i18n/index.ts#L35).
Выбранный RU восстановился после настоящей перезагрузки страницы.

Пять доменов словарей EN/RU имеют одинаковую структуру; все сообщения компилируются
заранее. Тесты проверяют parity, реальный fallback отсутствующего RU-сообщения,
ошибки storage, форматирование и формы числа:
[localization.test.ts:68](../../tests/localization.test.ts#L68).
USD форматируется без конвертации; исходные суммы, статусы и английские
имена покупателей/товаров не переводятся. `Intl.NumberFormat` и `Intl.DateTimeFormat`
создаются один раз для каждой локали:
[format.ts:12](../../src/i18n/format.ts#L12).

Обе локали и их ресурсы загружены до измерений; `initializeLocale` заранее
подготавливает сообщения:
[i18n/index.ts:46](../../src/i18n/index.ts#L46).
Общая таблица берёт статус из готовой карты и сумму из кешированного formatter,
без `t()` на каждый статус/строку:
[order-presentation.ts:6](../../src/i18n/order-presentation.ts#L6),
[OrdersTable.vue:35](../../src/components/orders/OrdersTable.vue#L35),
[OrdersTable.vue:83](../../src/components/orders/OrdersTable.vue#L83).
Это одинаковый механизм у всех стратегий; переводы не добавляют отдельную
специфическую работу только в Baseline. Утверждение о нулевой стоимости локализации
не делается: форматирование 5000 строк остаётся реальной частью полной отрисовки.

Locale lock охватывает ручной lifecycle и всю серию, включая промежутки между
запусками, rAF и финализацию observer. Сохранены locale результата и условий:
[useExperimentPerformance.ts:78](../../src/composables/useExperimentPerformance.ts#L78),
[useExperimentPerformance.ts:87](../../src/composables/useExperimentPerformance.ts#L87),
[useBenchmark.ts:64](../../src/composables/useBenchmark.ts#L64),
[useExperimentResults.ts:15](../../src/composables/useExperimentResults.ts#L15).
Браузер показал disabled EN/RU во время обеих серий и освобождение после отмены.
После переключения отображения RU → EN завершённая RU-серия сохранила
`Measurement locale: RU`; менялось только представление значений.
Разные локали/размеры вызывают предупреждение ограниченной сопоставимости:
[useExperimentResults.ts:26](../../src/composables/useExperimentResults.ts#L26).
Изолированный mixed-locale сценарий и неизменность сырых чисел также покрыты
[localization.test.ts:357](../../tests/localization.test.ts#L357).

Навигация, кнопки, статусы, ошибка resize, отмена, tooltip и сохранённые условия
локализованы. How it works содержит все восемь разделов и технически согласованные
объяснения на EN/RU. Термины DOM Ready, Layout, Paint, Browser APIs и идентификаторы
кода обоснованно остаются техническими именами. Однако live-переключение двух
описаний нарушено — **FIN-01**. Поэтому полнота локализации не подтверждается без
оговорки. Найденные эвристикой строки `performance.now` на учебной странице —
идентификаторы API, а не необработанные ключи переводов.

## Benchmark Validity

### Сопоставимость экспериментов

Все стратегии вызывают общий HTTP loader: одинаковые bytes `orders.json`,
`cache: 'no-store'`, `response.ok`, `response.text()` и явный синхронный
`JSON.parse`, AbortSignal без искусственных задержек:
[orders.ts:4](../../src/api/orders.ts#L4).
Каждая хранит полный массив в обычном `ref<Order[]>([])`; Baseline использует
стандартный keyed v-for, Pagination — computed slice по 30, Virtualization —
computed window с overscan 5. Искусственное замедление Baseline не обнаружено:
[BaselineView.vue:18](../../src/experiments/baseline/BaselineView.vue#L18),
[PaginationView.vue:20](../../src/experiments/pagination/PaginationView.vue#L20),
[VirtualizationView.vue:19](../../src/experiments/virtualization/VirtualizationView.vue#L19).
Шаблон ячеек, fixed table layout, статусы, форматирование и высота строк общие.
Контейнер имеет одинаковую номинальную высоту 360 px; доступную высоту может
уменьшать горизонтальный scrollbar, что учитывает виртуализатор.

JSON содержит 5000 записей, ID 1001–6000, размер **693640 байт**,
SHA-256 `d300dc76912c2cc48aa48e9704e16fcc5ef89fbdc6dbdcacaa01073e54084bf1`.
Реальная начальная геометрия при 1440×1000 на обоих языках:

| Стратегия      | Получено записей | Строк данных в DOM | Высота строки |
| -------------- | ---------------- | ------------------ | ------------- |
| Baseline       | 5000             | 5000               | 40 px         |
| Pagination     | 5000             | 30                 | 40 px         |
| Virtualization | 5000             | 13                 | 40 px         |

Это счётчик строк данных, а не общего числа DOM-узлов. Последняя страница
пагинации имеет 20 строк, последняя запись — 6000, подтверждено на EN/RU.

### Виртуализация

Диапазон учитывает header, clientHeight без горизонтального scrollbar, clamp,
частично видимую строку и overscan:
[useVirtualScroll.ts:37](../../src/composables/useVirtualScroll.ts#L37),
[virtual-range.ts:20](../../src/utils/virtual-range.ts#L20).
При начальном окне ID 1001–1013 верхняя распорка 0 px, нижняя 199480 px.
При переходе к концу — 13 строк, последняя ID 6000, распорки 199480/0 px.
Высота тела 200000 px плюс header 40 px = **200040 px** таблицы.
Повторные переходы Home/End, RU при ширине 390, resize в конце к 768,
возврат к первой записи, Reset и повторный запуск проверены в настоящем браузере.
RU-строки остались 40 px, при 768 clientHeight контейнера был 345 px из-за scrollbar.
Зависший пустой диапазон не наблюдался. Cleanup scroll listener/ResizeObserver
присутствует в [useVirtualScroll.ts:48](../../src/composables/useVirtualScroll.ts#L48)
и покрыт тестами; постоянного rAF-loop виртуализатор не создаёт.

### Смысл метрик и cleanup

| Метрика                           | Проверенный контракт                                                                                                                                                              |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Network Duration                  | Однозначно сопоставленная текущему fetch запись Resource Timing по URL/initiator/start/end; неоднозначность и отсутствие дают null. Это длительность ресурса, не Backend latency. |
| Fetch & Body Read                 | `bodyReady - fetchStart`; включает ожидание fetch и чтение тела, пересекается с сетевым интервалом.                                                                               |
| JSON Parsing                      | `jsonParsed - jsonParsingStart` вокруг явного `JSON.parse`.                                                                                                                       |
| DOM Update                        | От присваивания реактивному массиву до nextTick и готовности начального virtual window. Не весь браузерный rendering pipeline.                                                    |
| Time to DOM Ready                 | `domReady - fetchStart`, собственный прямой интервал, а не сумма медиан этапов.                                                                                                   |
| Estimated Render Opportunity      | Второй rAF после DOM Ready; ограниченное ожидание 250 мс, null при недоступности/скрытии/отмене/deadline. Не точное появление пикселей.                                           |
| Long Task Count / Total / Longest | Единая v2, число/полная сумма/максимум подходящих задач; не TBT и не всё время до Paint.                                                                                          |
| Received / Rendered Rows          | Длина полного массива и начальное число строк без header/spacers. Сохранённые строки не переписываются последующей прокруткой/пагинацией.                                         |

Расчёты: [performance.ts:11](../../src/utils/performance.ts#L11),
[performance.ts:161](../../src/utils/performance.ts#L161),
[performance.ts:246](../../src/utils/performance.ts#L246).
Timeline использует исходные timestamp и реальные промежутки:
[performance.ts:285](../../src/utils/performance.ts#L285).
Marks/measures имеют уникальные runId и явные start/end, сохраняются только свои
последние 20 запусков; глобальной очистки чужих записей нет:
[performance.ts:209](../../src/utils/performance.ts#L209).
Abort, Reset, unmount и stale-context guards удаляют observers, timers, frames
и listeners; синхронный JSON.parse или уже исполняющийся Vue patch AbortSignal
прервать не способен. Успешные сохранённые snapshots отделены от текущих строк.

### Серия и статистика

Расписание — 3 прогрева и 5 циклически чередуемых раундов по 3 стратегии:
[useBenchmark.ts:21](../../src/composables/useBenchmark.ts#L21).
Используются реальные видимые компоненты экспериментов, по одному, с подготовкой
и очисткой вне измеряемого интервала:
[ComparisonView.vue:22](../../src/comparison/ComparisonView.vue#L22),
[useBenchmark.ts:97](../../src/composables/useBenchmark.ts#L97).
Проверяются видимость, размеры, locale, число записей; частичная серия не заменяет
предыдущую завершённую. После каждого запуска reset/unmount, а сохранение — только
после всех 18. В браузере проверены завершение EN/RU, отмена кнопкой и отмена resize;
активная таблица удалена, предыдущая серия сохранена, lock освобождён.

Median/Min–Max считаются по доступным конечным числовым значениям:
числовой **0 сохраняется**, `null` и non-finite исключаются с доступностью.
Выбросы не удаляются, входной массив не сортируется на месте:
[statistics.ts:7](../../src/utils/statistics.ts#L7).
Reduction и speedup имеют раздельную обработку нулевых знаменателей:
[statistics.ts:21](../../src/utils/statistics.ts#L21).
Меньшее число строк не интерпретируется как ускорение всего приложения.
Пять измерений не доказывают статистическую значимость, а чередование и прогрев
не устраняют JIT/GC, нагрузку системы, сеть и порядок полностью.

## New Findings

### FIN-01 — два описания Long Tasks не обновляют язык на открытой How it works

- **Приоритет:** P2. **Статус:** Confirmed.
- **Место:** [MetricExplanation.vue:99](../../src/components/education/MetricExplanation.vue#L99)
  и [MetricExplanation.vue:108](../../src/components/education/MetricExplanation.vue#L108).
- **Причина:** `how: measurementText.longTasks` вычисляется один раз при setup
  обычного массива. Getter `measurementText.longTasks` возвращает уже переведённую
  строку; сохранённое свойство `how` затем не зависит от текущей локали.
  Соседние `name`/`meaning` используют getters и обновляются.
- **Воспроизведение:** открыть How it works на EN, оставаясь на странице нажать RU.
  Заголовки становятся «Количество длительных задач» и «Суммарная длительность
  длительных задач», но поле «Измерение» начинается с `Tasks ≥50 ms starting in...`.
  Обратно: открыть страницу на RU, нажать EN — заголовок `Long Task Count`,
  поле `Measured` по-прежнему начинается с «Задачи ≥50 мс, начавшиеся...». Уход со
  страницы и повторное открытие пересоздают компонент и маскируют проблему.
- **Доказательство:** оба направления воспроизведены в production-preview ревизии
  `336d783`, `html.lang` при этом корректно менялся; console warn/error пусты.
- **Влияние:** смешанный язык двух учебных определений; измерения, числовые
  snapshots и AUD-01 не затронуты. Нет основания повышать приоритет до P0/P1.
- **Рекомендуемое исправление:** читать `measurementText.longTasks` через getter
  `how` либо реактивное вычисление. Добавить тест переключения локали на уже
  смонтированной How it works с проверкой обоих определений в обоих направлениях.
  Текущие 205 тестов этот сценарий не обнаруживают. В данном аудите код не исправлен.

### FIN-02 — русская инструкция Pages не описывает разрешённое manual demo

- **Приоритет:** P3. **Статус:** Recommendation.
- **Место:** [README.ru.md:165](../../README.ru.md#L165),
  [ci-pages.yml:64](../../.github/workflows/ci-pages.yml#L64),
  [README.md:533](../../README.md#L533).
- **Доказательство:** RU-раздел описывает публикацию через `ready: true`,
  EN-раздел дополнительно объясняет `workflow_dispatch / publish_demo: true`.
  Реальный workflow разрешает это отдельное исключение при отсутствии blockers
  даже с `ready: false`; успешный manual run указан ниже.
- **Влияние:** неполная RU-инструкция сопровождения, не дефект gate/измерений.
- **Рекомендация:** при следующем обновлении документации синхронизировать описание
  двух режимов. Не менять gate ради устранения расхождения документации.

## Verification Results

### Автоматические проверки

Среда: Windows, Node.js **22.22.3**, pnpm **9.7.1**, зависимости из текущего lockfile.
Новые пакеты не устанавливались. Все команды выполнены на проверяемой ревизии:

| Команда                                    | Результат                                                 |
| ------------------------------------------ | --------------------------------------------------------- |
| `pnpm typecheck`                           | PASS, exit 0                                              |
| `pnpm lint`                                | PASS, exit 0                                              |
| `pnpm format:check`                        | PASS, exit 0; повторная проверка включает итоговый отчёт  |
| `pnpm test:run`                            | PASS, **205/205**, **18 файлов**, exit 0                  |
| `pnpm build`                               | PASS, exit 0                                              |
| `node scripts/check-release-readiness.mjs` | PASS: review pending, автоматическая публикация выключена |

Покрытие включает dataset/model/детерминированность, Fetch errors/invalid JSON/
AbortSignal, алгоритмы трёх таблиц, statistics, lifecycle cancellation, границы
Long Tasks, частичные rAF, resize, snapshots, benchmark schedule, локализацию
и release gate. Вся геометрия в jsdom остаётся mock-контрактом; реальные 40 px
подтверждены отдельным браузерным измерением. FIN-01 показывает конкретный пробел
в тестировании live-переключения учебных определений.

### Настоящий браузер

Production build через `pnpm preview --host 127.0.0.1 --port 4173 --strictPort`,
URL `http://127.0.0.1:4173/fast-api-slow-ui/`, встроенный Chromium с UA
`Chrome/158.0.0.0`, Windows NT 10.0, видимая для API страница.
Размеры viewport: **1440×1000**, **768×1000**, **390×844**.
Из-за вертикального scrollbar document clientWidth составлял 1425/753/375 px.
Benchmark выполнялся при 1440×1000, контейнер **870.67×360 px**.
CPU/network throttling, оборудование, DPR/zoom не фиксировались как контролируемый
публикационный протокол. Локальная сборка без VITE_APP_VERSION честно показывает
Unavailable; ревизия известна из Git. CI подставляет github.sha.

| Проверка                                     | Фактический результат                                                                                                                        |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 5 маршрутов × EN/RU × 3 размера              | Все 30 сочетаний открылись, заголовки и `html.lang` соответствовали выбранной локали; document scrollWidth равен clientWidth                 |
| Baseline, Pagination, Virtualization × EN/RU | Все 6 ручных запусков успешны, строки 5000/30/13, высота 40 px                                                                               |
| Пагинация EN/RU                              | Последняя страница 20 строк, ID 6000 доступна                                                                                                |
| Виртуальная таблица                          | Первая/последняя записи, Home/End, распорки, resize в конце, мобильный RU, Reset и повторный запуск проверены                                |
| Benchmark RU                                 | 18/18, по 5 измеряемых результатов; rAF 0/5, 5/5, 5/5; относительное сравнение N/A                                                           |
| Benchmark EN                                 | 18/18; та же корректная политика доступности и N/A; завершение повторно считано из DOM после timeout инструмента ожидания                    |
| Lock / отмена                                | EN/RU disabled при активных сериях; Cancel и resize удаляют активную таблицу, разблокируют язык, не заменяют предыдущую полную серию         |
| Ручной resize / retry                        | До DOM Ready отмена с причиной и 0 строк, retry успешен; resize после завершения не меняет сохранённые условия                               |
| Язык после измерений                         | Числовые значения переформатированы, идентификатор ручного запуска сохранён; measurement locale RU осталась RU после смены отображения на EN |
| Сохранение языка                             | RU восстановился после reload                                                                                                                |
| Help и сообщения                             | RU-tooltip DOM/DOM Ready доступен с клавиатуры, сообщения resize/cancel переведены; FIN-01 отдельно воспроизведён на How it works            |
| Console                                      | captured error/warn: **0** во всех прочитанных логах этой проверки                                                                           |

Чтение DOM инструментом во время тяжёлого Baseline иногда превышало его timeout.
Последующее чтение подтвердило 5000 строк и успешные результаты; timeout инструмента
не выдаётся за ошибку приложения и не используется как показатель скорости.
Viewport override после проверки сброшен. Браузерные длительности не предлагаются
как итоговые числа статьи.

### Документация и официальные источники

Проверены README EN/RU, measurement-methodology.md, historical technical-audit.md,
aud-01-validation.md, localization-validation.md и How it works. Исторические
числа до v2 не считаются текущим доказательством; старая запись об отсутствии
локализации в отчёте Task 10.2 относится к его историческому состоянию.
Описание static JSON правильно ограничено исследованием клиента, не Backend.

Тексты и код сопоставлены с официальными источниками, просмотренными в день аудита:

- [Vue nextTick](https://vuejs.org/api/general.html#nexttick): ожидание flush DOM,
  без гарантии Paint; это соответствует границе DOM Ready лаборатории.
- [MDN takeRecords](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver/takeRecords):
  выгрузка очереди observer не доказывает полноту будущих доставок.
- [W3C Long Tasks API](https://www.w3.org/TR/longtasks-1/): определения задач и их
  длительности; выбор лабораторного окна — собственная политика, не гарантия API.
  На дату проверки документ помечен Discontinued Draft, поэтому универсальная
  поддержка или статус W3C Recommendation здесь не заявляются.
- [web.dev rendering performance](https://web.dev/articles/rendering-performance):
  JavaScript, Style, Layout, Paint и Composite — разные этапы; nextTick/rAF
  не заменяют их профилирование.
- [Chrome DevTools Performance](https://developer.chrome.com/docs/devtools/performance/reference/):
  Main, Call Tree и Bottom-up позволяют проверять затраты независимо от UI-метрик.

### CI, Pages и проверка публикации

Base path `/fast-api-slow-ui/`, hash history и BASE_URL loader согласованы:
[vite.config.ts:6](../../vite.config.ts#L6),
[router/index.ts:8](../../src/router/index.ts#L8),
[orders.ts:8](../../src/api/orders.ts#L8).
Все **17 файлов** production dist, включая HTML, основной и ленивые JS/CSS,
favicon, семь локальных woff2 и orders.json, ответили HTTP 200 через preview.
Проверка из sandbox сначала не получила доступ к сокету; после разрешённого
сетевого запуска все 17 запросов успешны. Это не было 17 ошибками приложения.

CI устанавливает frozen lockfile, pnpm из packageManager, Node 22.22.3, выполняет
все обязательные проверки и build; deploy зависит от verify. Actions закреплены
полными SHA, checkout не сохраняет credentials. Глобально contents: read;
pages: write/id-token: write даны только deploy job. Публикуется только dist.
PR и feature-ветки не публикуются, deployment serialization включена:
[ci-pages.yml:15](../../.github/workflows/ci-pages.yml#L15),
[ci-pages.yml:77](../../.github/workflows/ci-pages.yml#L77).

**Фактический gate:** `ready: false`, `blockingFindings: []`, ссылка на прежний
technical-audit. Автоматические push-деплои пропускаются. Существует отдельный
явный manual demo override на dev с `publish_demo: true`, только после успешного
verify и при пустом списке blockers. Поэтому `ready: false` нельзя описывать как
безусловный запрет любого ручного demo:
[release-readiness.json:2](../../.github/release-readiness.json#L2),
[check-release-readiness.mjs:9](../../scripts/check-release-readiness.mjs#L9),
[ci-pages.yml:64](../../.github/workflows/ci-pages.yml#L64).
Gate не обновлялся даже после обнаружения FIN-01: требование аудита запрещает
менять конфигурацию. Перед следующей публикацией следует учесть этот отчёт.

Read-only GitHub API подтвердил default branch dev, Pages build_type workflow,
status built, environment github-pages допускает dev и gh-pages. Сам workflow
дополнительно ограничен dev. Текущие известные успешные runs:
[push CI 47338081464](https://github.com/webdevmurad/fast-api-slow-ui/actions/runs/47338081464)
и [manual demo 47338394317](https://github.com/webdevmurad/fast-api-slow-ui/actions/runs/47338394317),
оба на `336d783`. Успех demo не означает утверждение финального релиза.
В этом аудите workflow не запускался и Pages не обновлялись.

В tracked files не обнаружены node_modules/dist, env/key/pem/log артефакты.
Поиск распространённых token/private-key patterns в src/public/scripts/.github/docs
не дал совпадений; синтетический dataset не содержит заявленных реальных клиентов.
Это ограниченная проверка текущего дерева, не полный secret scan истории или
security-аудит зависимостей. package.json/lockfile не менялись; установленные
зависимости успешно прошли проверки и сборку.

## Remaining Limitations

1. **Confirmed P2:** FIN-01 требует исправления и целевой регрессии перед заявлением
   о полном EN/RU финальном релизе. Это единственный новый подтверждённый дефект
   приложения в данном аудите.
2. **Methodological limitation / AUD-04:** нет независимой DevTools-трассы и экспорта
   raw Resource Timing/Long Tasks для сопоставления runId, границ и доставки.
   Настоящее backgrounding страницы и частичный rAF 1–4/5 в этом браузерном сеансе
   не воспроизводились; соответствующие mock-тесты не заменяют такую проверку.
3. **Methodological limitation:** rAF — кадровый ориентир с условной доступностью;
   Long Tasks — ограниченный набор наблюдаемых полных задач, включая постороннюю
   работу, не TBT. Ограниченная доставка не является гарантией полноты API.
4. **Methodological limitation:** проведён функциональный аудит одной Chromium-среды,
   не матрица реальных устройств/браузеров, не память/плавность прокрутки/Backend
   benchmark. Числа зависят от CPU, сети, GC/JIT, zoom/DPR, инструментов и нагрузки.
5. **Recommendation P3:** перед формальным релизом согласовать version/tag:
   [package.json:4](../../package.json#L4) пока 0.0.0, хотя задание называет 1.0.0.
   `private: true` у веб-приложения само по себе не мешает Pages.
   Лицензия пока не выбрана, это уже явно указано в README; не назначать MIT за
   владельца. Синхронизация RU-инструкции demo описана в FIN-02.
6. **Ограничение среды сопровождения:** локальный Git имеет глобальный
   `http.sslVerify=false`, credential helper выводит соответствующее предупреждение.
   Это не настройка репозитория и не дефект SPA/CI. Конфигурация пользователя не
   менялась; для отправки отчёта следует использовать проверку TLS конкретного
   вызова. Отдельно рекомендуется владельцу проверить причину глобальной настройки.

## Release Readiness

| Объект оценки                                       | Статус             | Основание и следующий шаг                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Финальный публичный релиз приложения с полным EN/RU | **Requires fixes** | Исправить FIN-01 и проверить live-переключение двух описаний EN → RU → EN. Остальные проверенные функциональные сценарии успешны, регрессии AUD-01/02/03 не обнаружены. Это небольшой P2, а не утверждение о критической недостоверности измерений.                                                                                                             |
| Числовые результаты для технической статьи          | **Requires fixes** | Выполнить независимый протокол на фиксированной production-ревизии, локали и условиях, сохранить trace/raw entries, проверить attribution/boundaries/доставку и документировать ограничения. Здесь «fixes» означает восполнение валидации, а не обязательный рефакторинг приложения. Старые числа до v2 и текущие smoke-числа не публиковать как окончательные. |

Отсутствие трассы не повышает FIN-01 до P0/P1 и само по себе не блокирует работу
учебного demo. Публичный demo уже существует; данный отчёт не отзывает его и не
разрешает новый deployment. Автоматическая публикация остаётся выключенной.
После исправления FIN-01 достаточно целевой проверки локализации и штатных checks;
для статьи нужен отдельный воспроизводимый profiling pass. Решение владельца
о release gate и публикации остаётся отдельным действием.
