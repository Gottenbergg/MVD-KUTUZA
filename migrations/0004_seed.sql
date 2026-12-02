-- Демонстрационное наполнение сайта МВД РМРП.
-- Безопасно для повторного запуска: UPSERT по фиксированным id обновляет
-- существующие записи, поэтому старые демонстрационные данные заменяются.
-- Даты рассчитываются от текущего момента, чтобы лента новостей выглядела живой.

/* ---------- Состав ---------- */
INSERT INTO staff
    (id, full_name, rank, position, department, photo_url, display_order, created_at, updated_at)
VALUES
    ('staff-minister', 'Волков Андрей Сергеевич', 'Генерал-лейтенант полиции',
     'Министр внутренних дел РМРП', 'Руководство',
     NULL, 10,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000),

    ('staff-deputy-1', 'Соколов Максим Игоревич', 'Полковник полиции',
     'Первый заместитель Министра внутренних дел', 'Руководство',
     NULL, 20,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000),

    ('staff-deputy-2', 'Ерёмина Анна Викторовна', 'Полковник полиции',
     'Заместитель Министра — начальник кадровой службы', 'Руководство',
     NULL, 30,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000),

    ('staff-press', 'Тихонов Павел Олегович', 'Капитан полиции',
     'Руководитель пресс-службы', 'Пресс-служба',
     NULL, 40,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000)
ON CONFLICT(id) DO UPDATE SET
    full_name = excluded.full_name,
    rank = excluded.rank,
    position = excluded.position,
    department = excluded.department,
    photo_url = excluded.photo_url,
    display_order = excluded.display_order,
    updated_at = excluded.updated_at;

/* ---------- Новости ---------- */
INSERT INTO news
    (id, title, content, category, image_url, status, author_id, created_at, updated_at)
VALUES
    ('news-1',
     'Министр внутренних дел провёл заседание коллегии по вопросам общественной безопасности',
     'Министр внутренних дел РМРП провёл заседание коллегии, посвящённое вопросам охраны правопорядка и профилактики правонарушений.' ||
     char(10) || char(10) ||
     'На заседании подведены итоги работы подразделений, рассмотрены результаты профилактических мероприятий и состояние обратной связи с гражданами.' ||
     char(10) || char(10) ||
     'По итогам совещания руководителям подразделений даны поручения, установлены контрольные сроки исполнения и назначены ответственные сотрудники.',
     'Официально', 'img/news-1.webp', 'published', NULL,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 86400000 * 1,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 86400000 * 1),

    ('news-2',
     'Сотрудники подразделений обеспечили правопорядок во время городских мероприятий',
     'Подразделения Министерства внутренних дел РМРП обеспечили охрану общественного порядка во время городских мероприятий.' ||
     char(10) || char(10) ||
     'Сотрудники координировали работу на маршрутах, взаимодействовали с организаторами и оперативно реагировали на обращения граждан.' ||
     char(10) || char(10) ||
     'Руководство ведомства отметило слаженность действий и соблюдение установленных требований безопасности.',
     'Общественная безопасность', 'img/news-2.webp', 'published', NULL,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 86400000 * 3,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 86400000 * 3),

    ('news-3',
     'Открыт приём заявлений на службу в органах внутренних дел',
     'Министерство внутренних дел РМРП открывает приём заявлений от кандидатов на службу в органах внутренних дел.' ||
     char(10) || char(10) ||
     'Приглашаются граждане, обладающие необходимыми знаниями, опытом и готовностью добросовестно исполнять служебные обязанности.' ||
     char(10) || char(10) ||
     'Ознакомиться с актуальными вакансиями и подать заявку можно в разделе «Трудоустройство».',
     'Кадры', 'img/news-3.webp', 'published', NULL,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 86400000 * 5,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 86400000 * 5),

    ('news-4',
     'Черновик: проект приказа о поощрении сотрудников',
     'Текст проекта приказа находится на согласовании. Опубликуйте запись после утверждения.',
     'Официально', NULL, 'draft', NULL,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 86400000 * 2,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 86400000 * 2)
ON CONFLICT(id) DO UPDATE SET
    title = excluded.title,
    content = excluded.content,
    category = excluded.category,
    image_url = excluded.image_url,
    status = excluded.status,
    created_at = excluded.created_at,
    updated_at = excluded.updated_at;

/* ---------- Документы ---------- */
INSERT INTO documents
    (id, title, file_url, category, description, created_at, updated_at)
VALUES
    ('doc-1', 'Устав Министерства внутренних дел РМРП',
     'docs/ustav.txt', 'Устав',
     'Основные положения о структуре, задачах и полномочиях ведомства.',
     CAST(strftime('%s', 'now') AS INTEGER) * 1000,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000),

    ('doc-2', 'Порядок рассмотрения обращений граждан',
     'docs/poryadok-obrashcheniy.txt', 'Регламенты',
     'Сроки, порядок подачи и рассмотрения обращений граждан.',
     CAST(strftime('%s', 'now') AS INTEGER) * 1000,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000),

    ('doc-3', 'Требования к кандидатам на службу в органах внутренних дел',
     'docs/trebovaniya-kandidatam.txt', 'Кадры',
     'Квалификационные требования и перечень необходимых документов.',
     CAST(strftime('%s', 'now') AS INTEGER) * 1000,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000)
ON CONFLICT(id) DO UPDATE SET
    title = excluded.title,
    file_url = excluded.file_url,
    category = excluded.category,
    description = excluded.description,
    updated_at = excluded.updated_at;

/* ---------- Вакансии ---------- */
INSERT INTO vacancies
    (id, title, department, description, requirements, status, display_order, created_at, updated_at)
VALUES
    ('vac-1', 'Референт Министерства внутренних дел', 'Аппарат Министерства',
     'Подготовка справок, работа с обращениями, сопровождение служебной документации.',
     'Знание регламента, внимательность, грамотная письменная речь, опыт работы с документами.',
     'open', 10, CAST(strftime('%s', 'now') AS INTEGER) * 1000,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000),

    ('vac-2', 'Специалист пресс-службы', 'Пресс-служба',
     'Подготовка официальных публикаций, взаимодействие с подразделениями, ведение новостной ленты.',
     'Грамотный русский язык, базовые навыки работы с изображениями, ответственность и пунктуальность.',
     'open', 20, CAST(strftime('%s', 'now') AS INTEGER) * 1000,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000),

    ('vac-3', 'Помощник Министра внутренних дел', 'Руководство',
     'Организационное сопровождение поручений Министра и контроль сроков исполнения.',
     'Высокая организация, умение работать с большим объёмом информации, знание структуры ведомства.',
     'open', 30, CAST(strftime('%s', 'now') AS INTEGER) * 1000,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000),

    ('vac-4', 'Инспектор по профилактике правонарушений', 'Подразделения',
     'Профилактическая работа с гражданами, участие в рейдах и подготовка служебных материалов.',
     'Знание основ профилактики правонарушений, корректная коммуникация, ответственность.',
     'open', 40, CAST(strftime('%s', 'now') AS INTEGER) * 1000,
     CAST(strftime('%s', 'now') AS INTEGER) * 1000)
ON CONFLICT(id) DO UPDATE SET
    title = excluded.title,
    department = excluded.department,
    description = excluded.description,
    requirements = excluded.requirements,
    status = excluded.status,
    display_order = excluded.display_order,
    updated_at = excluded.updated_at;
