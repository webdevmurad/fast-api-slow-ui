# Технический аудит Fast API, Slow UI

> **Обновление Task 10.2:** AUD-01 исправлен и проверен в ветке
> `fix/aud-01-long-task-comparability` от `eb6dc49`. Подтверждение и текущие
> ограничения — в [отчёте валидации](aud-01-validation.md). Основной текст ниже
> сохраняет исторические находки и измерения ревизии Task 10.1; прежние числовые
> результаты нельзя использовать как актуальные данные для итоговой статьи.

Дата: 4 декабря 2026 года. Задача: Task 10.1 — Technical audit and benchmark validation.

- Проверенная ревизия: `0d252d28f4febf9b3ef0962a938ee06e6e308d55` (`dev` после Task 09).
- Ветка аудита: `audit/benchmark-validation`, создана от актуальной `dev`.
- Режим: чтение исходников, существующие проверки, production-сборка и браузерная проверка. Единственный создаваемый файл — этот отчёт. Исправления, обновления зависимостей, коммит и публикация не выполнялись.
- Приоритеты: P0 — недостоверность эксперимента в целом; P1 — существенная проблема; P2 — локальная проблема/ограничение; P3 — необязательное улучшение.
- Статусы Findings относятся к указанному факту, а не автоматически ко всем возможным последствиям: Confirmed, Requires browser verification, Methodological limitation, Recommendation.

## Executive Summary

Проект пригоден как основа учебной лаборатории. Искусственного замедления Baseline, разных источников данных, скрытых дополнительных запросов при навигации по данным, подмены `null` нулями или арифметической ошибки медианы не обнаружено. Создание 5 000 строк, работа пагинации и геометрия виртуальной таблицы подтверждены в настоящем браузере. Все 148 существующих тестов и остальные обязательные проверки прошли.

**Release Readiness: Requires fixes.** Причина — подтверждённая несопоставимость семантических концов окна Long Tasks, когда rAF-ориентир доступен не всем стратегиям, при одновременном показе сравнительных процентов для этих длительностей (AUD-01). Это ограничивает допустимые выводы будущей статьи, но **не доказывает ошибочность Network, JSON Parsing, DOM Update или Time to DOM Ready**. P0 не обнаружено.

Публично формулировать вывод «приложение стало во столько-то раз быстрее» по этим данным нельзя. Допустимая область — конкретный измеренный интервал первоначального обновления DOM при зафиксированных условиях. Точное появление пикселей, полная производительность прокрутки, память и backend не измеряются. Эти ограничения в основном уже корректно изложены в README и How it works.

Браузерная серия ниже — предварительная функциональная проверка под автоматизацией. Не снята независимая трасса DevTools с raw Resource Timing, User Timing и доставкой Long Tasks; реальный переход документа в `hidden` средствами текущего браузерного инструмента воспроизвести не удалось. Эти пробелы не скрыты за результатами mock-тестов.

## Findings

### AUD-01 — Long Tasks сравниваются до разных семантических границ

- **Priority:** P1.
- **Status:** Resolved in Task 10.2 working branch; originally Confirmed.
- **Category:** Benchmark methodology / experiment fairness.
- **File and line:** [useExperimentPerformance.ts:106](../../src/composables/useExperimentPerformance.ts#L106), [performance.ts:132](../../src/utils/performance.ts#L132), [ComparisonResults.vue:43](../../src/components/comparison/ComparisonResults.vue#L43), [ComparisonResults.vue:205](../../src/components/comparison/ComparisonResults.vue#L205).
- **Description:** Конец фильтра Long Tasks выбирается как `renderOpportunity ?? domReady`. Если rAF-ориентир недоступен у Baseline, но доступен у Pagination/Virtualization, сравниваются окна «до DOM Ready» и «до второго rAF». Последнее может включать другую фазу браузерной работы. UI всё равно рассчитывает относительные показатели для Total Long Task Duration и Longest Task Duration как для сопоставимых временных метрик.
- **Evidence:** В контрольной серии Baseline имел `Estimated Render Opportunity: N/A, 0/5`, остальные стратегии — `5/5`. При этом все Long Task metrics имели `5/5`. Медианы Total Long Task Duration были `317 / 0 / 0 ms`, и UI показывал `100.0% reduction` для оптимизированных стратегий. Ветка fallback однозначно следует из кода и соответствует текущему README; проблема не в реализации фильтра, а в значении межстратегического сравнения таких окон. Raw entries, позволяющие приписать конкретный пропущенный task именно Layout/Paint, не исследованы — такой причинный вывод здесь не делается.
- **Impact:** Процент нельзя интерпретировать как сокращение работы на одном и том же участке response-to-frame. В особенности нельзя делать по нему вывод о всей блокировке главного потока или TBT. Более поздние задачи Baseline могут не входить в выбранное окно, хотя аналогичная фаза включена у другой стратегии.
- **Reproduction steps:** Запустить production-preview, оставить вкладку видимой, выполнить Benchmark при фиксированных размерах; сопоставить доступность rAF-ориентира и относительные Long Task values. Таймауты зависят от машины: нужен случай, когда хотя бы у сравниваемых запусков различаются типы конца окна. Дополнительно проследить вызов `collector.finish` в исходнике.
- **Recommended fix:** Отдельно согласовать единый конец окна Long Tasks для всех сравниваемых запусков либо маркировать тип границы и запрещать относительное сравнение несовместимых окон. Минимальный защитный вариант — N/A для такого сравнения без подмены самих зарегистрированных значений. Не устранять bounded timeout вслепую. Дополнить документацию ограничением сравнительных процентов.
- **Relevant official source:** [W3C Long Tasks](https://www.w3.org/TR/longtasks-1/), [MDN requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame). Выбор окна — политика лаборатории, а не гарантия этих API.

### AUD-02 — Доступные rAF-оценки образуют условную выборку

- **Priority:** P2.
- **Status:** Methodological limitation.
- **Category:** Statistics / frame scheduling.
- **File and line:** [performance.ts:130](../../src/utils/performance.ts#L130), [performance.ts:172](../../src/utils/performance.ts#L172), [statistics.ts:7](../../src/utils/statistics.ts#L7), [ComparisonResults.vue:197](../../src/components/comparison/ComparisonResults.vue#L197).
- **Description:** Ожидание двух rAF ограничено 250 ms после запуска оценки, то есть после DOM Ready, а не после fetch start. Поздние callback дают `null`; статистика корректно исключает `null`. Но при частичной доступности медиана характеризует только успешно полученные оценки. Пропуски по дедлайну могут зависеть от тяжести работы, а не быть случайными.
- **Evidence:** Наблюдалась систематическая недоступность Baseline `0/5` при доступности других стратегий `5/5`. UI честно показал N/A и не вычислял speedup для rAF относительно отсутствующего Baseline — это правильное поведение. Конкретный случай частичной выборки `1–4/5` в этой контрольной серии не наблюдался; риск условной медианы следует из правила отсечения.
- **Impact:** Нельзя выдавать медиану, например, `2/5` за медиану всех пяти frame opportunities. Сам по себе DOM Update больше 250 ms не является причиной отсечения: отсчёт дедлайна начинается позже. Без трассы нельзя автоматически приписать отсутствие оценки Paint или Layout.
- **Reproduction steps:** Проверить таймаут и вторую rAF-проверку времени в helper; затем провести серию с переменной нагрузкой и исследовать доступность и причины пропусков. Искусственную нагрузку в исходный код для этого добавлять не требуется.
- **Recommended fix:** В методологии явно описать зависимые от нагрузки пропуски; для публикационных относительных оценок требовать полную доступность или отдельно анализировать пропуски. При будущей доработке можно сохранять причину N/A. Дедлайн как защита интерфейса сам по себе полезен.
- **Relevant official source:** [MDN requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame), [W3C High Resolution Time](https://www.w3.org/TR/hr-time-3/).

### AUD-03 — Для ручного запуска записываются только начальные условия

- **Priority:** P2.
- **Status:** Requires browser verification.
- **Category:** Latest results / conditions metadata.
- **File and line:** [useExperimentPerformance.ts:69](../../src/composables/useExperimentPerformance.ts#L69), [useExperimentPerformance.ts:134](../../src/composables/useExperimentPerformance.ts#L134), [useExperimentResults.ts:24](../../src/composables/useExperimentResults.ts#L24). Для сравнения: guards автоматического режима — [useBenchmark.ts:53](../../src/composables/useBenchmark.ts#L53).
- **Description:** У ручного запуска нет аналогичного Benchmark контроля неизменности viewport/container на протяжении измерения. В Comparison сохраняется начальный snapshot. Если геометрия меняется именно внутри измеряемого интервала, совпадение начальных условий ещё не доказывает сопоставимость результатов.
- **Evidence:** Отсутствие повторной проверки подтверждено кодом. В браузере ручной Virtualization запуск оставался `aria-busy=true` при изменении viewport с `390×844` на `768×1000`; после завершения сохранены условия `390×844` и ширина `333.33 px`, тогда как текущая ширина wrapper стала `687.33 px`. Однако 13 строк уже существовали до resize: busy включает финализацию, исключённую из DOM-метрик. Поэтому этот опыт **не доказывает**, что resize испортил конкретный DOM Update или Time to DOM Ready. Для такого утверждения нужна привязка resize к raw timestamps до DOM Ready/rAF.
- **Impact:** Возможен ложный вывод о сопоставимости Latest results при изменении условий во время действительного интервала. Результаты автоматической серии защищены отдельными guards; это замечание нельзя переносить на них без проверки.
- **Reproduction steps:** В обычном Chrome задержать ответ средствами Network throttling либо поставить breakpoint до присваивания orders; начать ручной запуск при одном viewport, изменить размер до DOM Ready, завершить и проверить metadata/трассу. Повторить с контрольным запуском при неизменных размерах.
- **Recommended fix:** Сначала подтвердить временную привязку. Если сценарий подтверждён, помечать такой ручной результат изменившим условия либо применять согласованную политику отмены. Не объявлять уже измеренный результат ошибочным только из-за resize после его границ.
- **Relevant official source:** [Vue nextTick](https://vuejs.org/api/general.html#nexttick), [Chrome Performance reference](https://developer.chrome.com/docs/devtools/performance/reference/).

### AUD-04 — Контракты mock-тестов не заменяют интеграционную проверку Browser APIs

- **Priority:** P2.
- **Status:** Recommendation.
- **Category:** Automated testing / publication evidence.
- **File and line:** [benchmark.test.ts:10](../../tests/benchmark.test.ts#L10), [performance.test.ts:38](../../tests/performance.test.ts#L38), [virtualization.test.ts:77](../../tests/virtualization.test.ts#L77), [mock-orders.ts:25](../../tests/helpers/mock-orders.ts#L25).
- **Description:** Арифметика, lifecycle и cancellation покрыты содержательно, но scheduler, rAF, observer delivery и геометрия подменены. Benchmark unit suite использует fake handles; отдельный компонентный тест проверяет реальный mount и отмену, но не полный production-прогон с raw entries.
- **Evidence:** В helper rendering-тестов rAF и PerformanceObserver выключены, высоты в virtualization suite задаются через spies. Контрольная браузерная серия подтвердила структуру/результаты UI, но у текущего инструмента нет доступа к raw performance entries или trace. В тестах нет проверки смешанных окон из AUD-01. Это пробел в доказательствах, а не обвинение тестов в измерении скорости через jsdom: они явно этого не делают.
- **Impact:** Зелёная suite не гарантирует корректную привязку timestamps к фактическому жизненному циклу browser rendering или полноту observer notifications. Пограничные races могут остаться незамеченными.
- **Reproduction steps:** Сопоставить тестовые stubs с настоящим Benchmark и перечнем непроверенных браузерных условий ниже.
- **Recommended fix:** Перед количественной публикацией добавить проверку production-прогона: одно соответствие request→Resource Timing→UI, реальные marks/measures с границами DOM, initial virtual range, смешанная доступность rAF, отмена во время fetch/rAF/observer-finalization и реальное скрытие вкладки. Проверять порядок/состояние/принадлежность записей, без требований «должно уложиться в X ms». Сначала можно выполнить это документированным ручным протоколом; новая зависимость не обязательна.
- **Relevant official source:** [MDN takeRecords](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver/takeRecords), [W3C User Timing](https://www.w3.org/TR/user-timing/), [Chrome Performance reference](https://developer.chrome.com/docs/devtools/performance/reference/).

### AUD-05 — Сохранённая серия не идентифицирует сборку по умолчанию

- **Priority:** P3.
- **Status:** Recommendation.
- **Category:** Reproducibility / metadata.
- **File and line:** [useExperimentResults.ts:21](../../src/composables/useExperimentResults.ts#L21), [ExperimentConditions.vue:31](../../src/components/comparison/ExperimentConditions.vue#L31).
- **Description:** Версия берётся из опциональной `VITE_APP_VERSION`; в проверенной сборке показано `Unavailable`. Дата и user agent полезны, но не связывают перенесённые в статью числа с конкретным исходным кодом.
- **Evidence:** В Experiment conditions реальной серии: `App version: Unavailable`. В этом отчёте проблема воспроизводимости частично компенсирована точным SHA исходников и dataset hash, но UI series самостоятельно их не содержит.
- **Impact:** После будущих изменений сложнее воспроизвести старую иллюстрацию или установить её ревизию. Это не ошибка арифметики текущей серии.
- **Reproduction steps:** Собрать проект без `VITE_APP_VERSION`, выполнить Benchmark, открыть Experiment conditions.
- **Recommended fix:** Для публикационных сборок передавать существующий `VITE_APP_VERSION`, например SHA коммита, и отдельно фиксировать dataset hash/окружение в протоколе исследования. Не заявлять, что это автоматически контролирует CPU, GC или thermal throttling.
- **Relevant official source:** Не требуется: это рекомендация по воспроизводимости конкретного проекта, не требование Browser API.

## Benchmark Validity

### Оценка каждой метрики

| Метрика                      | Оценка границ и интерпретации                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Network Duration             | По коду корректно выбирается единственная entry с абсолютным URL, `initiatorType=fetch`, началом и responseEnd внутри текущего запроса/body read. Старые entry не выбираются просто как «последние». При отсутствии/неоднозначности — null. В UI видны ненулевые значения и правильный decoded size; raw entry в браузере напрямую не выгружена. Это не backend processing time. |
| Fetch & Body Read            | `performance.now()` непосредственно перед fetch и после `response.text()`. JSON.parse снаружи. Network перекрывается с этим интервалом, а не прибавляется перед ним.                                                                                                                                                                                                             |
| JSON Parsing                 | Отдельные вызовы now непосредственно вокруг JSON.parse; callback и разрешение URL происходят после. Все стратегии используют один loader.                                                                                                                                                                                                                                        |
| DOM Update                   | Начало до `bindings.apply`, конец после nextTick и дополнительной virtual readiness. В ручном режиме входят и связанные обновления счётчиков оболочки. Виртуальная инициализация размеров — необходимая часть алгоритма, не искусственная нагрузка. Метрика не является чистым Vue CPU time.                                                                                     |
| Time to DOM Ready            | Непосредственная разность `domReady − fetchStart`, а не сумма этапов/медиан. Старый DOM удалён до fetch. Эта граница не включает поздний Paint; pending браузерная работа вообще не обязана совпадать с границами JS-интервала.                                                                                                                                                  |
| Estimated Render Opportunity | Два rAF после DOM, bounded wait и cleanup реализованы. Приблизительный характер указан корректно. Ограничение выборки — AUD-02; пиксели/точный Paint не подтверждает.                                                                                                                                                                                                            |
| Received Records             | Длина полного массива; во всех контрольных завершённых запусках 5 000.                                                                                                                                                                                                                                                                                                           |
| Rendered Rows                | Сохранённый initial count. Baseline 5 000, Pagination 30, Virtualization 13 совпали с DOM при проверке. После навигации текущий count менялся отдельно. Это строки данных, не все DOM nodes.                                                                                                                                                                                     |
| Long Task Count              | Проверяется supportedEntryTypes, observer включён до запроса. Фильтрация >=50 ms и пересечение окна по коду корректны. Сравнение окон разных типов — AUD-01. Ноль не доказывает полную отзывчивость.                                                                                                                                                                             |
| Total Long Task Duration     | Складываются целые длительности пересекающихся задач, не только участок внутри окна. Это документировано и не TBT; сумма может включать работу до начала/после конца окна. Относительные сравнения ограничены AUD-01.                                                                                                                                                            |
| Longest Task Duration        | Максимум среди тех же задач; наследует выбор окна/полные длительности и ограничения атрибуции.                                                                                                                                                                                                                                                                                   |

Async observer finalization использует takeRecords до и после отдельного grace period 100 ms. Это разумная bounded стратегия, а не гарантия получения всех будущих уведомлений. Недоступность не подменяется нулём. Даже при правильном коде итогов observer API недостаточно для точной атрибуции затрат Vue/Style/Layout/Paint.

Полная длительность задачи, начавшейся до fetch start и закончившейся после, по текущей политике учитывается целиком. Следовательно, в ручном rerun Long Task может захватить предшествующую подготовку в том же task. Это не опровергает исключение удаления DOM из Time to DOM Ready: у этих метрик разные правила. В ручных Baseline опытах наблюдались totals 459 ms, затем 850 ms при rerun, но без raw trace нельзя приписать разницу именно удалению старых строк или GC.

### User Timing и timeline

В [performance.ts:178](../../src/utils/performance.ts#L178) names включают strategy/runId; счётчик исключает совпадения в текущем документе. Marks регистрируются с сохранённым startTime; это допустимый User Timing подход. Measures используют числовые границы. Удаляются точные собственные имена старых групп, сохраняются последние 20 запусков; глобальной очистки чужих marks/resource entries нет.

CSS timeline использует offsets от experimentStart и фактические stage durations, сохраняет промежутки. Network не добавляется как независимый последовательный этап. Ошибок арифметики не обнаружено. Прямой показ marks/measures в DevTools этого браузерного сеанса не проверен, поэтому это вывод по коду/тестам, а не подтверждённый trace.

### Сопоставимость и статистика

- Dataset, native Fetch, `cache: no-store`, text→JSON.parse, normal reactive ref, USD formatter, HTML ячеек и fixed row styles общие. Дополнительных sort/filter или намеренно тяжёлых операций у Baseline нет.
- Pagination вычисляет slice; Virtualization вычисляет range и измеряет usable height. Эти различия необходимы алгоритмам и не являются ошибкой fairness. Синхронное чтение размеров для инициализации Virtualization учитывается в её DOM Update; поздние браузерные фазы Baseline этим интервалом не измеряются. Поэтому по нему нельзя объявлять победителя всего rendering pipeline.
- Benchmark монтирует по одной существующей view, не скрытую упрощённую таблицу. В проверенном desktop-прогоне wrapper и фактический scrollport имели одинаковый border-box `870.67×360 px`. Таблица находилась в видимой области.
- Расписание: три warmup, затем BPV / PVB / VBP / BPV / PVB; всего 18. Await разрывает последовательность; warmup не сохраняется в итоговые пять samples на стратегию.
- Перед следующим запуском предыдущий run закончил финализацию, observer отключён, view reset/unmount и DOM removal ожидаются. Bounded frame opportunities до/между runs находятся вне таймингов следующего измерения. Принудительный GC отсутствует.
- Median считается по отсортированной копии конечных чисел; min/max/count корректны. Null исключаются, нули сохраняются, выбросы не выбрасываются, отрицательное улучшение остаётся видимым. Raw values не округляются до статистики. Деление на ноль защищено. Не найдена сумма медиан для получения общего времени или смешивание partial series с завершённой.
- Manual и Benchmark не следует объединять в одну выборку: ручная оболочка содержит карточки/счётчики, Benchmark их скрывает и дополнительно предоставляет браузеру кадры между runs. Это уже описано в README; в ручном Baseline опыте таблица также находилась ниже видимой области. Current viewport dimensions сами по себе не описывают её видимость.
- No-store не очищает DNS/TLS/connection/server/CDN state. JIT, GC, scheduling, процессы системы и thermal throttling не контролируются полностью. Чередование уменьшает зависимость от порядка, но не создаёт независимые измерения и не доказывает значимость пяти samples.

## Verification Results

### Автоматические проверки

| Проверка             | Результат                                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| `pnpm typecheck`     | Passed                                                                                                          |
| `pnpm lint`          | Passed                                                                                                          |
| `pnpm format:check`  | Passed до создания отчёта; сам отчёт дополнительно проверен форматтером                                         |
| `pnpm test:run`      | Passed: 148 tests, 16 files                                                                                     |
| `pnpm build`         | Passed, включая повторный typecheck; production bundle сформирован                                              |
| Dataset regeneration | Existing test запускает реальный CLI дважды в temp-dir, сравнивает байты друг с другом и с tracked JSON; Passed |

Среда CLI: Node.js `v22.22.3`, pnpm `9.7.1`; установлены Vue `3.5.47`, Vue Router `5.6.1`, Vite `8.4.1`, TypeScript `6.0.3`, Vitest `5.1.2`. Зависимости не устанавливались/не обновлялись. Время выполнения unit suite не использовалось как browser benchmark.

Dataset: **693 640 байт**, SHA-256 `d300dc76912c2cc48aa48e9704e16fcc5ef89fbdc6dbdcacaa01073e54084bf1`. Проверены 5 000 уникальных последовательных id `1001–6000`, поля Order, конечные положительные суммы с точностью до центов, все три статуса. Seeded LCG не использует Math.random. Ни одна view не импортирует JSON в runtime bundle.

### Браузер: функциональность и геометрия

Использован production-preview `http://127.0.0.1:4173/fast-api-slow-ui/`, нативный браузерный движок IAB. По user agent: Windows NT 10.0, Chrome `158.0.0.0`. Во время числового контрольного прогона document.visibilityState был visible; физические CPU, дисплей/refresh rate и thermal state не зафиксированы.

| Область                            | Наблюдение                                                                                                                                                                                                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes                             | `/` перенаправил на `/baseline`; Baseline, Pagination, Virtualization, Comparison и How it works открылись                                                                                                                                                                |
| Baseline                           | 5 000 tbody data rows, 25 000 td; первая/последняя записи 1001/6000; выборочные высоты первой, средней и последней строк — 40 px                                                                                                                                          |
| Rerun / Reset                      | Rerun завершился с новым runId и 5 000 строками; Reset дал 0 строк, Current rows 0 и шесть Not measured                                                                                                                                                                   |
| Pagination                         | 30 строк на первой странице; 167 страниц; на последней 20 строк, id 5981–6000, диапазон записей 4981–5000; initial count 30 сохранился при current count 20                                                                                                               |
| Virtualization initial             | 13 data rows + 2 aria-hidden spacers; каждая проверенная data row 40 px; header 40 px, scrollport 360 px; spacers 0 и 199 480 px; table height 200 040 px вместе с header                                                                                                 |
| Virtualization end                 | После завершения клавиатурной прокрутки scrollTop 199 680, 13 data rows, последняя запись 6000, last aria-rowindex 5001, spacers 199 480 и 0 px                                                                                                                           |
| Virtualization partial/fast scroll | Наблюдались 19 data rows при дробном scrollTop; spacer + rows×40 + spacer сохраняли 200 000 px; snapshot initial 13 не менялся                                                                                                                                            |
| Mobile geometry                    | При viewport 390 px actual clientHeight scrollport 345 px из-за horizontal scrollbar; header 40 px, data rows 40 px, initial count 13. Учёт scrollbar в helper необходим и работает                                                                                       |
| Benchmark                          | Контрольная серия дошла до 18/18; у каждой стратегии пять measured values; во время активной проверки одна orders-table, после завершения ни одной                                                                                                                        |
| Cancellation                       | Подтверждена кнопкой через Enter и при resize 1440→768: cancelled, активная таблица удалена, предыдущая серия сохранена. Навигация с keyboard activation убирает runner                                                                                                   |
| Latest results                     | Initial snapshots сохранялись после Reset, переходов и намеренной ошибки; разные начальные viewport вызывали warning                                                                                                                                                      |
| Network failure/retry              | Остановлен только собственный preview-процесс: Run показал Unable to load orders, 0 строк, Not measured, доступную кнопку retry. После возврата сервера повторный Run дал 5 000 строк; saved Baseline не был перезаписан ошибкой                                          |
| Adaptivity                         | Загруженные Baseline/Pagination проверены на ширинах 1440, 768, 390; Virtualization — desktop/mobile и изменение размеров; Comparison — desktop/tablet/mobile; guide — tablet/mobile, TOC keyboard focus. Page-wide overflow не найден, длинные таблицы скроллятся внутри |
| A11y                               | Native table headers/captions, labelled controls, text labels графиков, aria-rowcount 5001 и logical indices, hidden spacers; Enter/Space в TOC переводят фокус без изменения hash                                                                                        |
| Console                            | Полученные error/warn logs пусты, включая проверку после восстановления сети; отсутствие журналируемой ошибки не используется как доказательство отсутствия всех ошибок                                                                                                   |

Некоторые pointer-активации автоматизации при автопрокрутке/смене layout не приводили к ожидаемому действию; действие повторялось с keyboard activation и проверкой конечного состояния. Такие промежуточные события/таймауты инструмента не классифицированы как подтверждённые ошибки приложения. После resize проверялось установившееся состояние: немедленный read может ещё показывать старый viewport.

Контраст базовых токенов рассчитан по их sRGB-значениям: muted `#64748B` на surface `#FFFFFF` — 4.76:1; на background `#F8FAFC` — 4.55:1; primary text `#0F172A` на background — 17.06:1; primary `#2563EB` с белым — 5.17:1. Это проверка основных пар, не полный WCAG/assistive-technology аудит всех состояний.

### Предварительная числовая серия

Одна зафиксированная полная серия при viewport **1440×1000 px**, wrapper/scrollport border-box **870.67×360 px**, cache no-store; размеры серии и пять значений на стратегию подтверждены UI. Медиана и наблюдаемый Min–Max в ms, если не указано иначе. Позднейшие вспомогательные rerun/cancel-попытки не объединялись с этой таблицей.

| Метрика                  | Baseline               | Pagination          | Virtualization      |
| ------------------------ | ---------------------- | ------------------- | ------------------- |
| Received records         | 5 000                  | 5 000               | 5 000               |
| Network                  | 27.80 (25.60–29.80)    | 27.80 (24.90–33.90) | 27.30 (25.10–32.70) |
| Fetch & Body Read        | 29.60 (27.20–33.70)    | 30.00 (27.00–36.10) | 29.30 (27.70–35.00) |
| JSON parsing             | 3.50 (3.20–3.90)       | 3.50 (3.00–4.60)    | 3.80 (3.20–4.40)    |
| DOM update               | 314.30 (279.20–352.70) | 2.60 (2.50–3.80)    | 4.80 (4.60–5.40)    |
| Time to DOM Ready        | 346.60 (312.50–390.00) | 38.30 (32.60–44.40) | 39.10 (35.70–44.60) |
| Render opportunity ≈     | N/A, 0/5               | 62.10 (51.20–78.00) | 49.20 (47.00–68.00) |
| Initial rows             | 5 000                  | 30                  | 13                  |
| Long Task count          | 1 (1–1)                | 0 (0–0)             | 0 (0–1)             |
| Total Long Task duration | 317.00 (283.00–356.00) | 0.00 (0.00–0.00)    | 0.00 (0.00–57.00)   |
| Longest Task duration    | 317.00 (283.00–356.00) | 0.00 (0.00–0.00)    | 0.00 (0.00–57.00)   |

Для всех числовых строк доступность 5/5, кроме явно указанного Baseline rAF. Эти величины считаны из рабочего UI, а не из fixtures. Они не доказывают статистической значимости, независимости samples или реального времени появления пикселей. Long Task строки имеют ограничение AUD-01. Небольшие различия Network/JSON нельзя автоматически приписывать стратегии таблицы.

При отдельном успешном запросе в Measurement details наблюдались decodedBodySize `693 640`, encodedBodySize `68 658`, transferSize `68 958 bytes`. Это согласуется с размером dataset, но не заменяет прямой проверки конкретной Resource Timing entry.

### Архитектура, ресурсы и документация

- Разделение loader → lifecycle → timing helpers → presentation оправдано. Composables не превращены в универсальный фреймворк. Повторяющаяся view-разметка не создаёт подтверждённого искажения; глобальный рефакторинг ради предпочтений не нужен.
- Все три стратегии используют normal ref; общий `Intl.NumberFormat` создан на уровне модуля; строки — общая OrdersTable со стабильным key. Полные массивы не попадают в results store; JSON snapshots независимы от local reset.
- Range использует floor/ceil для частичных строк, clamp scrollTop и пятистрочный overscan. Usable height вычитает sticky header и scrollbar. Initial readiness ждёт дополнительный nextTick после post-flush измерения размеров. Начальный snapshot 13 совпал с фактическим DOM; преждевременного результата с пустым окном в проверенных условиях не наблюдалось.
- Cleanup request/observer/frame/timer/listener обоснован исходником и поведенческими tests, подтверждён результатом reset/cancel/navigation в UI. У виртуализации нет постоянного rAF loop. Отсутствие накопления detached nodes не проверено heap snapshot; это не равнозначно доказанной утечке.
- Все заявленные прямые runtime dependencies имеют использования: Vue/Router, Inter, Lucide, Reka, VueUse, cn, class-variance-authority, tw-animate-css. Не обнаружена целиком неиспользуемая dependency. Это не отдельный security/license audit транзитивного дерева.
- README и How it works корректно разделяют reactivity, scheduler, virtual nodes/key и DOM patch; key не назван механизмом dependency tracking. Они не гарантируют Paint через nextTick/rAF и не приписывают весь pipeline main thread. Parameters, source extracts, Page 167 и формулы соответствуют коду.
- Тексты честно указывают static JSON, полный dataset у всех стратегий, fixed-height virtualization, отсутствие memory/scrolling benchmark, JIT/GC/network limits и отсутствие значимости пяти samples. Гипотетический пример 100/1 500 ms явно помечен. Описание fallback Long Tasks точно отражает код, но его последствие для относительных сравнений нужно пояснить отдельно (AUD-01), как и отсечение rAF-выборки (AUD-02).

## Recommended Fix Plan

1. **До количественной публикации — AUD-01.** Согласовать общую семантическую границу Long Tasks либо отключить relative comparison при разных типах окончания. Сохранить distinction null/zero и bounded cancellation. Повторить production-серию и проверить смешанный availability case.
2. **Документировать AUD-02.** Объяснить условную выборку при rAF deadline; не публиковать частичную rAF-медиану как медиану всей серии. Не превращать double rAF в Paint metric.
3. **Завершить browser evidence — AUD-04.** В обычном Chrome снять trace с marks/measures и raw resource/longtask entries; воспроизвести реальное backgrounding, проверку текущего запроса и финализацию observer. Зафиксировать результаты, не вводя аппаратно-зависимые пороги unit-тестов.
4. **Исследовать AUD-03.** Контролируемо изменить viewport до завершения фактического измерения ручного запуска. Если риск реализуется — добавить политику маркировки/отмены изменённых условий отдельной задачей.
5. **Для воспроизводимой статьи — AUD-05.** Указать SHA через существующую переменную версии, сохранить dataset hash и контролируемые условия/настройки профилирования. Провести отдельный протокол финальных измерений после согласованных исправлений.

В рамках этого аудита ни один пункт исправления не реализован.

## Limitations

1. Браузерные API текущего инструмента дают DOM/UI, логи и viewport controls, но не raw performance entries/DevTools trace. Resource Timing проверен по коду, тестам и показателям интерфейса; прямое соответствие записи и сетевого запроса не инспектировалось. User Timing в Chrome DevTools напрямую не просматривался. Long Tasks подтверждены как значения UI, не как независимая полная трасса событий.
2. Открытие второй вкладки IAB оставило у исследуемого документа `visibilityState='visible'`. Поэтому реальное hidden/background поведение здесь не подтверждено; synthetic visibility tests прошли, а браузерная проба не считается их заменой.
3. HTTP 404/500, invalid JSON и повреждённый body stream покрыты mocks. В браузере воспроизведён сетевой отказ остановкой собственного preview-сервера и успешный retry после восстановления. Dataset/исходники для искусственных HTTP/JSON-ошибок не менялись.
4. Нет heap snapshots, полноценного memory/scroll benchmark, screen reader/axe-прогона, полного перебора high-DPI/zoom/refresh-rate/разных браузеров. Предложение таких проверок не означает, что соответствующие дефекты уже найдены.
5. Не контролировались CPU throttling, thermal state, GC и фоновые процессы. Автоматизация и DOM-наблюдение сами могут добавлять нагрузку. Внешний GitHub Pages CDN и реальный deployment не проверялись: локально подтверждены base URL и hash routes; публикация запрещена заданием.
6. Политика takeRecords + 100 ms не является API-гарантией полноты будущей доставки. Полные длительности пересекающихся tasks могут включать часть работы вне выбранного интервала; resource buffer может исчерпаться, точность timestamps ограничена браузером. Это методологические границы, не автоматически ошибки арифметики.

### Использованные официальные источники

Проверены 4 декабря 2026 года; выводы о конкретном приложении основаны на указанной ревизии, а не только на общих руководствах.

- [Vue — nextTick](https://vuejs.org/api/general.html#nexttick): граница DOM flush, а не Paint.
- [Vue — Reactivity in Depth](https://vuejs.org/guide/extras/reactivity-in-depth.html) и [Rendering Mechanism](https://vuejs.org/guide/extras/rendering-mechanism.html): эффекты, virtual nodes и patch.
- [W3C Resource Timing](https://www.w3.org/TR/resource-timing/): семантика resource entries и duration.
- [W3C High Resolution Time](https://www.w3.org/TR/hr-time-3/): clock origin/coarsening, ограничения малых разностей.
- [W3C User Timing](https://www.w3.org/TR/user-timing/): marks/measures с переданными timestamps. Текущий документ — draft, не гарантия одинаковой реализации во всех браузерах.
- [W3C Long Tasks](https://www.w3.org/TR/longtasks-1/): task intervals и threshold. На дату проверки публикация помечена Discontinued Draft; она не используется здесь как обещание универсальной поддержки API.
- [MDN supportedEntryTypes](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver/supportedEntryTypes_static) и [takeRecords](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver/takeRecords): feature detection и чтение накопленной очереди.
- [MDN requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame): расписание кадров и паузы в background.
- [web.dev — Rendering performance](https://web.dev/articles/rendering-performance): style/layout/paint/raster/composite и возможный пропуск стадий.
- [Chrome DevTools — Performance reference](https://developer.chrome.com/docs/devtools/performance/reference/): анализ tracks и различие профилировочных представлений.

## Release Readiness

**Task 10.2: AUD-01 resolved locally; review and release approval pending.**
Единые границы и правила v2, metadata, запрет несовместимых сравнений, частичные
rAF-серии и manual resize guards подтверждены регрессионными тестами и production
smoke-проверкой. См. [подтверждение](aud-01-validation.md). Публичный деплой не
включён; перед числовой публикацией остаётся независимая проверка timing evidence
(AUD-04) и фиксация условий. Остальные методологические ограничения сохраняются.

До этого отчёт и предварительную таблицу можно использовать для планирования исправлений и дальнейшей проверки, но не как доказательство общей скорости интерфейса, точного Paint или процентного сокращения всех Long Tasks на одинаковом участке pipeline.
