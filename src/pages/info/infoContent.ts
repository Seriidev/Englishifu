import type { LangCode } from '../../i18n/dictionaries'

export type InfoSlug =
  | 'help'
  | 'pricing'
  | 'student-guide'
  | 'story'
  | 'careers'
  | 'partners'
  | 'getting-started'
  | 'toefl-prep'
  | 'tutor-matching'
  | 'payments'

export type BlogSlug =
  | 'start-with-your-level'
  | 'speaking-practice'
  | 'study-roadmap'

type InfoSection = {
  heading: string
  paragraphs: string[]
  bullets?: string[]
}

export type InfoCopy = {
  title: string
  intro: string
  comingSoon?: boolean
  sections: InfoSection[]
  cta?: { label: string; to: string }
}

export type BlogCopy = {
  slug: BlogSlug
  title: string
  date: string
  excerpt: string
  sections: InfoSection[]
}

type InfoBundle = Record<InfoSlug, InfoCopy>
type BlogBundle = {
  title: string
  intro: string
  posts: BlogCopy[]
}

export const INFO_PATHS: Record<InfoSlug, string> = {
  help: '/help',
  pricing: '/pricing',
  'student-guide': '/student-guide',
  story: '/story',
  careers: '/careers',
  partners: '/partners',
  'getting-started': '/getting-started',
  'toefl-prep': '/toefl-prep',
  'tutor-matching': '/tutor-matching',
  payments: '/payments',
}

const EN_INFO: InfoBundle = {
  help: {
    title: 'Help Center',
    intro:
      'This page explains the main Englishcore rules and where to go when something does not work.',
    sections: [
      {
        heading: 'Account rules',
        paragraphs: [
          'Create one account for yourself. Use your real name and an email you can open. Do not share your password, and do not use another person’s account.',
        ],
        bullets: [
          'Students use Study Place to practice, book tutors, and keep progress.',
          'Tutors must complete a profile and wait for approval before students can book them.',
          'Keep your profile information accurate. Fake certificates or misleading claims are not allowed.',
        ],
      },
      {
        heading: 'Study and community rules',
        paragraphs: [
          'Englishcore is for learning. Lessons, chats, homework, and speaking clubs should stay respectful and on topic.',
        ],
        bullets: [
          'Do not insult, threaten, or harass students, tutors, or staff.',
          'Do not spam, advertise unrelated services, or send unwanted messages.',
          'Do not cheat on scored practice or submit someone else’s work as your own.',
          'Follow tutor and staff instructions during a booked lesson.',
        ],
      },
      {
        heading: 'Who to contact',
        paragraphs: [
          'If a page fails, a booking is stuck, or you need help with your account, write to Contact Support. Include the email on your account and a short description of the problem.',
          'You can also email support@englishcore.com, message Telegram @englishcoree, or use the contact form on the home page. We usually reply within 30 minutes.',
        ],
      },
    ],
    cta: { label: 'Contact Support', to: '/support' },
  },
  pricing: {
    title: 'Pricing Plans',
    intro: 'Pricing plans are coming soon.',
    comingSoon: true,
    sections: [
      {
        heading: 'What you can use now',
        paragraphs: [
          'The placement test, TOEFL Preparation practice, and the current study tools are available while paid plans are being prepared. This page will list the plans when they are ready.',
        ],
      },
    ],
    cta: { label: 'Start practicing', to: '/toefl' },
  },
  'student-guide': {
    title: 'Student Guide',
    intro:
      'After the placement test, Englishcore gives you a guide and a roadmap. You can follow that plan yourself, or share the result with a tutor or teacher.',
    sections: [
      {
        heading: 'What you get after the test',
        paragraphs: [
          'The placement test estimates your CEFR level, from A1 to C2. That level is saved on your student profile and becomes the starting point for your roadmap.',
          'The roadmap shows what to practice next: reading, listening, speaking, writing, and when a tutor or speaking club would help.',
        ],
      },
      {
        heading: 'Study on your own',
        paragraphs: [
          'Open Study Place and follow the next step on the roadmap. Use skill practice and the full TOEFL Preparation test to check progress. Retake practice when a section still feels weak.',
        ],
      },
      {
        heading: 'Share the result with a tutor or teacher',
        paragraphs: [
          'You can show your level and roadmap to a tutor on Englishcore, or to your own teacher. They can use the result to choose lessons, homework, and the skills that need more time.',
          'Find an approved tutor in Study Place, book a lesson, and bring your latest result to the first class.',
        ],
      },
    ],
    cta: { label: 'Take the placement test', to: '/placement' },
  },
  story: {
    title: 'Our Story',
    intro:
      'Englishcore helps students around the world learn English and prepare for TOEFL Preparation.',
    sections: [
      {
        heading: 'Who we help',
        paragraphs: [
          'Students use Englishcore from different countries and time zones. The goal is the same: a clear level, regular practice, and a path toward a stronger score.',
          'We support learners who study alone, learners who work with a tutor, and teachers who want a simple way to see a student’s result.',
        ],
      },
      {
        heading: 'What we offer',
        paragraphs: [
          'The platform includes a placement test, reading, listening, speaking, and essay practice, a full practice test, speaking clubs, and tutor matching. After the test, the student gets a roadmap and can keep studying or share the result with a teacher.',
        ],
      },
      {
        heading: 'How we work',
        paragraphs: [
          'Practice should be practical. A student should know the current level, the next task, and who to ask when they need help. That is the work Englishcore is built for.',
        ],
      },
    ],
    cta: { label: 'Create a student account', to: '/signup/student' },
  },
  careers: {
    title: 'Careers',
    intro:
      'Careers at Englishcore are for teachers and tutors who want to work with students on the platform.',
    sections: [
      {
        heading: 'Who can apply',
        paragraphs: [
          'We look for English teachers and TOEFL Preparation tutors who can teach clearly, keep a complete profile, and work respectfully with students.',
        ],
      },
      {
        heading: 'How to join',
        paragraphs: [
          'Create a tutor account, complete your profile, and upload your certificates. The profile stays pending until it is reviewed. After approval, students can find you and book lessons.',
        ],
        bullets: [
          'Use a real name, photo, and accurate teaching experience.',
          'List the skills you actually teach.',
          'Keep availability up to date so students can book a real time.',
        ],
      },
      {
        heading: 'What we expect',
        paragraphs: [
          'Lessons stay on the platform rules. Be on time, teach the booked subject, and do not pressure students to pay outside Englishcore. Repeated rule breaks can lead to a suspended tutor account.',
        ],
      },
    ],
    cta: { label: 'Apply as a tutor', to: '/signup/tutor' },
  },
  partners: {
    title: 'Partners',
    intro:
      'This page will list Englishcore partners. The partner list will be added here.',
    sections: [
      {
        heading: 'Partnerships',
        paragraphs: [
          'We work with teachers, schools, and education partners who help students learn English and prepare for TOEFL Preparation. Names and details will appear on this page when they are confirmed.',
        ],
      },
      {
        heading: 'Want to partner with us',
        paragraphs: [
          'If you represent a school, a teacher team, or an education project, write through Contact Support and tell us who you are and how you want to work together.',
        ],
      },
    ],
    cta: { label: 'Contact Support', to: '/support' },
  },
  'getting-started': {
    title: 'Getting Started',
    intro:
      'If you are a student, this is the order to follow on Englishcore.',
    sections: [
      {
        heading: '1. Create a student account',
        paragraphs: [
          'Sign up as a student and open Study Place. This is your home for practice, progress, tutors, and bookings.',
        ],
      },
      {
        heading: '2. Take the placement test',
        paragraphs: [
          'The test checks your current English level. When it finishes, you receive a CEFR level and a study roadmap.',
        ],
      },
      {
        heading: '3. Follow the roadmap',
        paragraphs: [
          'Practice the skills the roadmap points to. You can study alone, join a speaking club, or book a tutor and show them your result.',
        ],
      },
      {
        heading: '4. Check progress with TOEFL Preparation',
        paragraphs: [
          'Use reading, listening, speaking, and writing practice, then try the full test when you want a longer check. Return to the weak skill instead of skipping it.',
        ],
      },
    ],
    cta: { label: 'Create a student account', to: '/signup/student' },
  },
  'toefl-prep': {
    title: 'TOEFL Preparation',
    intro:
      'Englishcore TOEFL Preparation covers the four skills and a full practice test.',
    sections: [
      {
        heading: 'The four skills',
        paragraphs: [
          'Reading practice includes short texts and academic passages. Listening includes replies, conversations, announcements, and talks. Speaking includes listen-and-repeat and interview questions. Writing includes sentence, email, and academic discussion tasks.',
        ],
      },
      {
        heading: 'How to prepare',
        paragraphs: [
          'Start with the placement test so the roadmap matches your level. Practice one skill at a time, then sit the full test. Review the weak areas and practice those again before the real exam.',
        ],
      },
      {
        heading: 'Study with help',
        paragraphs: [
          'If a skill stays weak, share your result with a tutor or teacher. A speaking club is useful when you need more live conversation.',
        ],
      },
    ],
    cta: { label: 'Open TOEFL Preparation', to: '/toefl' },
  },
  'tutor-matching': {
    title: 'Tutor Matching',
    intro:
      'Tutor matching on Englishcore follows strict rules so students meet approved teachers and lessons stay clear.',
    sections: [
      {
        heading: 'Who appears in the catalog',
        paragraphs: [
          'Only tutors with an approved profile appear in Study Place. A pending or incomplete tutor cannot be booked.',
        ],
      },
      {
        heading: 'Booking rules',
        paragraphs: [
          'Students book an available time from the tutor’s calendar. The lesson details stay on the platform: student, tutor, time, and subject.',
        ],
        bullets: [
          'Book only through Englishcore.',
          'Do not ask a student or tutor to pay outside the platform.',
          'Cancel early if you cannot attend.',
          'A review can be left after a completed lesson.',
        ],
      },
      {
        heading: 'Conduct rules',
        paragraphs: [
          'Tutors must keep profile claims and certificates truthful. Students and tutors must stay respectful. Harassment, spam, or pressure to move the lesson off the platform is not allowed and can lead to a suspended account.',
        ],
      },
    ],
    cta: { label: 'Find a tutor', to: '/study/tutors' },
  },
  payments: {
    title: 'Payments',
    intro: 'Payments are coming soon.',
    comingSoon: true,
    sections: [
      {
        heading: 'Current status',
        paragraphs: [
          'Online payment is not open yet. This page will explain prices, payment methods, and receipts when checkout is ready. Until then, do not send money to a tutor outside Englishcore.',
        ],
      },
    ],
    cta: { label: 'Back to Help Center', to: '/help' },
  },
}

const RU_INFO: InfoBundle = {
  help: {
    title: 'Центр помощи',
    intro:
      'Здесь собраны основные правила Englishcore и указано, куда писать, если что-то не работает.',
    sections: [
      {
        heading: 'Правила аккаунта',
        paragraphs: [
          'Создайте один аккаунт для себя. Укажите настоящее имя и почту, которую можете открыть. Не передавайте пароль и не пользуйтесь чужим аккаунтом.',
        ],
        bullets: [
          'Студент занимается в Study Place: практика, запись к преподавателю и прогресс.',
          'Преподаватель заполняет профиль и ждёт одобрения. До этого студенты не могут его забронировать.',
          'Данные профиля должны быть правдой. Поддельные сертификаты и ложные обещания запрещены.',
        ],
      },
      {
        heading: 'Правила учёбы и общения',
        paragraphs: [
          'Englishcore нужен для учёбы. Уроки, чаты, домашка и speaking club должны быть уважительными и по теме.',
        ],
        bullets: [
          'Нельзя оскорблять, угрожать или травить студентов, преподавателей и сотрудников.',
          'Нельзя спамить, рекламировать посторонние услуги и писать без спроса.',
          'Нельзя списывать на оцениваемой практике и выдавать чужую работу за свою.',
          'На забронированном уроке нужно следовать указаниям преподавателя и поддержки.',
        ],
      },
      {
        heading: 'К кому обратиться',
        paragraphs: [
          'Если страница не открывается, бронь зависла или нужна помощь с аккаунтом, напишите в Contact Support. Укажите почту аккаунта и коротко опишите проблему.',
          'Можно также написать на support@englishcore.com, в Telegram @englishcoree или через форму на главной. Обычно отвечаем в течение 30 минут.',
        ],
      },
    ],
    cta: { label: 'Написать в поддержку', to: '/support' },
  },
  pricing: {
    title: 'Тарифы',
    intro: 'Тарифы скоро появятся.',
    comingSoon: true,
    sections: [
      {
        heading: 'Что доступно сейчас',
        paragraphs: [
          'Пока платные планы готовятся, можно проходить placement-тест, практику TOEFL Preparation и текущие учебные инструменты. Когда тарифы будут готовы, они появятся на этой странице.',
        ],
      },
    ],
    cta: { label: 'Начать практику', to: '/toefl' },
  },
  'student-guide': {
    title: 'Гид студента',
    intro:
      'После теста платформа даёт гид и roadmap. По нему можно учиться самому или отдать результат репетитору либо учителю.',
    sections: [
      {
        heading: 'Что вы получаете после теста',
        paragraphs: [
          'Placement-тест определяет уровень CEFR от A1 до C2. Уровень сохраняется в профиле студента и становится началом roadmap.',
          'Roadmap показывает, что практиковать дальше: reading, listening, speaking, writing, и когда полезны преподаватель или speaking club.',
        ],
      },
      {
        heading: 'Учиться самостоятельно',
        paragraphs: [
          'Откройте Study Place и идите по следующему шагу roadmap. Проверяйте прогресс практикой навыков и полным тестом TOEFL Preparation. Если раздел всё ещё слабый, вернитесь к нему.',
        ],
      },
      {
        heading: 'Отдать результат преподавателю',
        paragraphs: [
          'Уровень и roadmap можно показать репетитору на Englishcore или своему учителю. По результату проще выбрать уроки, домашку и навыки, которым нужно больше времени.',
          'Найдите одобренного преподавателя в Study Place, запишитесь на урок и принесите последний результат на первое занятие.',
        ],
      },
    ],
    cta: { label: 'Пройти placement-тест', to: '/placement' },
  },
  story: {
    title: 'Наша история',
    intro:
      'Englishcore помогает студентам по всему миру учить английский и готовиться к TOEFL Preparation.',
    sections: [
      {
        heading: 'Кому мы помогаем',
        paragraphs: [
          'Студенты занимаются из разных стран и часовых поясов. Цель одна: понятный уровень, регулярная практика и путь к более сильному баллу.',
          'Мы помогаем тем, кто учится сам, тем, кто занимается с преподавателем, и учителям, которым нужен простой способ увидеть результат студента.',
        ],
      },
      {
        heading: 'Что есть на платформе',
        paragraphs: [
          'Есть placement-тест, практика reading, listening, speaking и essay, полный пробный тест, speaking club и подбор преподавателя. После теста студент получает roadmap и может учиться дальше или отдать результат учителю.',
        ],
      },
      {
        heading: 'Как мы работаем',
        paragraphs: [
          'Практика должна быть понятной. Студент должен знать текущий уровень, следующее задание и к кому обратиться за помощью. Для этого и сделан Englishcore.',
        ],
      },
    ],
    cta: { label: 'Создать аккаунт студента', to: '/signup/student' },
  },
  careers: {
    title: 'Карьера',
    intro:
      'Карьера в Englishcore — для учителей и репетиторов, которые хотят работать со студентами на платформе.',
    sections: [
      {
        heading: 'Кто может откликнуться',
        paragraphs: [
          'Мы ищем учителей английского и преподавателей TOEFL Preparation, которые объясняют понятно, держат полный профиль и уважительно работают со студентами.',
        ],
      },
      {
        heading: 'Как присоединиться',
        paragraphs: [
          'Создайте аккаунт преподавателя, заполните профиль и загрузите сертификаты. Профиль остаётся на проверке, пока его не одобрят. После одобрения студенты могут найти вас и записаться на урок.',
        ],
        bullets: [
          'Укажите настоящее имя, фото и реальный опыт преподавания.',
          'Пишите только те навыки, которые действительно преподаёте.',
          'Держите расписание актуальным, чтобы студент мог выбрать реальное время.',
        ],
      },
      {
        heading: 'Чего мы ждём',
        paragraphs: [
          'Уроки идут по правилам платформы. Приходите вовремя, ведите заявленную тему и не просите студента платить вне Englishcore. Повторные нарушения могут привести к блокировке аккаунта преподавателя.',
        ],
      },
    ],
    cta: { label: 'Подать заявку преподавателя', to: '/signup/tutor' },
  },
  partners: {
    title: 'Партнёры',
    intro:
      'На этой странице будет список партнёров Englishcore. Самих партнёров добавим сюда позже.',
    sections: [
      {
        heading: 'Партнёрство',
        paragraphs: [
          'Мы работаем с учителями, школами и образовательными партнёрами, которые помогают студентам учить английский и готовиться к TOEFL Preparation. Имена и детали появятся здесь, когда список будет подтверждён.',
        ],
      },
      {
        heading: 'Хотите стать партнёром',
        paragraphs: [
          'Если вы представляете школу, команду учителей или образовательный проект, напишите в Contact Support: кто вы и как хотите работать вместе.',
        ],
      },
    ],
    cta: { label: 'Написать в поддержку', to: '/support' },
  },
  'getting-started': {
    title: 'С чего начать',
    intro: 'Если вы студент, на Englishcore лучше идти в таком порядке.',
    sections: [
      {
        heading: '1. Создайте аккаунт студента',
        paragraphs: [
          'Зарегистрируйтесь как студент и откройте Study Place. Это дом для практики, прогресса, преподавателей и броней.',
        ],
      },
      {
        heading: '2. Пройдите placement-тест',
        paragraphs: [
          'Тест проверяет текущий уровень английского. После него вы получаете уровень CEFR и учебный roadmap.',
        ],
      },
      {
        heading: '3. Идите по roadmap',
        paragraphs: [
          'Практикуйте навыки, на которые указывает roadmap. Можно учиться самому, зайти в speaking club или записаться к преподавателю и показать ему результат.',
        ],
      },
      {
        heading: '4. Проверьте прогресс через TOEFL Preparation',
        paragraphs: [
          'Используйте практику reading, listening, speaking и writing, затем пройдите полный тест, когда нужна более длинная проверка. Слабый навык лучше повторить, а не пропускать.',
        ],
      },
    ],
    cta: { label: 'Создать аккаунт студента', to: '/signup/student' },
  },
  'toefl-prep': {
    title: 'TOEFL Preparation',
    intro:
      'TOEFL Preparation на Englishcore покрывает четыре навыка и полный пробный тест.',
    sections: [
      {
        heading: 'Четыре навыка',
        paragraphs: [
          'Reading — короткие тексты и академические отрывки. Listening — ответы, диалоги, объявления и лекции. Speaking — listen and repeat и вопросы интервью. Writing — предложение, email и academic discussion.',
        ],
      },
      {
        heading: 'Как готовиться',
        paragraphs: [
          'Начните с placement-теста, чтобы roadmap совпал с уровнем. Практикуйте навыки по одному, затем пройдите полный тест. Разберите слабые места и повторите их до настоящего экзамена.',
        ],
      },
      {
        heading: 'Учёба с помощью',
        paragraphs: [
          'Если навык остаётся слабым, покажите результат репетитору или учителю. Speaking club полезен, когда нужно больше живой речи.',
        ],
      },
    ],
    cta: { label: 'Открыть TOEFL Preparation', to: '/toefl' },
  },
  'tutor-matching': {
    title: 'Подбор преподавателя',
    intro:
      'Подбор преподавателя на Englishcore идёт по строгим правилам: студент встречает одобренного учителя, а урок остаётся понятным.',
    sections: [
      {
        heading: 'Кто есть в каталоге',
        paragraphs: [
          'В Study Place видны только преподаватели с одобренным профилем. Преподавателя со статусом pending или incomplete забронировать нельзя.',
        ],
      },
      {
        heading: 'Правила брони',
        paragraphs: [
          'Студент выбирает свободное время в календаре преподавателя. Данные урока остаются на платформе: студент, преподаватель, время и тема.',
        ],
        bullets: [
          'Бронируйте только через Englishcore.',
          'Не просите студента или преподавателя платить вне платформы.',
          'Если не можете прийти, отмените заранее.',
          'Отзыв можно оставить после завершённого урока.',
        ],
      },
      {
        heading: 'Правила поведения',
        paragraphs: [
          'Преподаватель должен правдиво указывать опыт и сертификаты. Студенты и преподаватели общаются уважительно. Травля, спам и давление увести урок с платформы запрещены и могут привести к блокировке аккаунта.',
        ],
      },
    ],
    cta: { label: 'Найти преподавателя', to: '/study/tutors' },
  },
  payments: {
    title: 'Оплата',
    intro: 'Оплата скоро появится.',
    comingSoon: true,
    sections: [
      {
        heading: 'Текущий статус',
        paragraphs: [
          'Онлайн-оплата пока не открыта. Когда появится checkout, на этой странице будут цены, способы оплаты и чеки. До этого не отправляйте деньги преподавателю вне Englishcore.',
        ],
      },
    ],
    cta: { label: 'Вернуться в центр помощи', to: '/help' },
  },
}

const TM_INFO: InfoBundle = {
  help: {
    title: 'Kömek merkezi',
    intro:
      'Bu sahypada Englishcore-yň esasy düzgünleri we bir zat işlemese nirä ýüz tutmalydygy ýazylan.',
    sections: [
      {
        heading: 'Hasap düzgünleri',
        paragraphs: [
          'Özüňiz üçin bir hasap dörediň. Hakyky adyňyzy we açyp bilýän e-poçtaňyzy ýazyň. Paroly paýlaşmaň we başga biriniň hasabyny ulanmaň.',
        ],
        bullets: [
          'Talyp Study Place-de okaýar: praktika, mugallyma ýazylmak we ösüş.',
          'Mugallym profilini doldurýar we tassyklanmagyna garaşýar. Şondan öň talyplar ony bron edip bilmeýär.',
          'Profil maglumaty dogry bolmaly. Galp şahadatnama we ýalan wada gadagan.',
        ],
      },
      {
        heading: 'Okuw we aragatnaşyk düzgünleri',
        paragraphs: [
          'Englishcore okuw üçin. Sapaklar, söhbetler, öý işi we speaking club hormatly we tema boýunça bolmaly.',
        ],
        bullets: [
          'Talyplary, mugallymlary ýa-da işgärleri kemsitmek, haýbat atmak ýa-da yzarlamak bolmaýar.',
          'Spam etmek, başga hyzmat mahabatlandyrmak we rugsatsyz ýazmak bolmaýar.',
          'Bahalandyrylýan praktikada göçürmek we başganyň işini özüňki ýaly görkezmek bolmaýar.',
          'Bron edilen sapakda mugallymyň we goldawyň görkezmesine eýeriň.',
        ],
      },
      {
        heading: 'Kime ýüz tutmaly',
        paragraphs: [
          'Sahypa açylmasa, bron saklansa ýa-da hasap boýunça kömek gerek bolsa, Contact Support-a ýazyň. Hasapdaky e-poçtany we meseläni gysgaça görkeziň.',
          'Şeýle hem support@englishcore.com, Telegram @englishcoree ýa-da baş sahypadaky forma arkaly ýazyp bilersiňiz. Adatça 30 minudyň içinde jogap berýäris.',
        ],
      },
    ],
    cta: { label: 'Goldawa ýazmak', to: '/support' },
  },
  pricing: {
    title: 'Bahalar',
    intro: 'Bahalar ýakynda peýda bolar.',
    comingSoon: true,
    sections: [
      {
        heading: 'Häzir näme bar',
        paragraphs: [
          'Tölegli meýilnamalar taýýarlanýarka placement synagy, TOEFL Preparation praktikasy we häzirki okuw gurallary açyk. Meýilnamalar taýýar bolanda şu sahypada görkeziler.',
        ],
      },
    ],
    cta: { label: 'Praktikany başlat', to: '/toefl' },
  },
  'student-guide': {
    title: 'Talyp gollanmasy',
    intro:
      'Synagdan soň platforma size gollanma we roadmap berýär. Şonuň esasynda özüňiz okap bilersiňiz ýa-da netijäni mugallyma berip bilersiňiz.',
    sections: [
      {
        heading: 'Synagdan soň näme alýarsyňyz',
        paragraphs: [
          'Placement synagy A1-den C2-ä çenli CEFR derejesini kesgitleýär. Dereje talyp profilinde saklanýar we roadmap-yň başlangyjy bolýar.',
          'Roadmap indiki praktikany görkezýär: reading, listening, speaking, writing we haçan mugallym ýa-da speaking club peýdalydygyny.',
        ],
      },
      {
        heading: 'Özüňiz okamak',
        paragraphs: [
          'Study Place-i açyň we roadmap-daky indiki ädimi ýerine ýetiriň. Ösüşi ukyp praktikasy we doly TOEFL Preparation synagy bilen barlaň. Bölüm heniz gowşak bolsa, oňa gaýdyp geliň.',
        ],
      },
      {
        heading: 'Netijäni mugallyma bermek',
        paragraphs: [
          'Derejäni we roadmap-y Englishcore mugallymyna ýa-da öz mugallymyňyza görkezip bilersiňiz. Netije sapak, öý işi we köpräk wagt gerek ukyplary saýlamaga kömek edýär.',
          'Study Place-de tassyklanan mugallymy tapyň, sapaga ýazylyň we soňky netijäni ilkinji sapaga getiriň.',
        ],
      },
    ],
    cta: { label: 'Placement synagyny geç', to: '/placement' },
  },
  story: {
    title: 'Biz hakda',
    intro:
      'Englishcore dünýäniň dürli ýerlerindäki talyplara iňlis dilini öwrenmäge we TOEFL Preparation-a taýýarlanmaga kömek edýär.',
    sections: [
      {
        heading: 'Kime kömek edýäris',
        paragraphs: [
          'Talyplar dürli ýurtlardan we sagat guşaklaryndan okaýar. Maksat bir: düşnükli dereje, yzygiderli praktika we has güýçli bala tarap ýol.',
          'Özi okaýanlara, mugallym bilen okaýanlara we talybyň netijesini görmek isleýän mugallymlara kömek edýäris.',
        ],
      },
      {
        heading: 'Platformada näme bar',
        paragraphs: [
          'Placement synagy, reading, listening, speaking we essay praktikasy, doly synag, speaking club we mugallym saýlamak bar. Synagdan soň talyp roadmap alýar we okamagyny dowam etdirip ýa-da netijäni mugallyma berip bilýär.',
        ],
      },
      {
        heading: 'Nädip işleýäris',
        paragraphs: [
          'Praktika düşnükli bolmaly. Talyp häzirki derejesini, indiki tabşyrygy we kömek gerek bolsa kime ýüz tutmalydygyny bilmeli. Englishcore şonuň üçin edildi.',
        ],
      },
    ],
    cta: { label: 'Talyp hasabyny döret', to: '/signup/student' },
  },
  careers: {
    title: 'Iş',
    intro:
      'Englishcore-daky iş mugallymlar we platformada talyplar bilen işlemek isleýän mugallymlar üçin.',
    sections: [
      {
        heading: 'Kim ýüz tutup biler',
        paragraphs: [
          'Düşnükli düşündirýän, doly profil saklaýan we talyplar bilen hormatly işleýän iňlis dili mugallymlaryny we TOEFL Preparation mugallymlaryny gözleýäris.',
        ],
      },
      {
        heading: 'Nädip goşulmaly',
        paragraphs: [
          'Mugallym hasabyny dörediň, profili dolduryň we şahadatnamalary ýükläň. Profil barlanýança garaşýar. Tassyklanandan soň talyplar sizi tapyp, sapaga ýazylyp biler.',
        ],
        bullets: [
          'Hakyky ady, suraty we hakyky mugallymçylyk tejribäňizi ýazyň.',
          'Diňe hakykatdanam okadýan ukyplaryňyzy görkeziň.',
          'Talyp hakyky wagt saýlap biler ýaly tertibi täzeläp duruň.',
        ],
      },
      {
        heading: 'Näme garaşýarys',
        paragraphs: [
          'Sapaklar platforma düzgünleri boýunça geçýär. Wagtynda geliň, bron edilen temany okaň we talypdan Englishcore-dan daşarda töleg soramaň. Gaýtalanýan bozulmalar mugallym hasabynyň ýapylmagyna getirip biler.',
        ],
      },
    ],
    cta: { label: 'Mugallym hökmünde ýüz tut', to: '/signup/tutor' },
  },
  partners: {
    title: 'Hyzmatdaşlar',
    intro:
      'Bu sahypada Englishcore hyzmatdaşlarynyň sanawy bolar. Hyzmatdaşlary soň şu ýere goşarys.',
    sections: [
      {
        heading: 'Hyzmatdaşlyk',
        paragraphs: [
          'Talyplara iňlis dilini öwrenmäge we TOEFL Preparation-a taýýarlanmaga kömek edýän mugallymlar, mekdepler we bilim hyzmatdaşlary bilen işleýäris. Sanaw tassyklananda atlar we maglumat şu sahypada peýda bolar.',
        ],
      },
      {
        heading: 'Hyzmatdaş bolmak isleýärsiňizmi',
        paragraphs: [
          'Mekdebi, mugallym toparyny ýa-da bilim taslamasyny görkezýän bolsaňyz, Contact Support arkaly kimdigiňizi we nädip bile işlemek isleýändigiňizi ýazyň.',
        ],
      },
    ],
    cta: { label: 'Goldawa ýazmak', to: '/support' },
  },
  'getting-started': {
    title: 'Nireden başlamaly',
    intro: 'Talyp bolsaňyz, Englishcore-da şu tertip bilen gitmek has gowy.',
    sections: [
      {
        heading: '1. Talyp hasabyny dörediň',
        paragraphs: [
          'Talyp hökmünde hasaba duruň we Study Place-i açyň. Bu praktika, ösüş, mugallymlar we bronlar üçin öý.',
        ],
      },
      {
        heading: '2. Placement synagyny geçiň',
        paragraphs: [
          'Synag häzirki iňlis dili derejäňizi barlaýar. Soňunda CEFR derejesini we okuw roadmap-yny alýarsyňyz.',
        ],
      },
      {
        heading: '3. Roadmap boýunça gidiň',
        paragraphs: [
          'Roadmap görkezýän ukyplary türgenleşdiriň. Özüňiz okap, speaking club-a goşulyp ýa-da mugallyma ýazylyp, netijäni oňa görkezip bilersiňiz.',
        ],
      },
      {
        heading: '4. TOEFL Preparation bilen ösüşi barlaň',
        paragraphs: [
          'Reading, listening, speaking we writing praktikasyny ulanyň, soň has uzyn barlag gerek bolsa doly synagy geçiň. Gowşak ukyby geçmän, gaýtalaň.',
        ],
      },
    ],
    cta: { label: 'Talyp hasabyny döret', to: '/signup/student' },
  },
  'toefl-prep': {
    title: 'TOEFL Preparation',
    intro:
      'Englishcore-daky TOEFL Preparation dört ukyby we doly synag praktikasy bilen öz içine alýar.',
    sections: [
      {
        heading: 'Dört ukyp',
        paragraphs: [
          'Reading — gysga tekstler we akademiki bölekler. Listening — jogaplar, söhbetler, bildirişler we leksiýalar. Speaking — listen and repeat we interwýu soraglary. Writing — sözlem, email we academic discussion.',
        ],
      },
      {
        heading: 'Nädip taýýarlanmaly',
        paragraphs: [
          'Roadmap derejäňize gabat geler ýaly placement synagyndan başlaň. Ukyplary birin-birin türgenleşdiriň, soň doly synagy geçiň. Gowşak ýerleri seljeriň we hakyky synagdan öň olary gaýtalaň.',
        ],
      },
      {
        heading: 'Kömek bilen okamak',
        paragraphs: [
          'Ukyp gowşak galýan bolsa, netijäni mugallyma görkeziň. Janly gepleşik köpräk gerek bolsa speaking club peýdaly.',
        ],
      },
    ],
    cta: { label: 'TOEFL Preparation-y aç', to: '/toefl' },
  },
  'tutor-matching': {
    title: 'Mugallym saýlamak',
    intro:
      'Englishcore-da mugallym saýlamak berk düzgünler boýunça geçýär: talyp tassyklanan mugallym bilen duşuşýar, sapak bolsa düşnükli galýar.',
    sections: [
      {
        heading: 'Katalogda kim bar',
        paragraphs: [
          'Study Place-de diňe tassyklanan profili bolan mugallymlar görünýär. Pending ýa-da incomplete mugallymy bron etmek bolmaýar.',
        ],
      },
      {
        heading: 'Bron düzgünleri',
        paragraphs: [
          'Talyp mugallymyň senenamasyndan boş wagty saýlaýar. Sapak maglumaty platformada galýar: talyp, mugallym, wagt we tema.',
        ],
        bullets: [
          'Diňe Englishcore arkaly bron ediň.',
          'Talypdan ýa-da mugallymdan platformadan daşarda töleg soramaň.',
          'Gelip bilmeseňiz, öňünden ýatyryň.',
          'Syn tamamlanan sapakdan soň ýazylyp bilner.',
        ],
      },
      {
        heading: 'Özüňi alyp baryş düzgünleri',
        paragraphs: [
          'Mugallym tejribäni we şahadatnamalary dogry görkezmeli. Talyplar we mugallymlar hormatly gürleşmeli. Yzarlamak, spam we sapagy platformadan çykarmaga mejbur etmek gadagan, hasap ýapylyp bilner.',
        ],
      },
    ],
    cta: { label: 'Mugallym tap', to: '/study/tutors' },
  },
  payments: {
    title: 'Töleg',
    intro: 'Töleg ýakynda peýda bolar.',
    comingSoon: true,
    sections: [
      {
        heading: 'Häzirki ýagdaý',
        paragraphs: [
          'Onlaýn töleg heniz açyk däl. Checkout taýýar bolanda bu sahypada bahalar, töleg usullary we çekler bolar. Şoňa çenli mugallyma Englishcore-dan daşarda pul ibermäň.',
        ],
      },
    ],
    cta: { label: 'Kömek merkezine dolan', to: '/help' },
  },
}

const EN_BLOG: BlogBundle = {
  title: 'Blog',
  intro: 'Three short guides for students who are starting Englishcore.',
  posts: [
    {
      slug: 'start-with-your-level',
      title: 'Start with your level, not with a guess',
      date: '23 December 2026',
      excerpt:
        'A placement test gives you a CEFR level and a clearer first week of study.',
      sections: [
        {
          heading: 'Why the first step is a level check',
          paragraphs: [
            'Many students open TOEFL Preparation practice before they know whether they are closer to B1 or C1. The tasks then feel either too easy or too sudden.',
            'The Englishcore placement test estimates your CEFR level and saves it on the student profile. That level is the start of the roadmap.',
          ],
        },
        {
          heading: 'What to do after the result',
          paragraphs: [
            'Read the roadmap and practice the skill it names first. If you study with a tutor or teacher, send them the level and the roadmap before the first lesson.',
          ],
        },
      ],
    },
    {
      slug: 'speaking-practice',
      title: 'Speaking practice that you can repeat',
      date: '23 December 2026',
      excerpt:
        'Short speaking tasks work better when you record, review, and try the same skill again.',
      sections: [
        {
          heading: 'Practice in the exam shape',
          paragraphs: [
            'TOEFL Preparation speaking is timed. Listen and Repeat and interview questions ask you to answer clearly, not to give a long speech.',
            'Use the speaking practice on Englishcore, listen back when you can, and repeat the same task type until the answer is easier to start.',
          ],
        },
        {
          heading: 'When to add live speaking',
          paragraphs: [
            'If recorded practice is not enough, join a speaking club or book a tutor. Bring your latest result so the lesson starts from your real level.',
          ],
        },
      ],
    },
    {
      slug: 'study-roadmap',
      title: 'How to use the roadmap after the test',
      date: '23 December 2026',
      excerpt:
        'The roadmap is a study plan. Follow it yourself, or give it to a tutor or teacher.',
      sections: [
        {
          heading: 'The roadmap is the next step',
          paragraphs: [
            'After the placement test, Englishcore gives you a guide and a roadmap. It shows which skills to practice and when extra help is useful.',
            'You do not need to finish every section in one day. Take the next task, check the result, and move on.',
          ],
        },
        {
          heading: 'Study alone or with a teacher',
          paragraphs: [
            'You can follow the roadmap in Study Place on your own. You can also give the result to a tutor on Englishcore or to your teacher, and study from the same plan together.',
          ],
        },
      ],
    },
  ],
}

const RU_BLOG: BlogBundle = {
  title: 'Блог',
  intro: 'Три коротких материала для студентов, которые начинают Englishcore.',
  posts: [
    {
      slug: 'start-with-your-level',
      title: 'Начинайте с уровня, а не с догадки',
      date: '23 декабря 2026',
      excerpt:
        'Placement-тест даёт уровень CEFR и более понятную первую неделю учёбы.',
      sections: [
        {
          heading: 'Почему первый шаг — проверка уровня',
          paragraphs: [
            'Многие студенты открывают практику TOEFL Preparation, ещё не зная, ближе они к B1 или к C1. Тогда задания кажутся либо слишком лёгкими, либо слишком резкими.',
            'Placement-тест Englishcore определяет уровень CEFR и сохраняет его в профиле студента. С этого уровня начинается roadmap.',
          ],
        },
        {
          heading: 'Что делать после результата',
          paragraphs: [
            'Прочитайте roadmap и сначала практикуйте навык, который он называет. Если занимаетесь с репетитором или учителем, отправьте им уровень и roadmap до первого урока.',
          ],
        },
      ],
    },
    {
      slug: 'speaking-practice',
      title: 'Speaking, который можно повторять',
      date: '23 декабря 2026',
      excerpt:
        'Короткие speaking-задания работают лучше, если записать ответ, проверить его и снова взять тот же тип.',
      sections: [
        {
          heading: 'Практика в форме экзамена',
          paragraphs: [
            'Speaking в TOEFL Preparation ограничен по времени. Listen and Repeat и вопросы интервью просят ответить ясно, а не произнести длинную речь.',
            'Используйте speaking-практику на Englishcore, прослушайте ответ, если можете, и повторяйте тот же тип задания, пока начинать ответ не станет проще.',
          ],
        },
        {
          heading: 'Когда добавить живую речь',
          paragraphs: [
            'Если записи мало, зайдите в speaking club или запишитесь к преподавателю. Возьмите последний результат, чтобы урок начался с реального уровня.',
          ],
        },
      ],
    },
    {
      slug: 'study-roadmap',
      title: 'Как пользоваться roadmap после теста',
      date: '23 декабря 2026',
      excerpt:
        'Roadmap — это план учёбы. По нему можно идти самому или отдать его репетитору либо учителю.',
      sections: [
        {
          heading: 'Roadmap — это следующий шаг',
          paragraphs: [
            'После placement-теста Englishcore даёт гид и roadmap. Он показывает, какие навыки практиковать и когда полезна дополнительная помощь.',
            'Не нужно закрывать все разделы за один день. Возьмите следующее задание, посмотрите результат и идите дальше.',
          ],
        },
        {
          heading: 'Учиться самому или с учителем',
          paragraphs: [
            'Roadmap можно проходить в Study Place самостоятельно. Можно также отдать результат репетитору на Englishcore или своему учителю и заниматься по одному плану.',
          ],
        },
      ],
    },
  ],
}

const TM_BLOG: BlogBundle = {
  title: 'Blog',
  intro: 'Englishcore-a başlaýan talyplar üçin üç gysga ýazgy.',
  posts: [
    {
      slug: 'start-with-your-level',
      title: 'Çak bilen däl, derejäňiz bilen başlaň',
      date: '23 dekabr 2026',
      excerpt:
        'Placement synagy CEFR derejesini we has düşnükli ilkinji okuw hepdesini berýär.',
      sections: [
        {
          heading: 'Näme üçin ilkinji ädim derejäni barlamak',
          paragraphs: [
            'Köp talyp B1-e ýakyndygyny ýa-da C1-e ýakyndygyny bilmän TOEFL Preparation praktikasyny açýar. Şonda tabşyryklar ýa örän aňsat, ýa-da birden kyn görünýär.',
            'Englishcore placement synagy CEFR derejesini kesgitleýär we ony talyp profilinde saklaýar. Roadmap şu derejeden başlaýar.',
          ],
        },
        {
          heading: 'Netijeden soň näme etmeli',
          paragraphs: [
            'Roadmap-y okaň we ilki onuň görkezýän ukybyny türgenleşdiriň. Mugallym bilen okaýan bolsaňyz, ilkinji sapakdan öň derejäni we roadmap-y iberiň.',
          ],
        },
      ],
    },
    {
      slug: 'speaking-practice',
      title: 'Gaýtalap bolýan speaking praktikasy',
      date: '23 dekabr 2026',
      excerpt:
        'Gysga speaking tabşyryklary jogaby ýazga alsaňyz, barlasaňyz we şol görnüşi ýene synasaňyz has gowy işleýär.',
      sections: [
        {
          heading: 'Synag görnüşinde praktika',
          paragraphs: [
            'TOEFL Preparation speaking wagty çäkli. Listen and Repeat we interwýu soraglary uzyn çykyş däl, düşnükli jogap soraýar.',
            'Englishcore-daky speaking praktikasyny ulanyň, mümkin bolsa jogaby diňläň we jogaba başlamak aňsatlaşýança şol tabşyryk görnüşini gaýtalaň.',
          ],
        },
        {
          heading: 'Janly gepleşigi haçan goşmaly',
          paragraphs: [
            'Ýazgy ýeterlik bolmasa, speaking club-a goşulyň ýa-da mugallyma ýazylyň. Sapak hakyky derejeden başlar ýaly soňky netijäni alyň.',
          ],
        },
      ],
    },
    {
      slug: 'study-roadmap',
      title: 'Synagdan soň roadmap-y nädip ulanmaly',
      date: '23 dekabr 2026',
      excerpt:
        'Roadmap okuw meýilnamasy. Ony özüňiz ýerine ýetirip bilersiňiz ýa-da mugallyma berip bilersiňiz.',
      sections: [
        {
          heading: 'Roadmap indiki ädim',
          paragraphs: [
            'Placement synagyndan soň Englishcore gollanma we roadmap berýär. Ol haýsy ukyplary türgenleşdirmelidigini we haçan goşmaça kömek peýdalydygyny görkezýär.',
            'Ähli bölümleri bir günde gutarmak hökman däl. Indiki tabşyrygy alyň, netijä serediň we dowam ediň.',
          ],
        },
        {
          heading: 'Özüňiz ýa-da mugallym bilen okamak',
          paragraphs: [
            'Roadmap-y Study Place-de özüňiz geçip bilersiňiz. Netijäni Englishcore mugallymyna ýa-da öz mugallymyňyza berip, şol bir meýilnama boýunça bile okap hem bilersiňiz.',
          ],
        },
      ],
    },
  ],
}

export const INFO_PAGES: Record<LangCode, InfoBundle> = {
  en: EN_INFO,
  ru: RU_INFO,
  tm: TM_INFO,
}

export const BLOG_PAGES: Record<LangCode, BlogBundle> = {
  en: EN_BLOG,
  ru: RU_BLOG,
  tm: TM_BLOG,
}

export const SUPPORT_COPY: Record<
  LangCode,
  {
    title: string
    intro: string
    channelsTitle: string
    formTitle: string
    formHint: string
    name: string
    email: string
    phone: string
    message: string
    send: string
    sending: string
    sent: string
    error: string
  }
> = {
  en: {
    title: 'Contact Support',
    intro:
      'Write to us about an account, a lesson, a booking, or a page that does not work. Include the email on your account and what you already tried.',
    channelsTitle: 'Where to write',
    formTitle: 'Send a support request',
    formHint: 'We usually reply within 30 minutes.',
    name: 'Full name',
    email: 'Email',
    phone: 'Phone',
    message: 'Message',
    send: 'Send request',
    sending: 'Sending…',
    sent: 'Request sent. We will reply soon.',
    error: 'Could not send the request. Try again or email support@englishcore.com.',
  },
  ru: {
    title: 'Поддержка',
    intro:
      'Напишите нам про аккаунт, урок, бронь или страницу, которая не работает. Укажите почту аккаунта и что вы уже пробовали.',
    channelsTitle: 'Куда писать',
    formTitle: 'Отправить запрос в поддержку',
    formHint: 'Обычно отвечаем в течение 30 минут.',
    name: 'Имя',
    email: 'Почта',
    phone: 'Телефон',
    message: 'Сообщение',
    send: 'Отправить',
    sending: 'Отправка…',
    sent: 'Запрос отправлен. Скоро ответим.',
    error: 'Не удалось отправить. Попробуйте ещё раз или напишите на support@englishcore.com.',
  },
  tm: {
    title: 'Goldaw',
    intro:
      'Hasap, sapak, bron ýa-da işlemeýän sahypa barada ýazyň. Hasapdaky e-poçtany we eýýäm synanyşan zatlaryňyzy görkeziň.',
    channelsTitle: 'Nirä ýazmaly',
    formTitle: 'Goldaw haýyşyny ibermek',
    formHint: 'Adatça 30 minudyň içinde jogap berýäris.',
    name: 'Doly ady',
    email: 'E-poçta',
    phone: 'Telefon',
    message: 'Habar',
    send: 'Iber',
    sending: 'Iberilýär…',
    sent: 'Haýyş iberildi. Ýakynda jogap bereris.',
    error: 'Iberip bolmady. Täzeden synanyşyň ýa-da support@englishcore.com salgysyna ýazyň.',
  },
}
