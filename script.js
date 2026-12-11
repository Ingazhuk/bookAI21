// === КОНФИГУРАЦИЯ ИИ ===
const AI_CONFIG = {
    groqKey: window.LOCAL_AI_KEY || '',   // ключ читается из секретного файла
    geminiKey: '',
    groqUrl: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'llama-3.3-70b-versatile'
};

const COVER_PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='90' height='120'><rect width='100%' height='100%' fill='%23e2e8f0'/><text x='45' y='72' font-size='30' text-anchor='middle'>📖</text></svg>";

// === БАЗА МАТЕРИАЛОВ (генерируется, ~120 записей) ===
const TEXTBOOKS = [
    ["Алгебра", "Макарычев", [7, 8, 9], "математика"],
    ["Геометрия", "Атанасян", [7, 8, 9], "математика"],
    ["Математика", "Моро", [1, 2, 3, 4, 5, 6], "математика"],
    ["Физика", "Перышкин", [7, 8, 9], "физика"],
    ["Химия", "Габриелян", [8, 9], "химия"],
    ["Биология", "Пасечник", [6, 7, 8, 9], "биология"],
    ["Русский язык", "Канакина", [1, 2, 3, 4], "русский"],
    ["Русский язык", "Ладыженская", [5, 6, 7], "русский"],
    ["Литература", "Журавлёв", [5, 6, 7, 8, 9, 10, 11], "литература"],
    ["Английский язык", "Биболетова", [2, 3, 4], "английский"],
    ["Английский язык", "Spotlight", [5, 6, 7], "английский"],
    ["История Древнего мира", "Вигасин", [5], "история"],
    ["История России", "Арсентьев", [6, 7, 8, 9], "история"],
    ["Обществознание", "Боголюбов", [6, 7, 8, 9, 10, 11], "обществознание"],
    ["География", "Коринская", [5, 6, 7, 8, 9], "география"],
    ["Информатика", "Босова", [7, 8, 9], "информатика"],
    ["Окружающий мир", "Плешаков", [1, 2, 3, 4], "окружающий"]
];
const OTHER = [
    ["Презентация: Вторая мировая война", "Учитель истории", 11, "презентация", "история"],
    ["Презентация: Основы Python", "Кружок информатики", 8, "презентация", "информатика"],
    ["Презентация: Фотосинтез", "Учитель биологии", 6, "презентация", "биология"],
    ["Презентация: Дроби и доли", "Учитель математики", 4, "презентация", "математика"],
    ["Презентация: Химические реакции", "Учитель химии", 9, "презентация", "химия"],
    ["Презентация: Солнечная система", "Учитель географии", 5, "презентация", "география"],
    ["Презентация: Творчество Пушкина", "Учитель литературы", 6, "презентация", "литература"],
    ["Презентация: Электропроводность", "Учитель физики", 8, "презентация", "физика"],
    ["Доклад: Влияние ИИ на образование", "Иванов А.", 10, "доклад", "информатика"],
    ["Доклад: Космос и человек", "Петрова М.", 7, "доклад", "физика"],
    ["Доклад: Красная книга России", "Сидоров К.", 4, "доклад", "биология"],
    ["Доклад: Загадки числа Пи", "Волков Д.", 8, "доклад", "математика"],
    ["Доклад: Ломоносов — первый русский учёный", "Павлова С.", 6, "доклад", "история"],
    ["Доклад: Экологические проблемы Байкала", "Кузнецова В.", 9, "доклад", "география"],
    ["Проект: Экология города", "9Б класс", 9, "проект", "география"],
    ["Проект: Робототехника", "10А класс", 10, "проект", "информатика"],
    ["Проект: Умная теплица на Arduino", "11А класс", 11, "проект", "информатика"],
    ["Проект: Финансовая грамотность подростка", "10Б класс", 10, "проект", "обществознание"],
    ["Проект: Школьное радио", "8Б класс", 8, "проект", "литература"],
    ["Проект: Моя родословная", "4Б класс", 4, "проект", "история"]
];
const libraryData = [];
let _id = 1;
TEXTBOOKS.forEach(([t, a, grades, subj]) => grades.forEach(g =>
    libraryData.push({ id: _id++, title: `${t} ${g} класс`, author: a, grade: g, type: "учебник", subject: subj, link: "#" })));
OTHER.forEach(([t, a, g, type, subj]) =>
    libraryData.push({ id: _id++, title: t, author: a, grade: g, type, subject: subj, link: "#" }));

const PAGE_SIZE = 9;
let catalogState = { list: [], page: 1 };
const coverCache = {};

document.addEventListener('DOMContentLoaded', () => {
    injectStyles();
    initMobileMenu();
    generateGradeSelectors();
    if (document.getElementById('mainSearchBtn')) setupMainSearch();
    if (document.getElementById('catalogGrid')) setupCatalog();
    if (document.getElementById('footerForm')) setupFooterForm();
    initAIChat();
    setupBookLookupWithCovers();
    initCardButtons();
});

// === СТИЛИ (внедряются из JS, style.css трогать не нужно) ===
function injectStyles() {
    const s = document.createElement('style');
    s.textContent = `
    .card-inner{display:flex;gap:14px;align-items:flex-start}
    .card-cover{flex:0 0 90px;width:90px;height:120px;border-radius:6px;overflow:hidden;border:1px solid var(--border,#e2e8f0);background:#fff}
    .card-cover img{width:100%;height:100%;object-fit:cover;display:block}
    .card-body{flex:1;min-width:0}
    .card-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
    .btn-open{background:var(--primary,#2563eb);color:#fff;border:none;padding:8px 16px;border-radius:10px;font-weight:600;cursor:pointer}
    .btn-open:hover{background:var(--primary-dark,#1d4ed8)}
    .loadmore-wrap{text-align:center;margin-bottom:26px}
    #loadMoreBtn{background:var(--primary,#2563eb);color:#fff;border:none;padding:12px 30px;border-radius:50px;font-weight:600;cursor:pointer}
    #loadMoreBtn:hover{background:var(--primary-dark,#1d4ed8)}
    .catalog-counter{color:#64748b;margin:16px 0 8px}
    .ai-badge{display:inline-block;background:#eef2ff;color:#3730a3;border:1px solid #c7d2fe;padding:4px 12px;border-radius:20px;font-size:.85rem;margin-bottom:12px}
    @media(max-width:768px){.card-inner{flex-direction:column}.card-cover{width:100%;height:170px}.card-cover img{object-fit:contain}}`;
    document.head.appendChild(s);
}

// === ГЕНЕРАЦИЯ КРАСИВОЙ ОБЛОЖКИ БЕЗ ИНТЕРНЕТА ===
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function wrapText(str, max) {
    const words = String(str).split(/\s+/); const lines = []; let cur = '';
    words.forEach(w => {
        if ((cur + ' ' + w).trim().length > max) { if (cur) lines.push(cur); cur = w; }
        else cur = (cur + ' ' + w).trim();
    });
    if (cur) lines.push(cur);
    return lines.slice(0, 3);
}
function makeCoverSvg(b) {
    const palettes = [
        ['#4338ca', '#818cf8'], ['#0e7490', '#67e8f9'], ['#15803d', '#86efac'],
        ['#b91c1c', '#fca5a5'], ['#9d174d', '#f9a8d4'], ['#1d4ed8', '#93c5fd'],
        ['#92400e', '#fcd34d'], ['#6d28d9', '#c4b5fd'], ['#0f766e', '#99f6e4'], ['#334155', '#cbd5e1']
    ];
    const map = [['математика', 0], ['физика', 1], ['химия', 2], ['биология', 2], ['русский', 3],
                 ['литература', 4], ['английский', 5], ['история', 6], ['обществознание', 7],
                 ['география', 8], ['информатика', 9], ['окружающий', 1]];
    let pi = -1;
    map.forEach(([k, i]) => { if (pi < 0 && (b.subject || '').includes(k)) pi = i; });
    if (pi < 0) pi = b.id % palettes.length;
    const [c1, c2] = palettes[pi];
    const icons = { 'учебник': '📘', 'презентация': '📽️', 'доклад': '📄', 'проект': '🧩' };
    const lines = wrapText(b.title, 14);
    const texts = lines.map((l, i) =>
        `<text x='100' y='${120 + i * 26}' font-size='19' font-weight='bold' fill='#ffffff' text-anchor='middle' font-family='Arial'>${esc(l)}</text>`).join('');
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='280'>` +
        `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>` +
        `<stop offset='0' stop-color='${c1}'/><stop offset='1' stop-color='${c2}'/></linearGradient></defs>` +
        `<rect width='200' height='280' fill='url(#g)'/>` +
        `<rect x='8' y='8' width='184' height='264' rx='10' fill='none' stroke='rgba(255,255,255,0.35)' stroke-width='2'/>` +
        `<text x='100' y='72' font-size='40' text-anchor='middle'>${icons[b.type] || '📖'}</text>` +
        texts +
        `<text x='100' y='254' font-size='13' fill='rgba(255,255,255,0.85)' text-anchor='middle' font-family='Arial'>${esc(b.author)}</text></svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

// === СЛУЖЕБНЫЕ ===
function idxOf(b) { return `${b.title} ${b.author} ${b.type} ${b.grade} ${b.subject}`.toLowerCase(); }
function tokens(idx) { return idx.split(/[^a-zа-яё0-9]+/).filter(Boolean); }
function fuzz(t, w) {
    if (t.includes(w)) return true;
    if (t.length >= 4 && w.includes(t)) return true;
    return t.startsWith(w.slice(0, Math.max(4, w.length - 2))) || w.startsWith(t.slice(0, Math.max(4, t.length - 2)));
}
const STOP = new Set(['класс', 'класса', 'классе', 'учебник', 'учебники', 'книга', 'книги', 'найти', 'показать', 'нужен', 'нужна', 'про', 'по', 'скачать', 'онлайн', 'мне', 'для', 'и', 'в', 'за']);
function localSearch(query, g) {
    let words = query.toLowerCase().split(/\s+/).filter(w => w && !STOP.has(w));
    if (!words.length) words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return libraryData.map(b => {
        const toks = tokens(idxOf(b));
        const m = words.filter(w => toks.some(t => fuzz(t, w))).length;
        return { b, m };
    }).filter(x => x.m === words.length && (g === 'all' || x.b.grade == g)).map(x => x.b);
}

// === ЗАПРОСЫ К НЕЙРОСЕТЯМ ===
function groqKeyOk() { return AI_CONFIG.groqKey && AI_CONFIG.groqKey.startsWith('gsk_'); }
async function groqChat(messages, maxTokens) {
    const res = await fetch(AI_CONFIG.groqUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + AI_CONFIG.groqKey },
        body: JSON.stringify({ model: AI_CONFIG.model, messages, max_tokens: maxTokens })
    });
    if (!res.ok) throw new Error('Groq HTTP ' + res.status);
    const d = await res.json();
    const t = d.choices && d.choices[0] && d.choices[0].message ? d.choices[0].message.content : null;
    if (!t) throw new Error('Groq empty');
    return t;
}
async function geminiChat(prompt) {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' + AI_CONFIG.geminiKey;
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: 'Ты школьный ассистент. Отвечай кратко, по делу, на русском.\n\n' + prompt }] }],
            generationConfig: { maxOutputTokens: 250 }
        })
    });
    if (!res.ok) throw new Error('Gemini HTTP ' + res.status);
    const d = await res.json();
    const t = d.candidates && d.candidates[0] && d.candidates[0].content.parts[0].text;
    if (!t) throw new Error('Gemini empty');
    return t;
}

// === ОФЛАЙН-АССИСТЕНТ (последний запасной вариант) ===
const OFFLINE_KB = [
    { k: ['деепричаст', 'оборот'], a: 'Деепричастие отвечает на вопросы «что делая? что сделав?» и обозначает добавочное действие: читая, прочитав. Деепричастный оборот — это деепричастие с зависимыми словами: «читая книгу, он улыбался». И то и другое всегда обособляется запятыми.' },
    { k: ['причаст', 'причастный'], a: 'Причастие отвечает на вопросы «какой? что делающий? что сделавший?» и обозначает признак по действию: «книга, лежащая на столе». Причастие с зависимыми словами образует причастный оборот; он обособляется запятыми, если стоит после определяемого слова.' },
    { k: ['пифагор'], a: 'Теорема Пифагора: в прямоугольном треугольнике квадрат гипотенузы равен сумме квадратов катетов: a² + b² = c².' },
    { k: ['граф'], a: 'Граф — математическая модель из вершин и рёбер (связей). Графы применяются в информатике для описания сетей, маршрутов и социальных связей.' },
    { k: ['фотосинтез'], a: 'Фотосинтез — процесс, при котором растения на свету превращают углекислый газ и воду в глюкозу, выделяя кислород.' },
    { k: ['дроб'], a: 'Дробь — часть числа: в дроби a/b число a — числитель (сколько частей взяли), b — знаменатель (на сколько частей делили целое).' },
    { k: ['процент'], a: 'Процент — сотая часть числа. Чтобы найти процент от числа, умножь число на процент и раздели на 100.' },
    { k: ['ом', 'ток', 'напряжен'], a: 'Закон Ома: сила тока на участке цепи прямо пропорциональна напряжению и обратно пропорциональна сопротивлению: I = U / R.' },
    { k: ['архимед', 'плавуч', 'рычаг'], a: 'Закон Архимеда: на тело, погружённое в жидкость, действует выталкивающая сила, равная весу вытесненной жидкости.' },
    { k: ['войн', '1941', '1945', 'побед'], a: 'Великая Отечественная война длилась с 22 июня 1941 года по 9 мая 1945 года и завершилась победой СССР над нацистской Германией.' },
    { k: ['план', 'доклад', 'сочинен', 'эссе'], a: 'План доклада или сочинения: 1) введение и актуальность; 2) основная часть с примерами; 3) практическая часть; 4) вывод; 5) список источников.' },
    { k: ['нейросет', 'искусствен', 'интеллект'], a: 'Искусственный интеллект — способность программ решать задачи, требующие человеческого мышления: понимать текст, речь, изображения. Нейросеть — математическая модель, обученная на примерах.' },
    { k: ['алгоритм'], a: 'Алгоритм — точная последовательность действий, приводящая к результату. Свойства: дискретность, понятность, результативность, конечность, массовость.' },
    { k: ['пушк'], a: 'Александр Сергеевич Пушкин (1799–1837) — поэт, основатель современного русского языка. Произведения: «Евгений Онегин», «Капитанская дочка», «Руслан и Людмила».' },
    { k: ['ломоносов'], a: 'Михаил Васильевич Ломоносов (1711–1765) — первый русский учёный мирового значения: химия, физика, история, поэзия; основал Московский университет.' },
    { k: ['менделеев', 'периодич'], a: 'Дмитрий Иванович Менделеев в 1869 году открыл периодический закон и создал периодическую таблицу химических элементов.' },
    { k: ['клетк'], a: 'Клетка — элементарная единица живого. Основные части: мембрана (защита), цитоплазма (внутренняя среда), ядро (хранит наследственную информацию).' },
    { k: ['существительн'], a: 'Имя существительное — часть речи, обозначающая предмет и отвечающая на вопросы «кто? что?». Изменяется по падежам, числам и родам.' },
    { k: ['глагол'], a: 'Глагол — часть речи, обозначающая действие и отвечающая на вопросы «что делать? что делает?». Изменяется по временам, лицам и числам.' },
    { k: ['уровнен'], a: 'Уравнение — равенство, содержащее неизвестное, обозначенное буквой. Решить уравнение — найти все значения неизвестного, при которых равенство верно.' },
    { k: ['площад', 'периметр'], a: 'Площадь прямоугольника: S = a · b. Периметр прямоугольника: P = 2(a + b). Площадь треугольника: S = ½ · a · h.' },
    { k: ['круговорот', 'осадк', 'испарен'], a: 'Круговорот воды: под лучами солнца вода испаряется, конденсируется в облаках, выпадает осадками и возвращается в океаны и на сушу.' },
    { k: ['конституц'], a: 'Конституция — основной закон государства. Действующая Конституция Российской Федерации принята 12 декабря 1993 года.' },
    { k: ['интернет', 'браузер', 'сайт', 'http'], a: 'Интернет — всемирная сеть компьютеров. Сайты обмениваются данными по протоколу HTTP/HTTPS, а браузер отображает страницы, собранные из HTML, CSS и JavaScript.' }
];
function offlineAnswer(q) {
    const tokens = q.toLowerCase().split(/[^a-zа-яё0-9]+/).filter(Boolean);
    let best = null, bestScore = 0;
    OFFLINE_KB.forEach(it => {
        let sc = 0;
        it.k.forEach(k => {
            if (tokens.some(t => (k.length >= 3 ? t.startsWith(k) : t === k))) sc++;
        });
        if (sc > bestScore) { bestScore = sc; best = it; }
    });
    if (best) return best.a;
    return 'В офлайн-режиме у меня пока нет ответа на этот вопрос. Нейросети недоступны из этой сети: подключи интернет через телефон — и я отвечу на всё. Офлайн я знаю: деепричастие и причастие, теорему Пифагора, проценты, закон Ома, Пушкина, Ломоносова, клетку, алгоритмы, план доклада.';
}

// === ИИ-РАЗБОР ЗАПРОСА ДЛЯ ПОИСКА ===
async function aiParseQuery(query) {
    if (!groqKeyOk()) return null;
    try {
        const text = await groqChat([
            { role: 'system', content: 'Ты модуль поиска школьной платформы. Ответь СТРОГО одним JSON: {"subject":"ключевое слово предмета или null","grade":число или null,"type":"учебник|презентация|доклад|проект или null"}' },
            { role: 'user', content: query }
        ], 60);
        const json = text.match(/\{[\s\S]*\}/);
        return json ? JSON.parse(json[0]) : null;
    } catch (e) { return null; }
}

// === ПОИСК НА ГЛАВНОЙ ===
function setupMainSearch() {
    const btn = document.getElementById('mainSearchBtn');
    const input = document.getElementById('mainSearch');
    const grade = document.getElementById('mainGradeFilter');
    const results = document.getElementById('mainResults');
    if (!btn || !input || !results) return;

    const run = async () => {
        const query = input.value.trim();
        const g = grade ? grade.value : 'all';
        results.innerHTML = '';
        if (!query) { results.innerHTML = '<p style="text-align:center;color:#666">Введите запрос</p>'; return; }
        results.innerHTML = '<p style="text-align:center;color:#64748b">🤖 ИИ анализирует запрос...</p>';

        let list = [], badge = '';
        const ai = await aiParseQuery(query);
        if (ai) {
            list = libraryData.filter(b => {
                const okT = !ai.type || b.type === ai.type;
                const okG = !ai.grade || b.grade == ai.grade;
                const okS = !ai.subject || tokens(idxOf(b)).some(t => fuzz(t, String(ai.subject).toLowerCase()));
                return okT && okG && okS;
            });
            if (g !== 'all') list = list.filter(b => b.grade == g);
            if (list.length) badge = '🤖 ИИ понял: ' + [ai.subject, ai.grade ? ai.grade + ' класс' : null, ai.type].filter(Boolean).join(', ');
        }
        if (!list.length) {
            list = localSearch(query, g);
            badge = ai ? '🤖 Точных совпадений нет — показан строгий локальный поиск' : '🔎 Локальный поиск (ИИ недоступен — офлайн-режим)';
        }
        results.innerHTML = '';
        const bDiv = document.createElement('div');
        bDiv.className = 'ai-badge'; bDiv.style.gridColumn = '1/-1'; bDiv.textContent = badge;
        results.appendChild(bDiv);
        if (!list.length) {
            const p = document.createElement('p');
            p.style.textAlign = 'center';
            p.textContent = 'Ничего не найдено. Попробуйте другой запрос.';
            results.appendChild(p);
            return;
        }
        list.slice(0, 30).forEach(b => results.appendChild(makeCard(b)));
        loadCovers(results);
    };
    btn.addEventListener('click', run);
    input.addEventListener('keypress', e => { if (e.key === 'Enter') run(); });
}

// === КАРТОЧКА: обложка появляется МГНОВЕННО (своя), сверху — настоящая из интернета ===
function makeCard(b) {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
        <div class="card-inner">
            <div class="card-cover"><img data-cover="${b.title} ${b.author}" src="${makeCoverSvg(b)}" alt="Обложка: ${b.title}"></div>
            <div class="card-body">
                <h3>${b.title}</h3>
                <p class="meta">Автор: ${b.author} | Класс: ${b.grade}</p>
                <span class="type">${b.type}</span>
                <div class="card-actions">
                    <button class="btn-open" data-id="${b.id}">Открыть →</button>
                    <button class="btn-info" data-id="${b.id}">📖 Инфо</button>
                </div>
            </div>
        </div>`;
    return card;
}

function loadCovers(container) {
    const imgs = Array.from(container.querySelectorAll('img[data-cover]'));
    let i = 0;
    const next = () => {
        if (i >= imgs.length) return;
        const img = imgs[i++];
        const q = img.getAttribute('data-cover');
        if (coverCache[q]) { img.src = coverCache[q]; next(); return; }
        searchBookInfo(q, books => {
            const url = books && books[0] ? books[0].coverImage : null;
            if (url && url !== COVER_PLACEHOLDER) { coverCache[q] = url; img.src = url; }
            setTimeout(next, 150);
        });
    };
    next();
}

function initCardButtons() {
    document.addEventListener('click', e => {
        const openBtn = e.target.closest('.btn-open');
        const infoBtn = e.target.closest('.btn-info');
        if (openBtn) {
            const b = libraryData.find(x => x.id === Number(openBtn.dataset.id));
            if (b) openMaterial(b);
        } else if (infoBtn) {
            const b = libraryData.find(x => x.id === Number(infoBtn.dataset.id));
            if (b) showBookInfoModal(b);
        }
    });
}
function openMaterial(b) {
    if (b.link && b.link !== '#') { window.open(b.link, '_blank'); return; }
    if (b.type !== 'учебник') {
        // Презентации, доклады и проекты в Google Books не хранятся — сразу ищем в сети
        window.open('https://yandex.ru/search/?text=' + encodeURIComponent(`${b.title} ${b.author} ${b.type} скачать смотреть онлайн`), '_blank');
        return;
    }
    searchBookInfo(`${b.title} ${b.author}`, books => {
        if (books && books[0] && books[0].infoLink) window.open(books[0].infoLink, '_blank');
        else window.open('https://yandex.ru/search/?text=' + encodeURIComponent(`${b.title} ${b.author} учебник скачать онлайн`), '_blank');
    });
}

// === КАТАЛОГ С ПАГИНАЦИЕЙ ===
function setupCatalog() {
    const grid = document.getElementById('catalogGrid');
    if (!grid) return;
    let more = document.getElementById('loadMoreBtn');
    let counter = document.getElementById('catalogCounter');
    if (!more) {
        const wrap = document.createElement('div'); wrap.className = 'loadmore-wrap';
        counter = document.createElement('p'); counter.id = 'catalogCounter'; counter.className = 'catalog-counter';
        more = document.createElement('button'); more.id = 'loadMoreBtn'; more.textContent = 'Показать ещё ↓';
        wrap.append(counter, more);
        grid.after(wrap);
    }
    if (!counter) {
        counter = document.createElement('p'); counter.id = 'catalogCounter'; counter.className = 'catalog-counter';
        more.before(counter);
    }
    more.addEventListener('click', () => { catalogState.page++; renderCatalogPage(grid, true); });

    catalogState.list = libraryData.slice();
    catalogState.page = 1;
    renderCatalogPage(grid, false);

    const applyBtn = document.getElementById('applyFilters');
    if (applyBtn) applyBtn.addEventListener('click', () => {
        const q = (document.getElementById('catalogSearch')?.value || '').toLowerCase().trim();
        const t = document.getElementById('typeFilter')?.value || 'all';
        const g = document.getElementById('catalogGradeFilter')?.value || 'all';
        catalogState.list = libraryData.filter(b =>
            (b.title + ' ' + b.author).toLowerCase().includes(q) &&
            (t === 'all' || b.type === t) &&
            (g === 'all' || b.grade == g));
        catalogState.page = 1;
        renderCatalogPage(grid, false);
    });
}
function renderCatalogPage(grid, append) {
    const start = append ? (catalogState.page - 1) * PAGE_SIZE : 0;
    const end = catalogState.page * PAGE_SIZE;
    if (!append) grid.innerHTML = '';
    if (!catalogState.list.length) grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:#666">Материалы не найдены</p>';
    else catalogState.list.slice(start, end).forEach(b => grid.appendChild(makeCard(b)));
    loadCovers(grid);
    const shown = Math.min(catalogState.page * PAGE_SIZE, catalogState.list.length);
    const counter = document.getElementById('catalogCounter');
    const more = document.getElementById('loadMoreBtn');
    if (counter) counter.textContent = `Показано ${shown} из ${catalogState.list.length}`;
    if (more) more.style.display = shown >= catalogState.list.length ? 'none' : 'inline-block';
}

// === МЕЛОЧИ ===
function initMobileMenu() {
    const burger = document.querySelector('.burger');
    const nav = document.querySelector('.nav-links');
    if (burger && nav) {
        burger.addEventListener('click', () => nav.classList.toggle('open'));
        // закрываем меню после выбора пункта
        nav.querySelectorAll('a').forEach(a =>
            a.addEventListener('click', () => nav.classList.remove('open')));
    }
}
function generateGradeSelectors() {
    [document.getElementById('mainGradeFilter'), document.getElementById('catalogGradeFilter')].forEach(sel => {
        if (!sel) return;
        if (!sel.querySelector('option[value="all"]')) {
            const o = document.createElement('option'); o.value = 'all'; o.textContent = 'Все классы';
            sel.insertBefore(o, sel.firstChild);
        }
        if (sel.querySelector('option[value="1"]')) return;
        for (let i = 1; i <= 11; i++) {
            const o = document.createElement('option'); o.value = i; o.textContent = `${i} класс`;
            sel.appendChild(o);
        }
    });
}
function setupFooterForm() {
    const form = document.getElementById('footerForm');
    if (!form) return;
    form.addEventListener('submit', e => {
        e.preventDefault();
        const btn = form.querySelector('button');
        const t = btn.textContent;
        btn.textContent = '✅ Готово!'; btn.disabled = true;
        setTimeout(() => { btn.textContent = t; btn.disabled = false; form.reset(); }, 2000);
    });
}

// === ИИ-ЧАТ С ТРОЙНОЙ ЗАЩИТОЙ ===
function initAIChat() {
    const toggle = document.getElementById('chatToggle');
    const close = document.getElementById('chatClose');
    const win = document.getElementById('chatWindow');
    const input = document.getElementById('chatInput');
    const send = document.getElementById('chatSend');
    const msgs = document.getElementById('chatMessages');
    if (!toggle || !win || !input || !send || !msgs) return;
    toggle.addEventListener('click', () => win.classList.remove('hidden'));
    if (close) close.addEventListener('click', () => win.classList.add('hidden'));
    const sendMsg = () => {
        const txt = input.value.trim();
        if (!txt) return;
        appendMsg(txt, 'user', msgs);
        input.value = '';
        appendMsg('⏳ Думаю...', 'bot', msgs);
        callAI(txt, res => {
            const load = msgs.lastElementChild;
            if (load && load.textContent === '⏳ Думаю...') load.remove();
            appendMsg(res, 'bot', msgs);
        });
    };
    send.addEventListener('click', sendMsg);
    input.addEventListener('keypress', e => { if (e.key === 'Enter') sendMsg(); });
    if (!msgs.children.length) appendMsg('Привет! Я ИИ-ассистент «УчебникAI». Помогу найти учебник, объяснить тему или составить план доклада.', 'bot', msgs);
}
function appendMsg(txt, sender, container) {
    const div = document.createElement('div');
    div.className = `message ${sender}`;
    div.textContent = txt;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

// === ЗАПАСНАЯ НЕЙРОСЕТЬ БЕЗ КЛЮЧА И РЕГИСТРАЦИИ (Pollinations) ===
async function pollinationsChat(prompt) {
    const res = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: 'openai',
            messages: [
                { role: 'system', content: 'Ты школьный ассистент. Отвечай кратко, по делу, на русском.' },
                { role: 'user', content: prompt }
            ]
        })
    });
    if (!res.ok) throw new Error('Pollinations HTTP ' + res.status);
    const d = await res.json();
    const t = d.choices && d.choices[0] && d.choices[0].message ? d.choices[0].message.content : null;
    if (!t) throw new Error('Pollinations: пустой ответ');
    return t;
}

// === ЧАТ: Groq → Pollinations → Gemini → офлайн-база ===
async function callAI(prompt, cb) {
    if (groqKeyOk()) {
        try {
            cb(await groqChat([
                { role: 'system', content: 'Ты школьный ассистент. Отвечай кратко, по делу, на русском.' },
                { role: 'user', content: prompt }
            ], 250));
            return;
        } catch (e) { console.warn('Groq недоступен:', e.message); }
    }
    try { cb(await pollinationsChat(prompt)); return; }
    catch (e) { console.warn('Pollinations недоступен:', e.message); }
    if (AI_CONFIG.geminiKey) {
        try { cb(await geminiChat(prompt)); return; }
        catch (e) { console.warn('Gemini недоступен:', e.message); }
    }
    cb('⚡ Офлайн-режим (нейросети недоступны из этой сети): ' + offlineAnswer(prompt));
}

// === GOOGLE BOOKS API ===
async function searchBookInfo(query, callback) {
    try {
        const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=5&langRestrict=ru`;
        const response = await fetch(url);
        const data = await response.json();
        if (!data.items || !data.items.length) { callback(null); return; }
        callback(data.items.map(item => ({
            title: item.volumeInfo.title || 'Без названия',
            authors: item.volumeInfo.authors?.join(', ') || 'Неизвестен',
            publisher: item.volumeInfo.publisher || 'Не указано',
            publishedDate: item.volumeInfo.publishedDate?.substring(0, 4) || 'Н/д',
            description: item.volumeInfo.description ? item.volumeInfo.description.substring(0, 200) + '...' : 'Описание отсутствует',
            coverImage: item.volumeInfo.imageLinks?.thumbnail || COVER_PLACEHOLDER,
            infoLink: item.volumeInfo.infoLink || '#',
            isbn: item.volumeInfo.industryIdentifiers?.[0]?.identifier || 'Н/д'
        })));
    } catch (err) {
        console.warn('Google Books недоступен:', err.message);
        callback(null);
    }
}

// === БЛОК «НАЙТИ ИНФОРМАЦИЮ О КНИГЕ» ===
function setupBookLookupWithCovers() {
    const lookupBtn = document.getElementById('bookLookupBtn');
    const lookupInput = document.getElementById('bookLookupInput');
    if (!lookupBtn || !lookupInput) return;
    lookupBtn.addEventListener('click', () => {
        const query = lookupInput.value.trim();
        if (!query) { alert('Введите название книги, автора или ISBN'); return; }
        const box = document.getElementById('bookLookupResults');
        if (!box) return;
        box.innerHTML = '<p style="text-align:center;color:var(--text-muted)">🔍 Ищу информацию...</p>';
        searchBookInfo(query, books => {
            box.innerHTML = '';
            if (!books || !books.length) { box.innerHTML = '<p style="text-align:center;color:var(--text-muted)">Информация не найдена (возможно, нет связи с Google Books).</p>'; return; }
            books.forEach(book => {
                const card = document.createElement('div');
                card.className = 'card book-info-card';
                card.innerHTML = `
                    <div class="book-cover-container"><img src="${book.coverImage}" alt="Обложка" class="book-cover" onerror="this.src='${COVER_PLACEHOLDER}'"></div>
                    <div class="book-details">
                        <h3>${book.title}</h3>
                        <p class="meta"><strong>Автор:</strong> ${book.authors}</p>
                        <p class="meta"><strong>Издательство:</strong> ${book.publisher}, ${book.publishedDate}</p>
                        <p class="meta"><strong>ISBN:</strong> ${book.isbn}</p>
                        <p class="book-desc">${book.description}</p>
                        <a href="${book.infoLink}" target="_blank" class="btn-link">Подробнее →</a>
                    </div>`;
                box.appendChild(card);
            });
        });
    });
    lookupInput.addEventListener('keypress', e => { if (e.key === 'Enter') lookupBtn.click(); });
}

// === МОДАЛЬНОЕ ОКНО ===
// === АВТОМАТИЧЕСКОЕ ОПИСАНИЕ МАТЕРИАЛА ДЛЯ КАРТОЧКИ ===
function localDescription(b) {
    const topic = b.title.includes(':') ? b.title.split(':')[1].trim() : b.title;
    const subj = b.subject || 'школьный предмет';
    if (b.type === 'учебник') return `Учебник «${b.title}» (автор ${b.author}) входит в школьную программу по предмету «${subj}» для ${b.grade} класса. Содержит теорию, разобранные примеры и упражнения для закрепления материала.`;
    if (b.type === 'презентация') return `Учебная презентация «${topic}» для ${b.grade} класса. Наглядный материал к уроку по предмету «${subj}»: схемы, иллюстрации и основные определения темы.`;
    if (b.type === 'доклад') return `Доклад «${topic}» (${b.author}, ${b.grade} класс) по направлению «${subj}». Работа содержит введение, основную часть с примерами и выводы.`;
    if (b.type === 'проект') return `Школьный проект «${topic}» (${b.author}, ${b.grade} класс) по направлению «${subj}». Исследовательская работа с практической частью и результатами.`;
    return b.title;
}

// === МОДАЛЬНОЕ ОКНО: ЛОКАЛЬНАЯ КАРТОЧКА СРАЗУ + GOOGLE BOOKS СВЕРХУ (ЕСЛИ ДОСТУПЕН) ===
function showBookInfoModal(b) {
    let modal = document.getElementById('bookInfoModal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'bookInfoModal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header"><h2>Информация о материале</h2><button class="modal-close">&times;</button></div>
            <div class="modal-body">
                <div class="modal-book-view">
                    <img src="${makeCoverSvg(b)}" alt="Обложка" class="modal-book-cover">
                    <div class="modal-book-info">
                        <h3>${b.title}</h3>
                        <p><strong>Автор:</strong> ${b.author}</p>
                        <p><strong>Класс:</strong> ${b.grade}</p>
                        <p><strong>Тип материала:</strong> ${b.type}</p>
                        <p><strong>Предмет:</strong> ${b.subject || '—'}</p>
                        <p><strong>Описание:</strong></p>
                        <p class="modal-desc">${localDescription(b)}</p>
                        <div class="modal-extra" style="margin-top:12px"></div>
                    </div>
                </div>
            </div>
        </div>`;
    document.body.appendChild(modal);

    const extra = modal.querySelector('.modal-extra');
    if (b.type === 'учебник') {
        extra.innerHTML = '<p style="color:#64748b;font-size:.85rem">🔍 Проверяю базу Google Books...</p>';
        searchBookInfo(`${b.title} ${b.author}`, books => {
            if (!modal.isConnected) return;
            if (books && books.length) {
                const g = books[0];
                const cover = modal.querySelector('.modal-book-cover');
                if (cover && g.coverImage) cover.src = g.coverImage;
                extra.innerHTML = `
                    <p><strong>Издательство:</strong> ${g.publisher}, ${g.publishedDate}</p>
                    <p><strong>ISBN:</strong> ${g.isbn}</p>
                    <a href="${g.infoLink}" target="_blank" class="btn-link" style="display:inline-block;margin-top:8px">Открыть в Google Books →</a>`;
            } else {
                extra.innerHTML = '<p style="color:#64748b;font-size:.85rem">📡 Google Books из этой сети недоступен — показана карточка локальной базы платформы.</p>';
            }
        });
    } else {
        extra.innerHTML = '<p style="color:#64748b;font-size:.85rem">📄 Это школьный материал (не изданная книга), поэтому он хранится в локальной базе платформы.</p>';
    }

    modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
}