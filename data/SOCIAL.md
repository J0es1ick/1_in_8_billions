# Социальные показатели стран

Модуль хранит наблюдения World Development Indicators для 217 стран и территорий, присутствующих в атласе игры. Округление — до трёх знаков. В таблице указано число экономик с доступным наблюдением.

| Поле | Ряд и единицы | 1965 | 2024 |
| --- | --- | ---: | ---: |
| urban | [SP.URB.TOTL.IN.ZS](https://data.worldbank.org/indicator/SP.URB.TOTL.IN.ZS), доля городского населения, % | 217 | 217 |
| fertility | [SP.DYN.TFRT.IN](https://data.worldbank.org/indicator/SP.DYN.TFRT.IN), суммарный коэффициент рождаемости, детей на женщину | 216 | 217 |
| school | [SE.SEC.ENRR](https://data.worldbank.org/indicator/SE.SEC.ENRR), валовой охват средним образованием, % | 0 | 178 |
| under5 | [SH.DYN.MORT](https://data.worldbank.org/indicator/SH.DYN.MORT), смертность до пятилетия на 1 000 живорождённых | 142 | 196 |

`countrySocial(code, era)` принимает трёхбуквенный код WDI и эпоху `past`, `present` или `future`. Объект содержит четыре поля и вложенный объект `years` с годом каждого наблюдения. Будущее использует современный срез как основу для игровой модели. Пропуски обозначены `null`. Выбирается ближайший год от года среза минус пять лет до самого года среза включительно. Для современного показателя образования наблюдения лежат между 2019 и 2024 годами. Для остальных заполненных полей фактический год совпадает с годом среза.

Доля городского населения относится ко всем жителям. Использование этой доли для моделирования места рождения приближённо. Коэффициент рождаемости описывает страну и год. Распределение числа детей по семьям игра моделирует отдельно. Валовой охват школой учитывает учащихся всех возрастов и может превышать 100 %. Детская смертность в этой серии отражает совокупный риск за первые пять лет жизни. Исходные поставщики и методики расчёта доступны на страницах отдельных показателей.

## Воспроизведение

Команда `python tools/refresh-social.py` скачивает официальные CSV Всемирного банка и пересобирает модуль. Для неё нужны Python 3.9+, Node.js и доступ к API Всемирного банка. Для воспроизведения снимка из репозитория скачайте зафиксированные версии ниже, назовите каждый файл кодом WDI с расширением `.csv` и передайте их каталог в `python tools/refresh-social.py --source-dir DIRECTORY`.

Дата обновления исходных таблиц WDI — 13 июля 2026 года. Данные распространяются по [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- [Исходный CSV городской доли](https://github.com/hugohe3/ppt-master-examples/blob/8f7fe65d739b373b5bbe9930927fbd769bf2f3b1/examples/ppt169_russia_demography_ru/sources/API_SP.URB.TOTL.IN.ZS_DS2_en_csv_v2_334241.csv)
- [Исходный CSV рождаемости](https://github.com/hugohe3/ppt-master-examples/blob/8f7fe65d739b373b5bbe9930927fbd769bf2f3b1/examples/ppt169_russia_demography_ru/sources/API_SP.DYN.TFRT.IN_DS2_en_csv_v2_324637.csv)
- [Исходный CSV охвата школой](https://github.com/Adapala4/environmental-performance-analysis/blob/851fc1388d047d353f54c4472882b6c3d138b9dd/data/world_bank/education/API_SE.SEC.ENRR_DS2_en_csv_v2_37594.csv)
- [Исходный CSV детской смертности](https://github.com/ilovecaffeine/country-data-fingerprint/blob/ae00134cbf7b2b572cf5d656c73f2a435a4cb943/data/raw/API_SH.DYN.MORT_DS2_en_csv_v2_34194/API_SH.DYN.MORT_DS2_en_csv_v2_34194.csv)
