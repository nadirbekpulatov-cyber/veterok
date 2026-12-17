// Строки RU/UZ (узбекская латиница). UZ не вычитан носителем — см. «Открытые вопросы» в PRD.
export const STR = {
  ru: {
    rotate: 'Поверните устройство горизонтально',
    play: 'Играть', adults: 'Для взрослых', exit: 'Выход (удерживайте)',
    cal_silence: 'Тишина. Посидите тихо 2 секунды.',
    cal_blow: 'Теперь подуйте на парус, как на свечку. Устройство — в 10–20 см от рта.',
    cal_fail: 'Дыхание не слышно. Поднесите устройство ближе ко рту и повторите.',
    mic_off: 'Микрофон не включён. Играем рукой: держите палец на экране, пока лодка плывёт.',
    warm: 'Разминка. Вдох носом, выдох ртом медленно.',
    inhale: 'Вдох носом', hold: 'Пауза', exhale: 'Выдох ртом, тихо',
    ready: 'Дуйте на парус ровно и спокойно',
    attempt: 'Попытка {n} из {m}',
    rest: 'Отдохните: дышите как обычно',
    done: 'Занятие закончено. На острове новый предмет.',
    best: 'Самый долгий ровный выдох: {s} с',
    limit: 'На сегодня хватит. Следующее занятие откроет взрослый.',
    gate_q: 'Вопрос для взрослого: {a} + {b} = ?', gate_btn: 'Войти', gate_wrong: 'Неверно. Попробуйте ещё раз.',
    panel: 'Для взрослых', close: 'Закрыть',
    s_lang: 'Язык', s_level: 'Целевой выдох, секунд', s_perday: 'Занятий в день', s_sens: 'Чувствительность',
    sens_low: 'Низкая', sens_mid: 'Средняя', sens_high: 'Высокая', s_sound: 'Звук', on: 'Вкл', off: 'Выкл',
    s_mic: 'Режим', mic_mode: 'Микрофон', touch_mode: 'Палец (без микрофона)',
    chart: 'Лучший ровный выдох по дням, секунды', baseline: 'первое занятие',
    empty: 'Занятий ещё не было. Первое — на 5 минут.',
    print: 'Печать', clear: 'Стереть данные', clear_ask: 'Стереть журнал занятий на этом устройстве?',
    disclaimer: 'Игра тренирует речевое дыхание, а не лечит. При астме, болезнях носа и горла и после болезни сначала спросите врача. Звук и видео не записываются.',
    sessions: 'Занятия', col_date: 'Дата', col_best: 'Лучший, с', col_ok: 'Дошли до острова',
  },
  uz: {
    rotate: 'Qurilmani yotiq holatga buring',
    play: 'Oʻynash', adults: 'Kattalar uchun', exit: 'Chiqish (bosib turing)',
    cal_silence: 'Sokinlik. 2 soniya jim turing.',
    cal_blow: 'Endi yelkanga shamga puflagandek puflang. Qurilma ogʻizdan 10–20 sm uzoqlikda.',
    cal_fail: 'Nafas eshitilmadi. Qurilmani ogʻizga yaqinroq tutib, qaytaring.',
    mic_off: 'Mikrofon yoqilmagan. Qoʻl bilan oʻynaymiz: qayiq suzayotganda barmoqni ekranda ushlab turing.',
    warm: 'Mashq. Burundan nafas oling, ogʻizdan sekin chiqaring.',
    inhale: 'Burundan nafas oling', hold: 'Tanaffus', exhale: 'Ogʻizdan sekin chiqaring',
    ready: 'Yelkanga tekis va sokin puflang',
    attempt: '{m} tadan {n}-urinish',
    rest: 'Dam oling: odatdagidek nafas oling',
    done: 'Mashgʻulot tugadi. Orolda yangi buyum paydo boʻldi.',
    best: 'Eng uzun tekis nafas chiqarish: {s} s',
    limit: 'Bugunga yetarli. Keyingi mashgʻulotni kattalar ochadi.',
    gate_q: 'Kattalar uchun savol: {a} + {b} = ?', gate_btn: 'Kirish', gate_wrong: 'Notoʻgʻri. Yana urinib koʻring.',
    panel: 'Kattalar uchun', close: 'Yopish',
    s_lang: 'Til', s_level: 'Maqsad: nafas chiqarish, soniya', s_perday: 'Kuniga mashgʻulot', s_sens: 'Sezgirlik',
    sens_low: 'Past', sens_mid: 'Oʻrtacha', sens_high: 'Yuqori', s_sound: 'Ovoz', on: 'Yoqilgan', off: 'Oʻchirilgan',
    s_mic: 'Rejim', mic_mode: 'Mikrofon', touch_mode: 'Barmoq (mikrofonsiz)',
    chart: 'Kunlar boʻyicha eng uzun tekis nafas chiqarish, soniya', baseline: 'birinchi mashgʻulot',
    empty: 'Hali mashgʻulot boʻlmagan. Birinchisi — 5 daqiqa.',
    print: 'Chop etish', clear: 'Maʼlumotni oʻchirish', clear_ask: 'Shu qurilmadagi mashgʻulotlar jurnali oʻchirilsinmi?',
    disclaimer: 'Oʻyin nutq nafasini mashq qildiradi, davolamaydi. Astma, burun-tomoq kasalliklari va kasallikdan keyin avval shifokorga murojaat qiling. Ovoz va video yozilmaydi.',
    sessions: 'Mashgʻulotlar', col_date: 'Sana', col_best: 'Eng yaxshi, s', col_ok: 'Orolga yetdi',
  },
};

let lang = 'ru';
export const setLang = (l) => { lang = STR[l] ? l : 'ru'; document.documentElement.lang = lang === 'uz' ? 'uz' : 'ru'; };
export const getLang = () => lang;
export function t(key, vars = {}) {
  const s = (STR[lang] && STR[lang][key]) ?? STR.ru[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
