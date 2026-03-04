import { PrismaClient, Role, AccessType, TaskType } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── Users ──────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      passwordHash,
      role: Role.ADMIN,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      passwordHash,
      role: Role.USER,
    },
  });

  console.log(`✅ Users created: ${admin.email} (admin), ${user.email} (user)`);

  // ── Course ─────────────────────────────────────────────────────────────
  const course = await prisma.course.create({
    data: {
      title: 'Системный анализ и проектирование ПО',
      description:
        'Практический курс по написанию технических спецификаций, анализу требований и проектированию программных систем.',
      isPublished: true,
    },
  });

  // ── Demo module (order 0) ───────────────────────────────────────────────
  const demoModule = await prisma.module.create({
    data: {
      courseId: course.id,
      title: 'Введение: что такое хорошая спецификация',
      order: 0,
      contentMarkdown: `# Введение

Добро пожаловать в курс! В этом вводном модуле вы узнаете, зачем нужны технические спецификации и какие признаки отличают хорошую спецификацию от плохой.

## Зачем нужна спецификация?

Спецификация (spec) — это документ, описывающий **что** должна делать система, а не **как** она это делает. Хорошая спецификация:

- Устраняет неоднозначности между разработчиками и заказчиком
- Служит основой для тест-кейсов
- Позволяет оценить объём работ

## Признаки хорошей спецификации

1. **Полнота** — описаны все сценарии, включая граничные
2. **Однозначность** — каждое требование трактуется только одним способом
3. **Проверяемость** — для каждого требования можно написать тест
4. **Согласованность** — требования не противоречат друг другу

## Что вас ждёт дальше

В следующих модулях вы будете практиковаться в написании спецификаций для реальных задач и получать автоматическую обратную связь.
`,
    },
  });

  // Demo task
  const demoTask = await prisma.task.create({
    data: {
      moduleId: demoModule.id,
      title: 'Написать спецификацию: функция регистрации пользователя',
      taskType: TaskType.SPEC_MD,
      promptMarkdown: `# Задание

Напишите техническую спецификацию для функции **регистрации пользователя** в веб-приложении.

## Контекст

Приложение — онлайн-магазин. Пользователь должен иметь возможность создать аккаунт, чтобы делать заказы.

## Что должна покрыть ваша спецификация

- Поля формы регистрации и их валидация
- Поведение системы при успешной регистрации
- Обработка ошибок (дублирующийся email, слабый пароль и т.д.)
- Взаимодействие с email-верификацией (если предусмотрено)

Напишите спецификацию в формате Markdown.
`,
      rubricMarkdown: `# Критерии оценки

| Критерий | Вес |
|---|---|
| Описаны все обязательные поля формы | 20% |
| Указаны правила валидации каждого поля | 20% |
| Описан happy path (успешная регистрация) | 20% |
| Описаны error cases (не менее 3) | 20% |
| Спецификация однозначна и проверяема | 20% |
`,
    },
  });

  // Attach final task and update demo module
  await prisma.module.update({
    where: { id: demoModule.id },
    data: { finalTaskId: demoTask.id },
  });

  // ── Module 1 ───────────────────────────────────────────────────────────
  const module1 = await prisma.module.create({
    data: {
      courseId: course.id,
      title: 'Модуль 1: Требования и пользовательские истории',
      order: 1,
      contentMarkdown: `# Требования и пользовательские истории

## User Stories

Пользовательская история (user story) — краткое описание функциональности с точки зрения пользователя:

> **Как** [роль], **я хочу** [действие], **чтобы** [ценность].

### Пример

> Как зарегистрированный пользователь, я хочу сбросить пароль по email, чтобы восстановить доступ к аккаунту, если забуду пароль.

## Functional vs Non-Functional Requirements

**Функциональные требования** описывают поведение системы:
- Пользователь может войти по email и паролю
- Система отправляет письмо при регистрации

**Нефункциональные требования** описывают качество системы:
- Время ответа API < 200 мс при нагрузке 1000 RPS
- Пароли хранятся в зашифрованном виде (bcrypt, cost ≥ 12)

## Acceptance Criteria

Для каждой user story нужно прописать критерии приёмки в формате **Given / When / Then**:

\`\`\`
Given  пользователь на странице входа
When   вводит корректный email и пароль
Then   система перенаправляет на главную страницу
  And  устанавливает auth-cookie со сроком 7 дней
\`\`\`
`,
    },
  });

  const task1 = await prisma.task.create({
    data: {
      moduleId: module1.id,
      title: 'Написать спецификацию: система восстановления пароля',
      taskType: TaskType.SPEC_MD,
      promptMarkdown: `# Задание

Напишите техническую спецификацию для **функции восстановления пароля** через email.

## Требования к спецификации

1. Опишите user story и acceptance criteria
2. Перечислите все шаги процесса (запрос ссылки → переход по ссылке → ввод нового пароля)
3. Укажите время жизни ссылки сброса
4. Опишите обработку ошибок (невалидный/просроченный токен, несуществующий email)
5. Укажите нефункциональные требования (безопасность, UX)

Спецификация должна быть написана в формате Markdown и быть достаточно детальной, чтобы разработчик мог реализовать функцию без дополнительных вопросов.
`,
      rubricMarkdown: `# Критерии оценки

| Критерий | Вес |
|---|---|
| Наличие user story в формате As/Want/So | 10% |
| Acceptance criteria в формате Given/When/Then | 20% |
| Полное описание flow (все 3 шага) | 20% |
| Указано время жизни токена | 10% |
| Описаны error cases (не менее 3) | 20% |
| Нефункциональные требования (безопасность) | 20% |
`,
    },
  });

  await prisma.module.update({
    where: { id: module1.id },
    data: { finalTaskId: task1.id },
  });

  // ── Module 2 ───────────────────────────────────────────────────────────
  const module2 = await prisma.module.create({
    data: {
      courseId: course.id,
      title: 'Модуль 2: API-спецификации и контракты',
      order: 2,
      contentMarkdown: `# API-спецификации и контракты

## Что такое API-контракт

API-контракт — это соглашение между фронтендом и бэкендом (или между сервисами) о формате запросов и ответов. Хорошо описанный контракт позволяет командам работать параллельно.

## OpenAPI / Swagger

Стандарт OpenAPI описывает REST API в формате YAML/JSON:

\`\`\`yaml
paths:
  /users/{id}:
    get:
      summary: Получить пользователя по ID
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Данные пользователя
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/User'
        '404':
          description: Пользователь не найден
\`\`\`

## Ключевые элементы спецификации эндпоинта

1. **Метод и путь** — GET /users/:id
2. **Параметры** — path, query, header, body
3. **Схемы запроса/ответа** — типы полей, обязательность
4. **Коды ответа** — 200, 201, 400, 401, 403, 404, 422, 500
5. **Примеры** — конкретные значения для документации

## Versioning и breaking changes

Breaking change — изменение, которое ломает существующих клиентов:
- Удаление поля из ответа
- Изменение типа поля
- Изменение семантики существующего эндпоинта

Non-breaking change:
- Добавление нового опционального поля
- Добавление нового эндпоинта
`,
    },
  });

  const task2 = await prisma.task.create({
    data: {
      moduleId: module2.id,
      title: 'Написать спецификацию: REST API корзины покупок',
      taskType: TaskType.SPEC_MD,
      promptMarkdown: `# Задание

Напишите спецификацию REST API для **корзины покупок** интернет-магазина.

## Функциональность, которую нужно покрыть

- Просмотр содержимого корзины
- Добавление товара в корзину
- Изменение количества товара
- Удаление товара из корзины
- Очистка корзины

## Требования к спецификации

Для каждого эндпоинта укажите:
- HTTP метод и путь
- Параметры запроса (path/query/body) со схемами и типами
- Возможные HTTP-статусы ответов и их смысл
- Пример тела запроса и ответа

Также опишите:
- Авторизацию (как определяется, чья корзина)
- Бизнес-правила (максимальное количество, поведение при недостатке товара)
`,
      rubricMarkdown: `# Критерии оценки

| Критерий | Вес |
|---|---|
| Все 5 операций описаны | 20% |
| Для каждого эндпоинта указаны метод, путь и параметры | 20% |
| Схемы запроса и ответа с типами полей | 20% |
| HTTP-статусы ответов (включая ошибки) | 20% |
| Описана авторизация и бизнес-правила | 20% |
`,
    },
  });

  await prisma.module.update({
    where: { id: module2.id },
    data: { finalTaskId: task2.id },
  });

  // ── Set demo module on course ──────────────────────────────────────────
  await prisma.course.update({
    where: { id: course.id },
    data: { demoModuleId: demoModule.id },
  });

  // ── Course access ──────────────────────────────────────────────────────
  // Demo access for regular user
  await prisma.courseAccess.create({
    data: {
      userId: user.id,
      courseId: course.id,
      accessType: AccessType.DEMO,
      grantedByUserId: admin.id,
    },
  });

  // Full access for admin
  await prisma.courseAccess.create({
    data: {
      userId: admin.id,
      courseId: course.id,
      accessType: AccessType.FULL,
    },
  });

  console.log(`✅ Course created: "${course.title}" (published)`);
  console.log(`   - Demo module (order 0): "${demoModule.title}"`);
  console.log(`   - Module 1: "${module1.title}"`);
  console.log(`   - Module 2: "${module2.title}"`);
  console.log(`✅ Course access granted`);
  console.log('');
  console.log('🔑 Test credentials:');
  console.log('   admin@example.com / password123  (ADMIN)');
  console.log('   user@example.com  / password123  (USER, DEMO access)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
