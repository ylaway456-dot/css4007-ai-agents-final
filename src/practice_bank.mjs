// New items are original variants. PDF pages identify topic references. Answer indices start at 0.
export const practiceBank = [
  {
    "id": 101,
    "topic": "powers",
    "difficulty": "easy",
    "question": "Упростите 5² · 5³.",
    "options": [
      "5^6",
      "5^5",
      "25^5",
      "5^1"
    ],
    "correctAnswer": 1,
    "subtopic": "Произведение степеней",
    "solution": [
      "Основание одинаковое. Складываем показатели.",
      "5² · 5³ = 5⁵."
    ],
    "source": {
      "type": "original",
      "title": "Timfy",
      "pdfPage": null
    }
  },
  {
    "id": 102,
    "topic": "powers",
    "difficulty": "medium",
    "question": "Решите 3^x = 81.",
    "options": [
      "2",
      "3",
      "4",
      "5"
    ],
    "correctAnswer": 2,
    "subtopic": "Показательное уравнение",
    "solution": [
      "Представим 81 как 3⁴.",
      "Из 3ˣ = 3⁴ получаем x = 4."
    ],
    "source": {
      "type": "original",
      "title": "Timfy",
      "pdfPage": null
    }
  },
  {
    "id": 103,
    "topic": "quadratic_equations",
    "difficulty": "easy",
    "question": "Найдите все корни x² − 16 = 0.",
    "options": [
      "4",
      "-4",
      "-4 и 4",
      "0 и 4"
    ],
    "correctAnswer": 2,
    "subtopic": "Неполное уравнение",
    "solution": [
      "Перенесём 16 вправо. Получим x² = 16.",
      "Учитываем оба знака. Корни −4 и 4."
    ],
    "source": {
      "type": "original",
      "title": "Timfy",
      "pdfPage": null
    }
  },
  {
    "id": 104,
    "topic": "quadratic_equations",
    "difficulty": "medium",
    "question": "Найдите все корни x² − 7x + 12 = 0.",
    "options": [
      "2 и 6",
      "3 и 4",
      "-3 и -4",
      "1 и 12"
    ],
    "correctAnswer": 1,
    "subtopic": "Теорема Виета",
    "solution": [
      "Ищем два числа с суммой 7 и произведением 12.",
      "(x − 3)(x − 4) = 0. Корни 3 и 4."
    ],
    "source": {
      "type": "original",
      "title": "Timfy",
      "pdfPage": null
    }
  },
  {
    "id": 105,
    "topic": "logarithms",
    "difficulty": "easy",
    "question": "Вычислите log₂(32).",
    "options": [
      "4",
      "5",
      "6",
      "8"
    ],
    "correctAnswer": 1,
    "subtopic": "Определение логарифма",
    "solution": [
      "Пусть 2ˣ = 32.",
      "32 = 2⁵, поэтому x = 5."
    ],
    "source": {
      "type": "original",
      "title": "Timfy",
      "pdfPage": null
    }
  },
  {
    "id": 106,
    "topic": "logarithms",
    "difficulty": "medium",
    "question": "Решите log₅(x) = 2.",
    "options": [
      "10",
      "20",
      "25",
      "50"
    ],
    "correctAnswer": 2,
    "subtopic": "Логарифмическое уравнение",
    "solution": [
      "При x > 0 уравнение равносильно x = 5².",
      "Получаем 25, условие выполнено."
    ],
    "source": {
      "type": "original",
      "title": "Timfy",
      "pdfPage": null
    }
  },
  {
    "id": 107,
    "topic": "functions",
    "difficulty": "easy",
    "question": "Для f(x) = 3x − 2 найдите f(5).",
    "options": [
      "11",
      "12",
      "13",
      "15"
    ],
    "correctAnswer": 2,
    "subtopic": "Значение функции",
    "solution": [
      "Подставим 5 вместо x.",
      "3 · 5 − 2 = 13."
    ],
    "source": {
      "type": "original",
      "title": "Timfy",
      "pdfPage": null
    }
  },
  {
    "id": 108,
    "topic": "functions",
    "difficulty": "medium",
    "question": "Для f(x) = x² + 2x найдите f(−2).",
    "options": [
      "-8",
      "-4",
      "0",
      "4"
    ],
    "correctAnswer": 2,
    "subtopic": "Значение функции",
    "solution": [
      "Возведём −2 в квадрат. Получим 4.",
      "4 + 2 · (−2) = 0."
    ],
    "source": {
      "type": "original",
      "title": "Timfy",
      "pdfPage": null
    }
  },
  {
    "id": 109,
    "topic": "powers",
    "difficulty": "easy",
    "question": "Вычислите 7⁶ / 7⁴.",
    "options": [
      "7",
      "14",
      "49",
      "343"
    ],
    "correctAnswer": 2,
    "subtopic": "Частное степеней",
    "solution": [
      "Вычитаем показатели. Получим 7².",
      "7 · 7 = 49."
    ],
    "source": {
      "type": "adapted",
      "title": "Ершова, Голобородько. Алгебра и начала анализа, 10–11 классы",
      "pdfPage": 54
    }
  },
  {
    "id": 110,
    "topic": "powers",
    "difficulty": "easy",
    "question": "Вычислите 4⁻².",
    "options": [
      "1/16",
      "−16",
      "1/8",
      "16"
    ],
    "correctAnswer": 0,
    "subtopic": "Отрицательная степень",
    "solution": [
      "Отрицательный показатель даёт обратную величину.",
      "4⁻² = 1/4² = 1/16."
    ],
    "source": {
      "type": "adapted",
      "title": "Ершова, Голобородько. Алгебра и начала анализа, 10–11 классы",
      "pdfPage": 54
    }
  },
  {
    "id": 111,
    "topic": "powers",
    "difficulty": "easy",
    "question": "Упростите (a³)⁴.",
    "options": [
      "a⁷",
      "a¹²",
      "a⁶⁴",
      "4a³"
    ],
    "correctAnswer": 1,
    "subtopic": "Степень степени",
    "solution": [
      "При возведении степени в степень перемножаем показатели.",
      "3 · 4 = 12, поэтому получаем a¹²."
    ],
    "source": {
      "type": "adapted",
      "title": "Ершова, Голобородько. Алгебра и начала анализа, 10–11 классы",
      "pdfPage": 54
    }
  },
  {
    "id": 112,
    "topic": "powers",
    "difficulty": "medium",
    "question": "Вычислите 27^(2/3).",
    "options": [
      "3",
      "6",
      "18",
      "9"
    ],
    "correctAnswer": 3,
    "subtopic": "Дробная степень",
    "solution": [
      "Кубический корень из 27 равен 3.",
      "Возводим 3 в квадрат и получаем 9."
    ],
    "source": {
      "type": "adapted",
      "title": "Ершова, Голобородько. Алгебра и начала анализа, 10–11 классы",
      "pdfPage": 54
    }
  },
  {
    "id": 113,
    "topic": "powers",
    "difficulty": "medium",
    "question": "Решите 4^(x − 1) = 8.",
    "options": [
      "2",
      "5/2",
      "3",
      "1/2"
    ],
    "correctAnswer": 1,
    "subtopic": "Приведение оснований",
    "solution": [
      "Перейдём к основанию 2. Получим 2(x − 1) = 3.",
      "2x = 5, поэтому x = 5/2."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 136
    }
  },
  {
    "id": 114,
    "topic": "powers",
    "difficulty": "medium",
    "question": "Решите 3^(x + 1) + 3^x = 108.",
    "options": [
      "3",
      "2",
      "4",
      "27"
    ],
    "correctAnswer": 0,
    "subtopic": "Сумма степеней",
    "solution": [
      "Вынесем 3^x. Получим 4 · 3^x = 108.",
      "3^x = 27 = 3³, откуда x = 3."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 136
    }
  },
  {
    "id": 115,
    "topic": "powers",
    "difficulty": "hard",
    "question": "Найдите сумму корней 4^x − 10 · 2^x + 16 = 0.",
    "options": [
      "10",
      "16",
      "3",
      "4"
    ],
    "correctAnswer": 3,
    "subtopic": "Замена переменной",
    "solution": [
      "Пусть t = 2^x > 0. Тогда (t − 2)(t − 8) = 0.",
      "Из 2^x = 2 или 8 получаем 1 и 3. Сумма равна 4."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 136
    }
  },
  {
    "id": 116,
    "topic": "powers",
    "difficulty": "hard",
    "question": "Найдите больший корень 9^x − 4 · 6^x + 3 · 4^x = 0.",
    "options": [
      "0",
      "1",
      "log_(3/2)(3)",
      "3"
    ],
    "correctAnswer": 2,
    "subtopic": "Однородное уравнение",
    "solution": [
      "Делим на 4^x. При t = (3/2)^x имеем t² − 4t + 3 = 0.",
      "t = 1 или 3. Корни 0 и log_(3/2)(3). Второй положителен."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 136
    }
  },
  {
    "id": 117,
    "topic": "quadratic_equations",
    "difficulty": "easy",
    "question": "Найдите все корни 3x² − 15x = 0.",
    "options": [
      "0 и −5",
      "5",
      "0 и 5",
      "−5"
    ],
    "correctAnswer": 2,
    "subtopic": "Вынесение множителя",
    "solution": [
      "Вынесем 3x. Получим 3x(x − 5) = 0.",
      "Один из множителей равен нулю. Получаем 0 и 5."
    ],
    "source": {
      "type": "adapted",
      "title": "EduCon. Математика, книга 1",
      "pdfPage": 47
    }
  },
  {
    "id": 118,
    "topic": "quadratic_equations",
    "difficulty": "easy",
    "question": "Сколько действительных корней у x² + 2x + 7 = 0?",
    "options": [
      "0",
      "1",
      "2",
      "7"
    ],
    "correctAnswer": 0,
    "subtopic": "Дискриминант",
    "solution": [
      "D = 2² − 4 · 7 = −24.",
      "D < 0, действительных корней нет."
    ],
    "source": {
      "type": "adapted",
      "title": "EduCon. Математика, книга 1",
      "pdfPage": 46
    }
  },
  {
    "id": 119,
    "topic": "quadratic_equations",
    "difficulty": "easy",
    "question": "Найдите сумму корней x² + 9x + 14 = 0.",
    "options": [
      "14",
      "9",
      "−14",
      "−9"
    ],
    "correctAnswer": 3,
    "subtopic": "Сумма корней",
    "solution": [
      "По теореме Виета сумма равна −b/a.",
      "Подставим b = 9 и a = 1. Получим −9."
    ],
    "source": {
      "type": "adapted",
      "title": "EduCon. Математика, книга 1",
      "pdfPage": 48
    }
  },
  {
    "id": 120,
    "topic": "quadratic_equations",
    "difficulty": "medium",
    "question": "Решите 4x² − 12x + 9 = 0.",
    "options": [
      "−3/2",
      "3/2",
      "3",
      "9/4"
    ],
    "correctAnswer": 1,
    "subtopic": "Двойной корень",
    "solution": [
      "Левая часть равна (2x − 3)².",
      "2x − 3 = 0, значит x = 3/2."
    ],
    "source": {
      "type": "adapted",
      "title": "EduCon. Математика, книга 1",
      "pdfPage": 46
    }
  },
  {
    "id": 121,
    "topic": "quadratic_equations",
    "difficulty": "medium",
    "question": "Найдите произведение корней 3x² − 5x − 2 = 0.",
    "options": [
      "−2",
      "5/3",
      "−2/3",
      "2/3"
    ],
    "correctAnswer": 2,
    "subtopic": "Произведение корней",
    "solution": [
      "По теореме Виета произведение равно c/a.",
      "Подставим −2 и 3. Получим −2/3."
    ],
    "source": {
      "type": "adapted",
      "title": "EduCon. Математика, книга 1",
      "pdfPage": 48
    }
  },
  {
    "id": 122,
    "topic": "quadratic_equations",
    "difficulty": "medium",
    "question": "Укажите уравнение с корнями −2 и 7.",
    "options": [
      "x² − 5x − 14 = 0",
      "x² + 5x − 14 = 0",
      "x² − 9x + 14 = 0",
      "x² − 5x + 14 = 0"
    ],
    "correctAnswer": 0,
    "subtopic": "Составление уравнения",
    "solution": [
      "Запишем (x + 2)(x − 7) = 0.",
      "Раскрываем скобки. Получаем x² − 5x − 14 = 0."
    ],
    "source": {
      "type": "adapted",
      "title": "EduCon. Математика, книга 1",
      "pdfPage": 48
    }
  },
  {
    "id": 123,
    "topic": "quadratic_equations",
    "difficulty": "hard",
    "question": "Числа a и b — корни x² − 6x + 2 = 0. Найдите a² + b².",
    "options": [
      "36",
      "34",
      "28",
      "32"
    ],
    "correctAnswer": 3,
    "subtopic": "Симметричное выражение",
    "solution": [
      "a + b = 6 и ab = 2.",
      "a² + b² = (a + b)² − 2ab = 36 − 4 = 32."
    ],
    "source": {
      "type": "adapted",
      "title": "EduCon. Математика, книга 1",
      "pdfPage": 48
    }
  },
  {
    "id": 124,
    "topic": "quadratic_equations",
    "difficulty": "hard",
    "question": "Найдите сумму положительных корней x⁴ − 13x² + 36 = 0.",
    "options": [
      "13",
      "5",
      "6",
      "1"
    ],
    "correctAnswer": 1,
    "subtopic": "Биквадратное уравнение",
    "solution": [
      "Пусть t = x². Тогда (t − 4)(t − 9) = 0.",
      "Положительные корни 2 и 3. Их сумма равна 5."
    ],
    "source": {
      "type": "adapted",
      "title": "EduCon. Математика, книга 1",
      "pdfPage": 50
    }
  },
  {
    "id": 125,
    "topic": "logarithms",
    "difficulty": "easy",
    "question": "Вычислите log₃(1/27).",
    "options": [
      "−3",
      "3",
      "−1/3",
      "1/3"
    ],
    "correctAnswer": 0,
    "subtopic": "Дробный аргумент",
    "solution": [
      "27 = 3³, поэтому 1/27 = 3⁻³.",
      "Искомый показатель равен −3."
    ],
    "source": {
      "type": "adapted",
      "title": "Ершова, Голобородько. Алгебра и начала анализа, 10–11 классы",
      "pdfPage": 65
    }
  },
  {
    "id": 126,
    "topic": "logarithms",
    "difficulty": "easy",
    "question": "Вычислите log₇(1).",
    "options": [
      "7",
      "1",
      "−1",
      "0"
    ],
    "correctAnswer": 3,
    "subtopic": "Логарифм единицы",
    "solution": [
      "Ищем показатель, при котором 7 в этой степени равно 1.",
      "7⁰ = 1. Ответ 0."
    ],
    "source": {
      "type": "adapted",
      "title": "Ершова, Голобородько. Алгебра и начала анализа, 10–11 классы",
      "pdfPage": 65
    }
  },
  {
    "id": 127,
    "topic": "logarithms",
    "difficulty": "easy",
    "question": "Вычислите log_(0,5)(8).",
    "options": [
      "3",
      "−3",
      "4",
      "−4"
    ],
    "correctAnswer": 1,
    "subtopic": "Дробное основание",
    "solution": [
      "0,5 = 2⁻¹ и 8 = 2³.",
      "Из −x = 3 получаем x = −3."
    ],
    "source": {
      "type": "adapted",
      "title": "Ершова, Голобородько. Алгебра и начала анализа, 10–11 классы",
      "pdfPage": 65
    }
  },
  {
    "id": 128,
    "topic": "logarithms",
    "difficulty": "medium",
    "question": "Вычислите log₂(5) + log₂(6,4).",
    "options": [
      "4",
      "6",
      "5",
      "32"
    ],
    "correctAnswer": 2,
    "subtopic": "Сумма логарифмов",
    "solution": [
      "Объединим аргументы в произведение. 5 · 6,4 = 32.",
      "log₂(32) = 5."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 154
    }
  },
  {
    "id": 129,
    "topic": "logarithms",
    "difficulty": "medium",
    "question": "Вычислите log₃(54) − log₃(2).",
    "options": [
      "3",
      "9",
      "27",
      "2"
    ],
    "correctAnswer": 0,
    "subtopic": "Разность логарифмов",
    "solution": [
      "Разделим аргументы. 54 / 2 = 27.",
      "3³ = 27, поэтому ответ 3."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 154
    }
  },
  {
    "id": 130,
    "topic": "logarithms",
    "difficulty": "medium",
    "question": "Решите log₄(x − 3) = 2.",
    "options": [
      "13",
      "16",
      "8",
      "19"
    ],
    "correctAnswer": 3,
    "subtopic": "Сдвиг аргумента",
    "solution": [
      "При x > 3 получаем x − 3 = 16.",
      "x = 19 удовлетворяет условию."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 164
    }
  },
  {
    "id": 131,
    "topic": "logarithms",
    "difficulty": "hard",
    "question": "Решите log₂(x − 1) + log₂(x − 3) = 3.",
    "options": [
      "−1 и 5",
      "5",
      "−1",
      "4"
    ],
    "correctAnswer": 1,
    "subtopic": "Проверка ОДЗ",
    "solution": [
      "ОДЗ даёт x > 3. Тогда (x − 1)(x − 3) = 8.",
      "x² − 4x − 5 = 0. Из −1 и 5 подходит только 5."
    ],
    "source": {
      "type": "adapted",
      "title": "Ершова, Голобородько. Алгебра и начала анализа, 10–11 классы",
      "pdfPage": 68
    }
  },
  {
    "id": 132,
    "topic": "logarithms",
    "difficulty": "hard",
    "question": "Найдите сумму корней (log₂ x)² − 5 log₂ x + 6 = 0.",
    "options": [
      "5",
      "32",
      "12",
      "6"
    ],
    "correctAnswer": 2,
    "subtopic": "Замена переменной",
    "solution": [
      "Пусть t = log₂ x. Тогда (t − 2)(t − 3) = 0.",
      "x = 4 или 8. Оба положительны. Сумма равна 12."
    ],
    "source": {
      "type": "adapted",
      "title": "Ершова, Голобородько. Алгебра и начала анализа, 10–11 классы",
      "pdfPage": 68
    }
  },
  {
    "id": 133,
    "topic": "functions",
    "difficulty": "easy",
    "question": "Какое значение x исключено из области определения f(x) = 7/(x + 6)?",
    "options": [
      "6",
      "0",
      "7",
      "−6"
    ],
    "correctAnswer": 3,
    "subtopic": "Знаменатель",
    "solution": [
      "Знаменатель не должен обращаться в ноль.",
      "x + 6 = 0 при x = −6."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 328
    }
  },
  {
    "id": 134,
    "topic": "functions",
    "difficulty": "easy",
    "question": "Найдите область определения f(x) = √(x − 4).",
    "options": [
      "[4, +∞)",
      "(4, +∞)",
      "(−∞, 4]",
      "[−4, +∞)"
    ],
    "correctAnswer": 0,
    "subtopic": "Квадратный корень",
    "solution": [
      "Подкоренное выражение неотрицательно.",
      "x − 4 ≥ 0 даёт x ≥ 4."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 328
    }
  },
  {
    "id": 135,
    "topic": "functions",
    "difficulty": "easy",
    "question": "Найдите наименьшее значение f(x) = (x − 3)² + 5.",
    "options": [
      "3",
      "0",
      "5",
      "−5"
    ],
    "correctAnswer": 2,
    "subtopic": "Минимум квадрата",
    "solution": [
      "Квадрат неотрицателен и равен нулю при x = 3.",
      "Минимум равен 0 + 5 = 5."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 331
    }
  },
  {
    "id": 136,
    "topic": "functions",
    "difficulty": "medium",
    "question": "Найдите область определения f(x) = 1/√(7 − x).",
    "options": [
      "(−∞, 7]",
      "(−∞, 7)",
      "(7, +∞)",
      "[7, +∞)"
    ],
    "correctAnswer": 1,
    "subtopic": "Корень в знаменателе",
    "solution": [
      "Корень в знаменателе должен быть строго положительным.",
      "7 − x > 0 даёт x < 7."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 328
    }
  },
  {
    "id": 137,
    "topic": "functions",
    "difficulty": "medium",
    "question": "Найдите множество значений f(x) = 2 − (x + 1)².",
    "options": [
      "[2, +∞)",
      "(−∞, 2)",
      "[−1, +∞)",
      "(−∞, 2]"
    ],
    "correctAnswer": 3,
    "subtopic": "Множество значений",
    "solution": [
      "Вычитаемый квадрат принимает любые значения от 0 до +∞.",
      "Максимум 2 достигается при x = −1. Нижней границы нет."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 331
    }
  },
  {
    "id": 138,
    "topic": "functions",
    "difficulty": "medium",
    "question": "Найдите область определения f(x) = log₃(2x + 8).",
    "options": [
      "[−4, +∞)",
      "(−∞, −4)",
      "(−4, +∞)",
      "(4, +∞)"
    ],
    "correctAnswer": 2,
    "subtopic": "Логарифмическая функция",
    "solution": [
      "Аргумент логарифма должен быть положительным.",
      "2x + 8 > 0, то есть x > −4."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 328
    }
  },
  {
    "id": 139,
    "topic": "functions",
    "difficulty": "hard",
    "question": "Найдите область определения f(x) = √(x + 2) / (x − 1).",
    "options": [
      "[−2, 1) ∪ (1, +∞)",
      "[−2, +∞)",
      "(−2, 1)",
      "(1, +∞)"
    ],
    "correctAnswer": 0,
    "subtopic": "Пересечение условий",
    "solution": [
      "Корень требует x ≥ −2, знаменатель требует x ≠ 1.",
      "Исключим 1 из [−2, +∞)."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 328
    }
  },
  {
    "id": 140,
    "topic": "functions",
    "difficulty": "hard",
    "question": "Найдите наибольшее значение f(x) = −2x² + 12x − 13.",
    "options": [
      "3",
      "5",
      "−13",
      "18"
    ],
    "correctAnswer": 1,
    "subtopic": "Выделение квадрата",
    "solution": [
      "Выделим полный квадрат. Получаем −2(x − 3)² + 5.",
      "При x = 3 квадрат равен нулю, значит максимум равен 5."
    ],
    "source": {
      "type": "adapted",
      "title": "Рустюмова, Рустюмова. Тренажер по математике для подготовки к ЕНТ, часть 3",
      "pdfPage": 331
    }
  }
];
