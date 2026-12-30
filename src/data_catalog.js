'use strict';
// ===== Game data / catalogs =====
const DATA = (() => {
  const FOODS = {
    milk: { name: 'Молочко', price: 4, food: 12, kg: 0.05, energy: 4, lvl: 1, desc: 'Тёплое молочко в бутылочке. Малыши обожают.' },
    puree: { name: 'Фруктовое пюре', price: 5, food: 17, kg: 0.08, fun: 3, lvl: 1, desc: 'Баночка яблочно-бананового пюре.' },
    banana: { name: 'Банан', price: 4, food: 12, kg: 0.12, lvl: 1, desc: 'Классика. Любимая еда.' },
    apple: { name: 'Яблоко', price: 4, food: 9, kg: 0.04, lvl: 1, desc: 'Хрустит! Почти не полнит.' },
    salad: { name: 'Салат', price: 7, food: 10, kg: -0.35, fun: -3, lvl: 1, desc: 'Худеем: −0,35 кг. Но скучно.' },
    porridge: { name: 'Каша', acc: 'кашу', price: 6, food: 22, kg: 0.2, energy: 5, lvl: 1, desc: 'Сытно и полезно.' },
    pancake: { name: 'Блинчик', acc: 'блинчик', price: 0, food: 16, fun: 4, kg: 0.12, lvl: 1, cook: 1, desc: 'Сам испёк на плите! Нужно молочко.' },
    roast: { name: 'Жаркое', acc: 'жаркое', price: 0, food: 42, fun: 16, energy: 10, kg: 0.35, lvl: 1, cook: 1, desc: 'Ароматное жаркое из духовки! Сытное и согревающее.' },
    watermelon: { name: 'Арбуз', price: 9, food: 18, kg: 0.15, fun: 4, lvl: 2, desc: 'Сочный летний арбуз.' },
    coffee: { name: 'Кофе', price: 7, food: 3, kg: 0.02, energy: 25, lvl: 2, age: 'teen', desc: '+25 энергии. Бодрит!' },
    icecream: { name: 'Мороженое', price: 8, food: 10, kg: 0.4, fun: 10, lvl: 2, desc: 'Пломбир с вишенкой.' },
    kvass: { name: 'Квас', price: 7, food: 6, kg: 0.35, fun: 8, lvl: 3, age: 'adult', desc: 'Для настоящих ценителей.' },
    doshirak: { name: 'Доширак', price: 6, food: 20, kg: 0.45, fun: 2, lvl: 3, age: 'kid', desc: 'Студенческая классика.' },
    pelmeni: { name: 'Пельмени', price: 12, food: 30, kg: 0.6, lvl: 4, age: 'kid', desc: 'Со сметанкой!' },
    shawarma: { name: 'Шаурма', acc: 'шаурму', price: 15, food: 35, kg: 0.8, fun: 5, lvl: 5, age: 'teen', desc: 'Большая, сочная. Пузо растёт.' },
    burger: { name: 'Бургер', price: 16, food: 38, kg: 0.9, fun: 5, lvl: 6, age: 'teen', desc: 'Двойной сыр. Путь к скуфу.' },
    cake: { name: 'Торт', price: 22, food: 30, kg: 1.1, fun: 20, lvl: 7, desc: 'Праздник каждый день.' },
    energy: { name: 'Энергетик', price: 15, food: 2, kg: 0.05, energy: 50, lvl: 3, age: 'teen', special: 1, desc: '+50 энергии.' },
    tea: { name: 'Диет-чай', price: 22, food: 2, kg: -1, lvl: 1, special: 1, desc: 'Волшебный: −1 кг.' },
    potion: { name: 'Зелье радости', price: 20, food: 0, kg: 0, fun: 40, lvl: 5, special: 1, desc: '+40 веселья.' },
    fertilizer: { name: 'Удобрение', price: 8, lvl: 2, special: 1, nonfood: 1, desc: 'Пальма сразу созреет и ускорит рост на 2 ч. Используй на балконе.' },
  };
  const FOOD_ORDER = ['milk', 'banana', 'apple', 'puree', 'porridge', 'doshirak', 'salad', 'coffee', 'kvass', 'icecream', 'watermelon', 'pelmeni', 'shawarma', 'burger', 'cake', 'pancake', 'roast', 'energy', 'fertilizer', 'potion', 'tea'];
  const SLOTS = { hat: 'Шапки', glasses: 'Очки', top: 'Верх', bottom: 'Низ', neck: 'Шея', feet: 'Обувь' };
  const CLOTHES = {
    // hat (Шапки)
    headband: { slot: 'hat', name: 'Повязка', price: 65, lvl: 1, perk: { gameEnergy: 0.02 } },
    cap: { slot: 'hat', name: 'Кепка', price: 75, lvl: 1, perk: { heistCalm: 0.02 } },
    bonnet: { slot: 'hat', name: 'Чепчик', price: 80, lvl: 1, age: 'baby', gift: 'baby', rarity: 'common', perk: { sleepRec: 0.03 } },
    panama: { slot: 'hat', name: 'Панамка', price: 90, lvl: 1, age: 'kid', gift: 'kid', perk: { moodSlow: 0.02 } },
    ushanka: { slot: 'hat', name: 'Ушанка', price: 155, lvl: 3, rarity: 'blue', perk: { sleepRec: 0.04, moodSlow: 0.01 } },
    propeller: { slot: 'hat', name: 'Кепка с пропеллером', price: 175, lvl: 4, rarity: 'blue', perk: { gameEase: 0.02 } },
    party_hat: { slot: 'hat', name: 'Праздничный колпак', price: 185, lvl: 1, rarity: 'blue', perk: { friendBoost: 0.04 } },
    headphones: { slot: 'hat', name: 'Наушники', price: 185, lvl: 1, age: 'teen', gift: 'teen', perk: { gameEase: 0.02 } },
    beret: { slot: 'hat', name: 'Берет художника', price: 240, lvl: 2, perk: { xpBoost: 0.03 } },
    fedora: { slot: 'hat', name: 'Шляпа-федора', price: 280, lvl: 1, age: 'adult', gift: 'adult', rarity: 'blue', perk: { heistCalm: 0.04 } },
    cowboy: { slot: 'hat', name: 'Ковбойская шляпа', price: 310, lvl: 5, age: 'teen', rarity: 'blue', perk: { gameCoins: 0.03 } },
    tophat: { slot: 'hat', name: 'Цилиндр', price: 440, lvl: 7, age: 'adult', perk: { friendBoost: 0.04, clothDirt: 0.02 } },
    sombrero: { slot: 'hat', name: 'Сомбреро', price: 460, lvl: 3, rarity: 'yellow', perk: { moodSlow: 0.03, friendBoost: 0.03 } },
    viking: { slot: 'hat', name: 'Шлем викинга', price: 970, lvl: 6, age: 'teen', rarity: 'yellow', perk: { gameEnergy: 0.04, gameCoins: 0.03 } },
    crown: { slot: 'hat', name: 'Корона', price: 1600, lvl: 10, age: 'adult', perk: { gameCoins: 0.05, xpBoost: 0.04 } },
    halo: { slot: 'hat', name: 'Святой нимб', price: 2300, lvl: 9, age: 'adult', rarity: 'orange', perk: { clothDirt: 0.06, moodSlow: 0.04 } },
    bday_hat: { slot: 'hat', name: 'Вязаный колпачок', price: 3500, lvl: 1, rarity: 'orange', perk: { xpBoost: 0.06, friendBoost: 0.06 } },

    // glasses (Очки)
    round: { slot: 'glasses', name: 'Круглые очки', price: 90, lvl: 2, rarity: 'common', perk: { xpBoost: 0.03 } },
    sun: { slot: 'glasses', name: 'Тёмные очки', price: 125, lvl: 3, age: 'teen', perk: { heistCalm: 0.03 } },
    aviator: { slot: 'glasses', name: 'Очки авиатора', price: 310, lvl: 3, age: 'teen', perk: { gameEase: 0.02, heistCalm: 0.02 } },
    pixel: { slot: 'glasses', name: 'Пиксельные очки', price: 350, lvl: 6, perk: { gameCoins: 0.04 } },
    monocle: { slot: 'glasses', name: 'Золотой монокль', price: 540, lvl: 4, age: 'adult', perk: { xpBoost: 0.04, gameCoins: 0.02 } },
    cyber_visor: { slot: 'glasses', name: 'Кибер-визор', price: 820, lvl: 5, age: 'teen', perk: { consoleEase: 0.03, gameEase: 0.02 } },

    // top (Верх)
    tank: { slot: 'top', name: 'Майка-алкоголичка', price: 65, lvl: 1, age: 'adult', rarity: 'common', perk: { gameEnergy: 0.02 } },
    tshirt: { slot: 'top', name: 'Футболка «Банан»', price: 80, lvl: 1, rarity: 'common', perk: { gameCoins: 0.02 } },
    sailor: { slot: 'top', name: 'Тельняшка', price: 125, lvl: 2, perk: { clothDirt: 0.03 } },
    hawaii: { slot: 'top', name: 'Гавайская рубашка', price: 150, lvl: 4, perk: { friendBoost: 0.04 } },
    hoodie: { slot: 'top', name: 'Худи', price: 170, lvl: 3, perk: { sleepRec: 0.04 } },
    leather: { slot: 'top', name: 'Кожанка', price: 490, lvl: 1, age: 'young', gift: 'young', perk: { heistCalm: 0.04, clothDirt: 0.03 } },
    foncor_hoodie: { slot: 'top', name: 'Худи Фонкор', price: 700, lvl: 4, perk: { gameEnergy: 0.04, xpBoost: 0.03 } },
    kimono: { slot: 'top', name: 'Кимоно самурая', price: 860, lvl: 5, age: 'teen', rarity: 'yellow', perk: { gameEase: 0.03, moodSlow: 0.03 } },
    tux: { slot: 'top', name: 'Смокинг', price: 920, lvl: 8, age: 'adult', perk: { clothDirt: 0.04, friendBoost: 0.04 } },
    cyber_jacket: { slot: 'top', name: 'Кибер-куртка', price: 1250, lvl: 7, age: 'teen', perk: { gameEnergy: 0.05, gameCoins: 0.04 } },
    royal_robe: { slot: 'top', name: 'Мантия монарха', price: 2600, lvl: 10, age: 'adult', perk: { gameCoins: 0.06, xpBoost: 0.05 } },

    // bottom (Низ)
    shorts: { slot: 'bottom', name: 'Джинсовые шорты', price: 70, lvl: 1, perk: { gameEnergy: 0.02 } },
    sweats: { slot: 'bottom', name: 'Треники с лампасами', price: 100, lvl: 2, perk: { gameEnergy: 0.03 } },
    cargo: { slot: 'bottom', name: 'Штаны карго', price: 290, lvl: 2, perk: { gameCoins: 0.03, heistCalm: 0.02 } },
    royal_pants: { slot: 'bottom', name: 'Бархатные брюки', price: 860, lvl: 7, age: 'adult', perk: { clothDirt: 0.04, moodSlow: 0.02 } },

    // neck (Шея)
    scarf: { slot: 'neck', name: 'Шарф', price: 65, lvl: 1, perk: { moodSlow: 0.02 } },
    bib: { slot: 'neck', name: 'Слюнявчик', price: 65, lvl: 1, age: 'toddler', gift: 'toddler', rarity: 'blue', perk: { cookBoost: 0.05, clothDirt: 0.03 } },
    bowtie: { slot: 'neck', name: 'Бабочка', price: 85, lvl: 3, perk: { friendBoost: 0.03 } },
    tie: { slot: 'neck', name: 'Галстук', price: 95, lvl: 1, age: 'school', gift: 'school', rarity: 'common', perk: { xpBoost: 0.03 } },
    medal: { slot: 'neck', name: 'Золотая медаль', price: 590, lvl: 4, perk: { xpBoost: 0.04, gameCoins: 0.03 } },
    chain: { slot: 'neck', name: 'Золотая цепь', price: 660, lvl: 6, age: 'adult', rarity: 'yellow', perk: { gameCoins: 0.04 } },
    diamond_chain: { slot: 'neck', name: 'Бриллиантовая цепь', price: 1800, lvl: 8, age: 'adult', rarity: 'orange', perk: { gameCoins: 0.06, friendBoost: 0.04 } },
    cape: { slot: 'neck', name: 'Плащ Легенды', price: 1900, lvl: 1, age: 'legend', gift: 'legend', rarity: 'orange', perk: { gameEnergy: 0.05, xpBoost: 0.05, gameEase: 0.02 } },

    // feet (Обувь)
    slippers: { slot: 'feet', name: 'Тапки', price: 65, lvl: 1, perk: { sleepRec: 0.03 } },
    sneakers: { slot: 'feet', name: 'Кроссовки', price: 155, lvl: 4, perk: { gameEnergy: 0.03 } },
    keds: { slot: 'feet', name: 'Кеды', price: 175, lvl: 1, age: 'grown', gift: 'grown', rarity: 'blue', perk: { heistCalm: 0.03, gameEnergy: 0.02 } },
    cyber_boots: { slot: 'feet', name: 'Неоновые кроссы', price: 820, lvl: 5, age: 'teen', perk: { gameEnergy: 0.04, gameEase: 0.02 } },
    golden_boots: { slot: 'feet', name: 'Золотые ботинки', price: 1450, lvl: 8, age: 'adult', perk: { gameCoins: 0.05, clothDirt: 0.03 } },
  };
  // decor: kind 'wall' | 'floor' | 'item'; for items: key in home.items and value
  const DECOR = {
    // kitchen:
    candles: { kind: 'item', room: 'kitchen', key: 'candles', v: 1, name: 'Свечи на стол', desc: 'Зажги, а потом задуй и загадай желание', price: 75, lvl: 1, rarity: 'common', perk: { friendBoost: 0.03 } },
    magnets: { kind: 'item', room: 'kitchen', key: 'magnets', v: 1, name: 'Магнитики', desc: 'На дверцу холодильника', price: 80, lvl: 1, rarity: 'common', perk: { xpBoost: 0.02 } },
    kettle: { kind: 'item', room: 'kitchen', key: 'kettle', v: 1, name: 'Чайник Polaris', desc: 'Стеклянный, с подсветкой. Тапни — закипит', price: 85, lvl: 1, rarity: 'common', perk: { cookBoost: 0.04 } },
    lamp: { kind: 'item', room: 'kitchen', key: 'lamp', v: 1, name: 'Торшер', desc: 'Тёплый свет на кухне', price: 175, lvl: 2, rarity: 'blue', perk: { moodSlow: 0.02 } },
    micro: { kind: 'item', room: 'kitchen', key: 'micro', v: 1, name: 'Микроволновка', desc: 'Гудит, крутит тарелку и звенит «дзынь!»', price: 180, lvl: 2, rarity: 'blue', perk: { cookBoost: 0.06 } },
    wall_clock: { kind: 'item', room: 'kitchen', key: 'wall_clock', v: 1, name: 'Винтажные часы', desc: 'Круглые деревянные часы с римскими цифрами над холодильником', price: 320, lvl: 3, rarity: 'yellow', perk: { cookBoost: 0.05, sleepRec: 0.02 } },

    // zal:
    guitar: { kind: 'item', room: 'zal', key: 'guitar', v: 1, name: 'Гитара в чехле', desc: 'Сыграет, как умеет. Открыть чехол — с «Детёныша»', price: 290, lvl: 2, rarity: 'yellow', perk: { moodSlow: 0.03, friendBoost: 0.03 } },
    dreamcatcher: { kind: 'item', room: 'zal', key: 'dreamcatcher', v: 1, name: 'Ловец снов', desc: 'Двойной ловец снов с перьями над кроватью', price: 310, lvl: 3, rarity: 'yellow', perk: { sleepRec: 0.08 } },
    commode_fan: { kind: 'item', room: 'zal', key: 'commode_fan', v: 1, name: 'Веер и картина', desc: 'Раскрытый веер и тёмная мини-картина с сердцем на комод', price: 145, lvl: 2, rarity: 'blue', perk: { xpBoost: 0.02 } },
    commode_cand: { kind: 'item', room: 'zal', key: 'commode_cand', v: 1, name: 'Канделябр со свечами', desc: 'Тёмный канделябр с чёрными свечами и бусами на комод', price: 190, lvl: 2, rarity: 'blue', perk: { sleepRec: 0.03 } },
    commode_clock: { kind: 'item', room: 'zal', key: 'commode_clock', v: 1, name: 'Колонка и шкатулка', desc: 'Умная колонка с часами, красным цветком и рыбками на комод', price: 165, lvl: 2, rarity: 'blue', perk: { sleepRec: 0.04, moodSlow: 0.02 } },
    commode_jewel: { kind: 'item', room: 'zal', key: 'commode_jewel', v: 1, name: 'Бокал и ракушка', desc: 'Бокал с жемчугом, белая ракушка и звёздная картинка на комод', price: 155, lvl: 2, rarity: 'blue', perk: { gameCoins: 0.02 } },
    commode_wreath: { kind: 'item', room: 'zal', key: 'commode_wreath', v: 1, name: 'Рождественский венок', desc: 'Венок с хвоей, ягодами и бархатными бантами на комод', price: 215, lvl: 2, rarity: 'blue', perk: { moodSlow: 0.03, sleepRec: 0.02 } },

    // bath:
    duck: { kind: 'item', room: 'bath', key: 'duck', v: 1, name: 'Резиновая уточка', desc: 'Плавает в ванне', price: 65, lvl: 1, rarity: 'common', perk: { moodSlow: 0.01 } },
    bathmat: { kind: 'item', room: 'bath', key: 'bathmat', v: 1, name: 'Коврик для ванны', desc: 'Мягко лапкам перед душем', price: 90, lvl: 1, rarity: 'common', perk: { clothDirt: 0.03 } },
    washer: { kind: 'item', room: 'bath', key: 'washer', v: 1, name: 'Стиральная машина', desc: 'Стирает, полощет и отжимает под раковиной', price: 350, lvl: 3, rarity: 'yellow', perk: { clothDirt: 0.05, moodSlow: 0.02 } },

    // hall:
    router: { kind: 'item', room: 'hall', key: 'router', v: 1, name: 'Роутер GL.iNet', desc: 'Наверх этажерки. Тапни — перезагрузится', price: 120, lvl: 1, rarity: 'common', perk: { gameEase: 0.02 } },
    figsN: { kind: 'item', room: 'hall', key: 'figsN', v: 1, name: 'Фигурки Nintendo', desc: 'Спайк, кротик Монти, гумба, Скромник, мишка', price: 135, lvl: 2, rarity: 'blue', perk: { gameEase: 0.01, xpBoost: 0.02 } },
    toys: { kind: 'item', room: 'hall', key: 'toys', v: 1, name: 'Игрушки на полку', desc: 'Орангутанчики, лошадка, гномики, котик', price: 135, lvl: 2, rarity: 'blue', perk: { friendBoost: 0.04 } },
    hornets: { kind: 'item', room: 'hall', key: 'hornets', v: 1, name: 'Фигурки Хорнет', desc: 'Две Хорнет из Silksong — у роутера', price: 155, lvl: 2, rarity: 'blue', perk: { heistCalm: 0.04 } },
    figsSP: { kind: 'item', room: 'hall', key: 'figsSP', v: 1, name: 'Фигурки South Park', desc: 'Мистер Хэнки, пришелец и Полотенчик', price: 195, lvl: 3, rarity: 'blue', perk: { gameCoins: 0.02 } },
    hall_painting: { kind: 'item', room: 'hall', key: 'hall_painting', v: 1, name: 'Большая картина', desc: 'Большая картина с белыми цветами на багровом фоне над этажеркой', price: 330, lvl: 3, rarity: 'yellow', perk: { xpBoost: 0.03, friendBoost: 0.03 } },

    // balcony:
    gnome: { kind: 'item', room: 'balcony', key: 'gnome', v: 1, name: 'Садовый гном', desc: 'Пружинит, если тапнуть', price: 140, lvl: 2, rarity: 'blue', perk: { heistCalm: 0.03 } },
    feeder: { kind: 'item', room: 'balcony', key: 'feeder', v: 1, name: 'Кормушка для птиц', desc: 'К ней прилетают птички', price: 140, lvl: 2, rarity: 'blue', perk: { friendBoost: 0.04 } },
    flamingo: { kind: 'item', room: 'balcony', key: 'flamingo', v: 1, name: 'Фламинго', desc: 'Розовый и гордый', price: 160, lvl: 2, rarity: 'blue', perk: { gameCoins: 0.02 } },
    whitebox: { kind: 'item', room: 'balcony', key: 'whitebox', v: 1, name: 'Белая шкатулка', desc: 'Гипсовая шкатулка-карусель на подоконнике', price: 160, lvl: 2, rarity: 'blue', perk: { moodSlow: 0.01 } },
    lava: { kind: 'item', room: 'balcony', key: 'lava', v: 1, name: 'Лава-лампа', desc: 'В ней плавают пузыри', price: 185, lvl: 2, rarity: 'blue', perk: { sleepRec: 0.03, moodSlow: 0.01 } },
    radio: { kind: 'item', room: 'balcony', key: 'radio', v: 1, name: 'Радиоприёмник', desc: 'Играет весёлую песенку', price: 220, lvl: 3, rarity: 'blue', perk: { gameEnergy: 0.03, moodSlow: 0.02 } },
    flowers: { kind: 'item', room: 'balcony', key: 'flowers', v: 1, name: 'Ящик с цветами', desc: 'Пахнут… апчхи!', price: 240, lvl: 3, rarity: 'blue', perk: { clothDirt: 0.03 } },
    hammock: { kind: 'item', room: 'balcony', key: 'hammock', v: 1, name: 'Гамак', desc: 'Покачаться на балконе', price: 295, lvl: 3, rarity: 'yellow', perk: { sleepRec: 0.05, gameEnergy: 0.03 } },
    telescope: { kind: 'item', room: 'balcony', key: 'telescope', v: 1, name: 'Телескоп', desc: 'Смотреть на звёзды', price: 480, lvl: 5, rarity: 'yellow', perk: { xpBoost: 0.04, gameEase: 0.02 } },

    // tech:
    soundbar: { kind: 'item', room: 'zal', key: 'soundbar', v: 1, name: 'Sony BRAVIA Theater Bar 8', desc: 'Премиальный объёмный звук для ТВ', price: 950, lvl: 6, need: 'tv', tech: 1, fixed: 1, rarity: 'yellow', perk: { consoleEase: 0.05 } },
    switch2: { kind: 'item', room: 'zal', key: 'switch2', v: 1, name: 'Nintendo Switch 2', desc: 'Приставка к телевизору. Игры: «Супер Абибян» и «Зума джунглей»', price: 1850, lvl: 7, need: 'tv', tech: 1, fixed: 1, rarity: 'orange', perk: { xpBoost: 0.04 } },
    ps5: { kind: 'item', room: 'zal', key: 'ps5', v: 1, name: 'PS5 Pro', desc: 'Мощная приставка к телевизору. Игры «Банановые гонки», «Космо-Абибян» и «Арканоид джунглей»', price: 2800, lvl: 8, need: 'tv', tech: 1, fixed: 1, rarity: 'orange', perk: { xpBoost: 0.06 } },
  };
  // things that were replaced by newer ones in real life: bought step by step (step 1 is what the flat starts with)
  const UPGRADES = {
    tv: { room: 'zal', name: 'Телевизор', steps: [{ v: 'none', name: 'Нет телевизора', none: 1 }, { v: 'hiper', name: 'Hiper 40″ IPS', price: 160, lvl: 2, rarity: 'common', perk: { consoleEase: 0.03 } }, { v: 'tcl', name: 'TCL 43″ QLED', price: 290, lvl: 3, rarity: 'blue', perk: { consoleEase: 0.06 } },
      { v: 'digma', name: 'Digma Pro 50″ VA', price: 490, lvl: 4, rarity: 'blue', perk: { consoleEase: 0.09 } }, { v: 'dexp', name: 'DEXP 55OCG 55″ OLED', price: 900, lvl: 6, rarity: 'yellow', perk: { consoleEase: 0.12 } }, { v: 'lg', name: 'LG G5 65″ OLED', price: 1800, lvl: 8, rarity: 'orange', perk: { consoleEase: 0.15 } }] },
    // Round 6 E: the balcony desk starts empty; phone games need only the phone, the rest a computer (DATA.DEVS)
    pc: { room: 'balcony', name: 'Компьютер', steps: [{ v: 'none', name: 'Нет компьютера', none: 1 }, { v: 'old', name: 'Старый компьютер', price: 140, lvl: 2, rarity: 'common', perk: { gameEnergy: 0.06, gameCoins: 0.03 } }, { v: 'laptop', name: 'Ноутбук', price: 280, lvl: 3, rarity: 'blue', perk: { gameEnergy: 0.12, gameCoins: 0.06 } }, { v: 'tower', name: 'Мощный компьютер', price: 560, lvl: 6, rarity: 'yellow', perk: { gameEnergy: 0.20, gameCoins: 0.10 } }] },
    vacuum: { room: 'hall', name: 'Робот-пылесос', steps: [{ v: 'none', name: 'Нет пылесоса', none: 1 }, { v: 'basic', name: 'Робот-пылесос', price: 260, lvl: 3, rarity: 'blue', perk: { clothDirt: 0.12 } }, { v: 'mijia', name: 'Xiaomi Mijia Pro', price: 620, lvl: 6, rarity: 'yellow', perk: { clothDirt: 0.22 } }] },
    linux: { room: 'hall', name: 'Мини-ПК', steps: [{ v: 'none', name: 'Нет мини-ПК', none: 1 }, { v: 'tvbox', name: 'Приставка на Linux', price: 120, lvl: 2, rarity: 'common', perk: { gameCoins: 0.05 } }, { v: 'minipc', name: 'Серебристый Мини-ПК', price: 340, lvl: 5, rarity: 'yellow', perk: { gameCoins: 0.12 } }] },
  };
  const BONUS_CAPS = {
    gameCoins: 0.40,
    gameEnergy: 0.40,
    gameEase: 0.10,
    consoleEase: 0.22,
    clothDirt: 0.45,
    sleepRec: 0.35,
    moodSlow: 0.22,
    xpBoost: 0.35,
    friendBoost: 0.35,
    heistCalm: 0.25,
    cookBoost: 0.25,
  };
  const BONUS_ORDER = ['gameCoins', 'gameEnergy', 'gameEase', 'consoleEase', 'clothDirt', 'sleepRec', 'moodSlow', 'xpBoost', 'friendBoost', 'heistCalm', 'cookBoost'];
  const BONUS_META = {
    gameCoins: { name: 'Монеты в играх', short: (v) => `+${Math.round(v * 100)}% монет` },
    gameEnergy: { name: 'Энергия в играх', short: (v) => `−${Math.round(v * 100)}% эн. игр` },
    gameEase: { name: 'Все игры проще', short: (v) => `игры −${Math.round(v * 100)}%` },
    consoleEase: { name: 'Игры на ТВ проще', short: (v) => `ТВ-игры −${Math.round(v * 100)}%` },
    clothDirt: { name: 'Чистота одежды', short: (v) => `одежда −${Math.round(v * 100)}%` },
    sleepRec: { name: 'Бодрость во сне', short: (v) => `сон +${Math.round(v * 100)}%` },
    moodSlow: { name: 'Медленнее спад шкал', short: (v) => `спад −${Math.round(v * 100)}%` },
    xpBoost: { name: 'Бонус опыта (XP)', short: (v) => `+${Math.round(v * 100)}% XP` },
    friendBoost: { name: 'Дружба с друзьями', short: (v) => `дружба +${Math.round(v * 100)}%` },
    heistCalm: { name: 'Тишина на вылазках', short: (v) => `вылазки −${Math.round(v * 100)}%` },
    cookBoost: { name: 'Еда и готовка', short: (v) => `еда +${Math.round(v * 100)}%` },
  };
  const fmtPerks = (perk) => {
    if (!perk) return '';
    const out = [];
    for (const k of BONUS_ORDER) {
      const v = perk[k];
      if (v > 0 && BONUS_META[k]) out.push(BONUS_META[k].short(v));
    }
    return out.join(' · ');
  };
  const SETS = [
    { id: 'sport', name: 'Спортсмен', items: ['headband', 'sweats', 'medal', 'sneakers'], tiers: [{ need: 2, perk: { gameEnergy: 0.05 } }, { need: 4, perk: { gameEnergy: 0.12, gameEase: 0.03 } }] },
    { id: 'cozy', name: 'Уютный дом', items: ['hoodie', 'scarf', 'slippers'], tiers: [{ need: 3, perk: { sleepRec: 0.10, moodSlow: 0.06 } }] },
    { id: 'tropical', name: 'Тропический отпуск', items: ['panama', 'hawaii', 'shorts'], tiers: [{ need: 3, perk: { friendBoost: 0.12, moodSlow: 0.05 } }] },
    { id: 'sailor', name: 'Морской волк', items: ['beret', 'aviator', 'sailor'], tiers: [{ need: 3, perk: { heistCalm: 0.10, clothDirt: 0.08 } }] },
    { id: 'street', name: 'Уличный стиль', items: ['cap', 'sun', 'leather', 'cargo'], tiers: [{ need: 2, perk: { heistCalm: 0.06 } }, { need: 4, perk: { heistCalm: 0.14, gameCoins: 0.06 } }] },
    { id: 'gamer', name: 'Геймер PRO', items: ['headphones', 'pixel', 'foncor_hoodie'], tiers: [{ need: 3, perk: { gameCoins: 0.10, gameEase: 0.04 } }] },
    { id: 'cyber', name: 'Киберпанк', items: ['cyber_visor', 'cyber_jacket', 'cyber_boots'], tiers: [{ need: 3, perk: { consoleEase: 0.05, gameEnergy: 0.10, xpBoost: 0.08 } }] },
    { id: 'gentleman', name: 'Джентльмен', items: ['tophat', 'monocle', 'tux', 'bowtie'], tiers: [{ need: 2, perk: { clothDirt: 0.06, friendBoost: 0.06 } }, { need: 4, perk: { clothDirt: 0.12, friendBoost: 0.14, xpBoost: 0.06 } }] },
    { id: 'royal', name: 'Монарх', items: ['crown', 'royal_robe', 'royal_pants', 'golden_boots'], tiers: [{ need: 2, perk: { gameCoins: 0.06, xpBoost: 0.06 } }, { need: 4, perk: { gameCoins: 0.12, xpBoost: 0.12, clothDirt: 0.08 } }] },
  ];
  const ITEM_SET = {};
  for (const st of SETS) for (const cid of st.items) ITEM_SET[cid] = st;
  const RARITY_META = {
    common: { id: 'common', name: 'Обычный', color: '#faf7f2', border: '#847b8c' },
    set: { id: 'set', name: 'Сет', color: '#69ef74', border: '#2f9e44' },
    blue: { id: 'blue', name: 'Редкий', color: '#6bc2ff', border: '#2d79c7' },
    yellow: { id: 'yellow', name: 'Эпический', color: '#ffe24a', border: '#c99714' },
    orange: { id: 'orange', name: 'Легендарный', color: '#ff9938', border: '#d96414' },
  };
  function itemRarity(kind, idOrObj) {
    if (kind === 'cloth') {
      const id = typeof idOrObj === 'string' ? idOrObj : null;
      if (id && ITEM_SET[id]) return 'set';
      const o = id ? CLOTHES[id] : idOrObj;
      return (o && o.rarity) || 'common';
    }
    if (kind === 'decor') {
      const o = typeof idOrObj === 'string' ? DECOR[idOrObj] : idOrObj;
      return (o && o.rarity) || 'common';
    }
    if (kind === 'up') return (idOrObj && idOrObj.rarity) || 'common';
    if (kind === 'phone') return (PHONE && PHONE.rarity) || 'common';
    return 'common';
  }
  const ROOMS = [
    { id: 'balcony', name: 'Балкон' }, { id: 'kitchen', name: 'Кухня' }, { id: 'hall', name: 'Прихожая' }, { id: 'zal', name: 'Зал' }, { id: 'bath', name: 'Ванная' },
  ];
  // Round 6 E: where a game runs — the phone, or a computer at least this good (index in DEVS)
  const DEVS = ['phone', 'old', 'laptop', 'tower'], DEV_NAME = { phone: 'Телефон', old: 'Старый компьютер', laptop: 'Ноутбук', tower: 'Мощный компьютер', switch2: 'Nintendo Switch 2', ps5: 'PS5 Pro' };
  const BOUGHT9 = ['kettle', 'micro', 'candles', 'guitar', 'router', 'hornets', 'toys', 'figsN', 'figsSP', 'washer']; // Round 9 #2: free before v6
  const CONSOLES = ['switch2', 'ps5']; // Round 7 #6: console games run on the zal TV (GAMES.dev = the console's DECOR id); pay = coins per level × pay
  const PHONE = { name: 'Телефон', price: 50, rarity: 'common', desc: 'В нём мини-игры. Без телефона игры закрыты!' }; // Round 7: bought in the tutorial with the starting 60 coins
  const GAMES = [
    { id: 'catch', dev: 'phone', pay: 1.00, sec: 15, name: 'Банановый ливень', icon: 'banana', iconKind: 'f', desc: 'Двигай Абибяна и лови бананы, прыгай за высокими. Кокосы бьют больно! Золотой банан — +2 монеты.' },
    { id: 'vine', dev: 'old', pay: 1.02, sec: 18, age: 'kid', name: 'Лианы', icon: 'tree', iconKind: 'i', desc: 'Прыгай по веткам всё выше. Держи палец слева или справа экрана. Ломкие ветки трескаются!' },
    { id: 'tsypa', dev: 'old', pay: 1.05, sec: 20, age: 'kid', name: 'Обезьянка-цыпа', icon: 'tsypa', iconKind: 'i', desc: 'Жми, чтобы подлететь. Пролетай обезьянкой-цыпой между колючими лианами!' },
    { id: 'bongo', dev: 'phone', pay: 1.00, sec: 10, name: 'Бонго-память', icon: 'drum', iconKind: 'i', desc: 'Запомни ритм и повтори его на барабанах. С каждым уровнем — длиннее.' },
    { id: 'gym', dev: 'laptop', pay: 1.00, sec: 12, age: 'teen', name: 'Качалка', icon: 'barbell', iconKind: 'i', desc: 'Жми, когда стрелка в зелёной зоне. Сжигает лишние килограммы!' },
    { id: 'stack', dev: 'tower', pay: 1.02, sec: 16, age: 'kid', name: 'Банановая башня', icon: 'stack', iconKind: 'i', desc: 'Кран носит ящики с бананами. Тапай — ящик падает на башню. Что свисает — отпиливается!' },
    { id: 'super', dev: 'switch2', pay: 1.08, sec: 22, name: 'Супер Абибян', icon: 'shroom', iconKind: 'i', desc: 'Беги направо до флажка! Тапай — прыжок, держи — выше. Прыгай грибам на головы, уворачивайся от пчёл и широких ям.' },
    { id: 'race', dev: 'ps5', pay: 1.10, sec: 22, name: 'Банановые гонки', icon: 'car', iconKind: 'i', desc: 'Гонка по шоссе! Веди машину пальцем, объезжай других, собирай бананы. Успей к финишу до конца времени!' },
    { id: 'space', dev: 'ps5', pay: 1.10, sec: 20, name: 'Космо-Абибян', icon: 'rocket', iconKind: 'i', desc: 'Абибян за штурвалом звёздного истребителя! Лови цветные капсулы пушек, вкусняшки и круши 4 уникальных боссов!' },
    { id: 'sling', dev: 'phone', pay: 1.02, sec: 16, name: 'Кокосовый тир', icon: 'sling', iconKind: 'i', desc: 'Тапай по целям или зажми для пробивного супер-кокоса! Ломай бочки, пиньяты и боссов в тире джунглей.' },
    { id: 'chef', dev: 'phone', pay: 1.00, sec: 15, name: 'Блинный шеф', icon: 'pan', iconKind: 'i', desc: 'Лови и подбрасывай блинчики сковородкой через ягоды и мёд до золотой корочки, собирай стопку и избегай углей!' },
    { id: 'dig', dev: 'laptop', pay: 1.04, sec: 18, age: 'kid', name: 'Клад в пещере', icon: 'pickaxe', iconKind: 'i', desc: 'Копай вглубь к сундуку кнопками или свайпами, собирай сверкающие самоцветы для факела и берегись валунов!' },
    { id: 'surf', dev: 'tower', pay: 1.05, sec: 17, age: 'kid', name: 'Банановый сёрф', icon: 'wave', iconKind: 'i', desc: 'Рассекай тропические волны на доске, собирай бананы, прыгай с трамплинов с трюками и обходи рифы и акул!' },
    { id: 'pong', dev: 'ps5', pay: 1.10, sec: 20, name: 'Арканоид джунглей', icon: 'paddle', iconKind: 'i', desc: 'Круши храм джунглей золотым кокосом, лови бонусы, делай супер-отбив и побеждай Тотем-боссов!' },
    { id: 'zuma', dev: 'switch2', pay: 1.12, sec: 22, name: 'Зума джунглей', icon: 'zuma', iconKind: 'i', desc: 'Стреляй цветными шарами из храма, собирай тройки и цепные реакции и не пусти змейку к пасти тотема!' },
  ];
  // every friend, in one place (FRIENDS, the save, the party, achievements all read this); Round 7 #2: + Жучок
  const FIDS = ['pusya', 'monty', 'mosq', 'zhuk'];
  const ACH = [
    // --- Уровни ---
    { id: 'lvl10', name: 'Бронзовый примат', desc: 'Достигни 10 уровня', goal: 10, val: (s) => s.lvl, coins: 25, tier: 'bronze', chain: 'lvl' },
    { id: 'lvl25', name: 'Серебряный примат', desc: 'Достигни 25 уровня', goal: 25, val: (s) => s.lvl, coins: 50, tier: 'silver', chain: 'lvl' },
    { id: 'lvl50', name: 'Золотой примат', desc: 'Достигни 50 уровня', goal: 50, val: (s) => s.lvl, coins: 100, tier: 'gold', chain: 'lvl' },

    // --- Еда и сытость ---
    { id: 'first_meal', name: 'Первый перекус', desc: 'Покорми Абибяна', goal: 1, val: (s) => s.stats.fed, coins: 10, tier: 'bronze', chain: 'fed' },
    { id: 'fed_silver', name: 'Сытый друг', desc: 'Покорми Абибяна 50 раз', goal: 50, val: (s) => s.stats.fed, coins: 35, tier: 'silver', chain: 'fed' },
    { id: 'fed_gold', name: 'Шеф-повар', desc: 'Покорми Абибяна 150 раз', goal: 150, val: (s) => s.stats.fed, coins: 80, tier: 'gold', chain: 'fed' },
    { id: 'gourmet', name: 'Гурман', desc: 'Попробуй 8 разных блюд', goal: 8, val: (s) => Object.keys(s.tried).length, coins: 35, tier: 'gold' },
    { id: 'skuf', name: 'Настоящий скуф', desc: 'Откорми до скуфа (в любом возрасте)', goal: 1, val: (s) => fat(s.kg, (AGES[s.grow.stage] || AGES[0]).kg) >= SKUF ? 1 : 0, coins: 50, tier: 'gold' },
    { id: 'slim', name: 'Фитоняшка', desc: 'Взрослым похудей до 7 кг после 11+ кг', goal: 1, val: (s) => (s.grow.stage >= AGE.adult && (s.stats.maxKgA || 0) >= 11 && s.kg <= 7) ? 1 : 0, coins: 40, tier: 'gold' },

    // --- Чистота ---
    { id: 'clean10', name: 'Чистюля', desc: 'Помой Абибяна 10 раз', goal: 10, val: (s) => s.stats.washed, coins: 25, tier: 'bronze', chain: 'clean' },
    { id: 'clean50', name: 'Сияющий мех', desc: 'Помой Абибяна 50 раз', goal: 50, val: (s) => s.stats.washed, coins: 50, tier: 'silver', chain: 'clean' },
    { id: 'clean150', name: 'Стерильный босс', desc: 'Помой Абибяна 150 раз', goal: 150, val: (s) => s.stats.washed, coins: 100, tier: 'gold', chain: 'clean' },

    // --- Сон и уют ---
    { id: 'sleepy', name: 'Соня', desc: 'Поспи 10 минут в сумме', goal: 600, val: (s) => Math.floor(s.stats.slept), coins: 30, fmt: (v) => Math.floor(v / 60) + ' мин', tier: 'gold' },
    { id: 'fashion', name: 'Модник', desc: 'Купи 5 вещей', goal: 5, val: (s) => s.stats.boughtClothes, coins: 40, tier: 'gold' },
    { id: 'designer', name: 'Дизайнер', desc: 'Купи 5 вещей для дома', goal: 5, val: (s) => s.stats.boughtDecor, coins: 40, tier: 'gold' },

    // --- Мини-игры ---
    { id: 'g_catch', name: 'Бананоед', desc: '10 уровень в «Банановом ливне»', goal: 10, val: (s) => s.best.catch, coins: 40, tier: 'gold' },
    { id: 'g_vine', name: 'Тарзан', desc: '10 уровень в «Лианах»', goal: 10, val: (s) => s.best.vine, coins: 40, tier: 'gold' },
    { id: 'g_tsypa', name: 'Клюк-клюк!', desc: '10 уровень в «Обезьянке-цыпе»', goal: 10, val: (s) => s.best.tsypa, coins: 40, tier: 'gold' },
    { id: 'g_bongo', name: 'Ритм-мастер', desc: '10 уровень в «Бонго»', goal: 10, val: (s) => s.best.bongo, coins: 40, tier: 'gold' },
    { id: 'g_gym', name: 'Качок', desc: '10 уровень в «Качалке»', goal: 10, val: (s) => s.best.gym, coins: 40, tier: 'gold' },
    { id: 'g_stack', name: 'Прораб', desc: '10 уровень в «Банановой башне»', goal: 10, val: (s) => s.best.stack || 0, coins: 50, tier: 'gold' },
    { id: 'g_super', name: 'Супер-прыгун', desc: '10 уровень в «Супер Абибяне»', goal: 10, val: (s) => s.best.super || 0, coins: 60, tier: 'gold' },
    { id: 'g_race', name: 'Гонщик', desc: '10 уровень в «Банановых гонках»', goal: 10, val: (s) => s.best.race || 0, coins: 70, tier: 'gold' },
    { id: 'g_space', name: 'Космонавт', desc: '10 уровень в «Космо-Абибяне»', goal: 10, val: (s) => s.best.space || 0, coins: 70, tier: 'gold' },
    { id: 'g_sling', name: 'Снайпер джунглей', desc: '10 уровень в «Кокосовом тире»', goal: 10, val: (s) => s.best.sling || 0, coins: 40, tier: 'gold' },
    { id: 'g_chef', name: 'Шеф-блинопек', desc: '10 уровень в «Блинном шефе»', goal: 10, val: (s) => s.best.chef || 0, coins: 40, tier: 'gold' },
    { id: 'g_dig', name: 'Кладоискатель', desc: '10 уровень в «Кладе в пещере»', goal: 10, val: (s) => s.best.dig || 0, coins: 50, tier: 'gold' },
    { id: 'g_surf', name: 'Король волны', desc: '10 уровень в «Банановом сёрфе»', goal: 10, val: (s) => s.best.surf || 0, coins: 55, tier: 'gold' },
    { id: 'g_pong', name: 'Разрушитель храма', desc: '10 уровень в «Арканоиде джунглей»', goal: 10, val: (s) => s.best.pong || 0, coins: 70, tier: 'gold' },
    { id: 'g_zuma', name: 'Мастер Зумы', desc: '10 уровень в «Зуме джунглей»', goal: 10, val: (s) => s.best.zuma || 0, coins: 70, tier: 'gold' },

    // --- Богатство ---
    { id: 'rich', name: 'Копилка', desc: 'Заработай 500 монет', goal: 500, val: (s) => s.totalCoins, coins: 30, tier: 'bronze', chain: 'rich' },
    { id: 'rich2500', name: 'Банкир', desc: 'Заработай 2500 монет', goal: 2500, val: (s) => s.totalCoins, coins: 70, tier: 'silver', chain: 'rich' },
    { id: 'rich10000', name: 'Миллионер', desc: 'Заработай 10000 монет', goal: 10000, val: (s) => s.totalCoins, coins: 150, tier: 'gold', chain: 'rich' },

    // --- Ласка и общение ---
    { id: 'talk', name: 'Ласкуша', desc: 'Погладь Абибяна 5 раз', goal: 5, val: (s) => s.stats.petted || 0, coins: 15, tier: 'bronze', chain: 'pet' },
    { id: 'pet50', name: 'Обнимашки', desc: 'Погладь Абибяна 50 раз', goal: 50, val: (s) => s.stats.petted, coins: 25, tier: 'silver', chain: 'pet' },
    { id: 'pet200', name: 'Главный ласкун', desc: 'Погладь Абибяна 200 раз', goal: 200, val: (s) => s.stats.petted, coins: 75, tier: 'gold', chain: 'pet' },

    // --- Фотографии ---
    { id: 'photo', name: 'Фотограф', desc: 'Сделай фото', goal: 1, val: (s) => s.stats.photos, coins: 10, tier: 'bronze', chain: 'photo' },
    { id: 'photo10', name: 'Фотокорреспондент', desc: 'Сделай 10 снимков', goal: 10, val: (s) => s.stats.photos, coins: 35, tier: 'silver', chain: 'photo' },
    { id: 'photo30', name: 'Папарацци', desc: 'Сделай 30 снимков', goal: 30, val: (s) => s.stats.photos, coins: 80, tier: 'gold', chain: 'photo' },

    // --- Серия посещений ---
    { id: 'streak7', name: 'Неделя дружбы', desc: 'Заходи 7 дней подряд', goal: 7, val: (s) => s.daily.best || 0, coins: 35, tier: 'bronze', chain: 'streak' },
    { id: 'streak21', name: 'Верный друг', desc: 'Заходи 21 день подряд', goal: 21, val: (s) => s.daily.best || 0, coins: 75, tier: 'silver', chain: 'streak' },
    { id: 'streak50', name: 'Неразлучные', desc: 'Заходи 50 дней подряд', goal: 50, val: (s) => s.daily.best || 0, coins: 150, tier: 'gold', chain: 'streak' },

    // --- Дуэли с друзьями ---
    { id: 'duelist', name: 'Дуэлянт', desc: 'Выиграй 5 дуэлей у друзей', goal: 5, val: (s) => FIDS.reduce((n, k) => n + ((s.friends && s.friends[k] && s.friends[k].w) || 0), 0), coins: 25, tier: 'bronze', chain: 'duels' },
    // --- Желания ---
    { id: 'wants10', name: 'Исполнитель желаний', desc: 'Исполни 10 желаний', goal: 10, val: (s) => s.stats.wants || 0, coins: 25, tier: 'bronze', chain: 'wants' },
    { id: 'wants40', name: 'Добрый джинн', desc: 'Исполни 40 желаний', goal: 40, val: (s) => s.stats.wants || 0, coins: 60, tier: 'silver', chain: 'wants' },
    { id: 'wants100', name: 'Повелитель судеб', desc: 'Исполни 100 желаний', goal: 100, val: (s) => s.stats.wants || 0, coins: 120, tier: 'gold', chain: 'wants' },
    { id: 'duelist20', name: 'Мастер дуэлей', desc: 'Выиграй 20 дуэлей у друзей', goal: 20, val: (s) => FIDS.reduce((n, k) => n + ((s.friends && s.friends[k] && s.friends[k].w) || 0), 0), coins: 60, tier: 'silver', chain: 'duels' },
    { id: 'duelist50', name: 'Чемпион ринга', desc: 'Выиграй 50 дуэлей у друзей', goal: 50, val: (s) => FIDS.reduce((n, k) => n + ((s.friends && s.friends[k] && s.friends[k].w) || 0), 0), coins: 120, tier: 'gold', chain: 'duels' },

    // --- Задания дня ---
    { id: 'tasks10', name: 'Работяга', desc: 'Выполни 10 заданий дня', goal: 10, val: (s) => s.stats.tasks || 0, coins: 25, tier: 'bronze', chain: 'tasks' },
    { id: 'tasks50', name: 'Стахановец', desc: 'Выполни 50 заданий дня', goal: 50, val: (s) => s.stats.tasks || 0, coins: 70, tier: 'silver', chain: 'tasks' },
    { id: 'tasks150', name: 'Герой труда', desc: 'Выполни 150 заданий дня', goal: 150, val: (s) => s.stats.tasks || 0, coins: 150, tier: 'gold', chain: 'tasks' },

    // --- Взросление и сад ---
    { id: 'garden', name: 'Садовник', desc: 'Собери 20 бананов с дерева', goal: 20, val: (s) => s.stats.harvested, coins: 35, tier: 'gold' },
    { id: 'grow1', name: 'Подрос!', desc: 'Вырасти до Детёныша', goal: 1, val: (s) => s.grow.stage >= AGE.kid ? 1 : 0, coins: 30, tier: 'bronze', chain: 'grow' },
    { id: 'grow2', name: 'Переходный возраст', desc: 'Вырасти до Подростка', goal: 1, val: (s) => s.grow.stage >= AGE.teen ? 1 : 0, coins: 50, tier: 'silver', chain: 'grow' },
    { id: 'grow3', name: 'Совсем взрослый', desc: 'Вырасти до Взрослого', goal: 1, val: (s) => s.grow.stage >= AGE.adult ? 1 : 0, coins: 80, tier: 'gold', chain: 'grow' },
    { id: 'grow4', name: 'Легенда двора', desc: 'Стань Легендой', goal: 1, val: (s) => s.grow.stage >= AGE.legend ? 1 : 0, coins: 150, tier: 'gold', chain: 'grow' },
    { id: 'care7', name: 'Заботливый', desc: '7 дней заботы', goal: 7, val: (s) => s.grow.days, coins: 50, tier: 'gold' },

    // --- Друзья и события ---
    { id: 'bff', name: 'Лучшие друзья', desc: 'Поболтай с Пусей, Монти, Москитом и Жучком', goal: 4, val: (s) => FIDS.filter((k) => s.friends && s.friends[k] && s.friends[k].chat > 0).length, coins: 35, tier: 'gold' },
    { id: 'tastes', name: 'Знаток вкусов', desc: 'Узнай любимую еду Пуси, Монти, Москита и Жучка', goal: 4, val: (s) => FIDS.filter((k) => s.friends && s.friends[k] && s.friends[k].known && Object.values(s.friends[k].known).includes('fav')).length, coins: 40, tier: 'gold' },
    { id: 'chef', name: 'Блинный мастер', desc: 'Испеки 10 блинчиков', goal: 10, val: (s) => s.stats.pancakes || 0, coins: 35, tier: 'gold' },
    { id: 'laundry', name: 'Прачечная', desc: 'Постирай 5 раз', goal: 5, val: (s) => s.stats.washes || 0, coins: 30, tier: 'gold' },
    { id: 'explorer', name: 'Всё потрогал', desc: 'Найди 25 приколов в квартире', goal: 25, val: (s) => Object.keys((s.gags && s.gags.seen) || {}).length, coins: 50, tier: 'gold' },
    { id: 'party', name: 'Все в сборе', desc: 'Устрой вечеринку «Все вместе»', goal: 1, val: (s) => s.stats.parties || 0, coins: 35, tier: 'gold' },
    { id: 'bestie', name: 'Не разлей вода', desc: 'Стань лучшим другом для кого-нибудь', goal: 1, val: (s) => FIDS.some((k) => s.friends && s.friends[k] && (s.friends[k].lv || 0) >= 3) ? 1 : 0, coins: 50, tier: 'gold' },
    { id: 'champ', name: 'Чемпион недели', desc: 'Займи 1-е место в турнире недели', goal: 1, val: (s) => (s.tour && s.tour.wins) || 0, coins: 50, tier: 'gold' },
    { id: 'g_cheeps_hunter', name: 'Гроза Чепса', desc: 'Прогони Чепса 10 раз в квартире или мини-играх', goal: 10, val: (s) => ((s.cheeps && ((s.cheeps.shooed || 0) + (s.cheeps.mgShooed || 0))) || 0), coins: 45, tier: 'gold', ok: (s) => ((s.cheeps && ((s.cheeps.shooed || 0) + (s.cheeps.mgShooed || 0))) || 0) >= 10 },
    { id: 'dasha24', name: '24 секрета', desc: 'Найди все 24 спрятанных сердечка Дашулика', goal: 24, val: (s) => (s && s.ach && s.ach.dasha24) ? 24 : 0, coins: 50, cond: (s) => !!(s && s.ach && s.ach.dasha24), tier: 'gold' },
  ];
  const achList = (s) => ACH.filter((a) => !a.cond || a.cond(s));
  const visibleAchs = (s) => {
    const all = achList(s);
    const seen = new Set();
    const res = [];
    const achMap = (s && s.ach) || {};
    for (const a of all) {
      if (a.chain) {
        if (seen.has(a.chain)) continue;
        seen.add(a.chain);
        const chainItems = all.filter((x) => x.chain === a.chain);
        const active = chainItems.find((x) => !achMap[x.id]);
        res.push(active || chainItems[chainItems.length - 1]);
      } else {
        res.push(a);
      }
    }
    return res;
  };
  const STAGES = [{ f: 0, name: 'Стройняшка' }, { f: 0.2, name: 'Упитанный' }, { f: 0.45, name: 'Пузатик' }, { f: 0.72, name: 'Скуф' }];
  const KG0 = 6, KG1 = 18.5; // fatness 0..1 maps to weight range
  const fat = (kg, k = 1) => Math.max(0, Math.min(1, (kg - KG0 * k) / ((KG1 - KG0) * k)));
  const stage = (kg, k = 1) => { const f = fat(kg, k); let s = STAGES[0]; for (const st of STAGES) if (f >= st.f) s = st; return s; }; // Round 6: a skuf at any age
  const SKUF = STAGES[3].f, skufKg = (k = 1) => KG0 * k + SKUF * (KG1 - KG0) * k;
  // ---- growth: the monkey grows up from care over many days (pts = care points, days = days with 30+ care) ----
  // Round 8: 10 smaller stages — the newborn keeps its size (44 px), every stage only a little taller (adult 70 px, was 108); Кроха, Малыш, Карапуз only babble («Э-э-э»), the adult can become a skuf
  const AGES = [
    // 10 stages: slow growth up to 90 days for the final Legend stage, proportional milestones
    { id: 'newborn', name: 'Кроха', pts: 0, days: 0, age: 0, s: 0.42, voice: 1.03, kg: 0.2, babble: 1, lines: 'baby' },
    { id: 'baby', name: 'Малыш', pts: 350, days: 5, age: 0.1, s: 0.443, voice: 1.02, kg: 0.3, babble: 1, lines: 'baby' },
    { id: 'toddler', name: 'Карапуз', pts: 700, days: 9, age: 0.2, s: 0.459, voice: 1.005, kg: 0.38, babble: 1, lines: 'baby' },
    { id: 'kid', name: 'Детёныш', pts: 1100, days: 14, age: 0.3, s: 0.486, voice: 0.99, kg: 0.45, lines: 'kid' },
    { id: 'school', name: 'Школьник', pts: 1500, days: 18, age: 0.45, s: 0.514, voice: 0.98, kg: 0.53, lines: 'kid' },
    { id: 'teen', name: 'Подросток', pts: 2000, days: 23, age: 0.6, s: 0.544, voice: 0.965, kg: 0.62, lines: 'teen' },
    { id: 'young', name: 'Юнец', pts: 2600, days: 28, age: 0.75, s: 0.565, voice: 0.955, kg: 0.7, lines: 'teen' },
    { id: 'grown', name: 'Молодой', pts: 3600, days: 38, age: 0.88, s: 0.596, voice: 0.95, kg: 0.8, lines: 'teen' },
    { id: 'adult', name: 'Взрослый', pts: 5200, days: 56, age: 1, s: 0.621, voice: 0.94, kg: 1, perk: 'вырос совсем большим' },
    { id: 'legend', name: 'Легенда', pts: 8000, days: 90, age: 1, s: 0.623, voice: 0.93, kg: 1, legend: 1, perk: 'ежедневный подарок ×2' },
  ];
  // the Round 6/7 table (7 stages) — v4 saves keep their stage by id, the weight follows the new factor
  const AGES_V4 = [
    { id: 'newborn', kg: 0.2 }, { id: 'baby', kg: 0.3 }, { id: 'kid', kg: 0.45 }, { id: 'teen', kg: 0.62 }, { id: 'young', kg: 0.8 }, { id: 'adult', kg: 1 }, { id: 'legend', kg: 1 },
  ];
  // items name the stage they open at ('kid' | 'teen' | 'adult'); turned into stage indices once, so the rules compare numbers
  const AGE = {}; AGES.forEach((a, i) => { AGE[a.id] = i; });
  for (const o of [...Object.values(FOODS), ...Object.values(CLOTHES), ...GAMES]) if (typeof o.age === 'string') { if (!(o.age in AGE)) throw new Error('unknown age ' + o.age); o.age = AGE[o.age]; }
  for (const o of Object.values(CLOTHES)) if (typeof o.gift === 'string') o.gift = AGE[o.gift]; // Round 17: the growth-party gift of that stage
  const GIFT = (i) => Object.keys(CLOTHES).find((id) => CLOTHES[id].gift === i) || null;
  // daily care cap; per-source caps stop spamming one action
  const GROW = { cap: 100, dayMin: 30, caps: { friend: 8, pet: 10, sleep: 15, game: 30, food: 30, wash: 18, want: 20, harvest: 8, mic: 3, photo: 2, water: 2 } };
  // daily tasks: progress = stats[k] growth since the day started
  const TASKS = [
    { id: 'feed', t: 'Покорми 4 раза', k: 'fed', n: 4, coins: 15, ic: ['f', 'banana'], care: 1 },
    { id: 'wash', t: 'Искупай под душем', k: 'washed', n: 1, coins: 15, ic: ['i', 'shower'], care: 1 },
    { id: 'sleep', t: 'Уложи спать на 3 минуты', k: 'slept', n: 180, coins: 15, ic: ['i', 'moon'], care: 1, fmt: (v) => Math.floor(v / 60) + '/3 мин' },
    { id: 'pet', t: 'Погладь 15 раз', k: 'petted', n: 15, coins: 12, ic: ['i', 'heart'] },
    { id: 'tickle', t: 'Пощекочи пузико 6 раз', k: 'tickled', n: 6, coins: 12, ic: ['i', 'fun'] },
    { id: 'levels', t: 'Пройди 3 уровня в мини-играх', k: 'levels', n: 3, coins: 20, ic: ['i', 'game'] },
    { id: 'gcoins', t: 'Заработай 15 монет в играх', k: 'gameCoins', n: 15, coins: 20, ic: ['i', 'coin'] },
    { id: 'harvest', t: 'Собери 3 банана с дерева', k: 'harvested', n: 3, coins: 15, ic: ['i', 'tree'] },
    { id: 'water', t: 'Полей банановое дерево', k: 'watered', n: 1, coins: 10, ic: ['i', 'can'] },
    { id: 'photo', t: 'Сделай фото на память', k: 'photos', n: 1, coins: 10, ic: ['i', 'camera'] },
    { id: 'cloth', t: 'Примерь наряд в гардеробе', k: 'cloth', n: 1, coins: 10, ic: ['i', 'shirt'] },
    { id: 'wants', t: 'Исполни 2 желания', k: 'wants', n: 2, coins: 20, ic: ['i', 'star'] },
  ];
  const TASK = {}; for (const t of TASKS) TASK[t.id] = t;
  // what opens up at growth stage i (foods, clothes, games with age === i)
  function unlocks(i) {
    const n = []; for (const id of FOOD_ORDER) if ((FOODS[id].age || 0) === i) n.push(FOODS[id].name);
    for (const g of GAMES) if ((g.age || 0) === i) n.push('игра «' + g.name + '»');
    for (const id in CLOTHES) if ((CLOTHES[id].age || 0) === i) n.push(CLOTHES[id].name);
    if (AGES[i] && AGES[i].perk) n.push(AGES[i].perk); return n;
  }

  // friendship: points to reach each level, coins for it, what it gives; names by gender
  const FSHIP = { at: [0, 50, 150, 350, 750], coins: [0, 15, 30, 50, 100], m: ['Знакомый', 'Приятель', 'Друг', 'Лучший друг', 'Друг навек'], f: ['Знакомая', 'Приятельница', 'Подруга', 'Лучшая подруга', 'Подруга навек'],
    perk: ['', 'приносит гостинцы, когда приходит в гости', 'особый приём чаще (перезарядка −25%)', 'приходит в гости чаще и с гостинцами', 'особый приём вдвое чаще'],
    mood: { happy: ['счастлив', 'счастлива'], ok: ['доволен', 'довольна'], meh: ['скучает', 'скучает'], sulky: ['обиделся', 'обиделась'] } };
  const DUEL_CD = 3600e3;
  const DUELS = [
    { id: 'd_pusya', fid: 'pusya', base: 'd_pusya', name: 'Тише едешь', first: 5, desc: 'Держи палец, чтобы красться к миске Пуси. Услышал сигнал «!» — замри! Пошевелишься, когда Пуся смотрит, — очко ей. Кто первым наберёт 5?', hint: 'держи палец / пробел — идти, отпусти — замереть' },
    { id: 'd_monty', fid: 'monty', base: 'd_monty', name: 'Бей крота', first: 6, desc: 'Крот Монти выглядывает из нор на балконе. Тапни прямо по нему — плюшевый бонк и очко тебе! Промах по пустой норке или опоздал — очко Монти. До 6!', hint: 'тапай по норке с Монти или 1–6' },
    { id: 'd_mosq', fid: 'mosq', base: 'd_mosq', name: 'Горячий пузырь', first: 5, desc: 'Мыльный пузырь летает между тобой и Москитом и раздувается: синий → жёлтый → красный. Отбей в нижней зоне, а на красном — мощный удар! Лопнет у Москита — очко тебе. До 5!', hint: 'тапай или пробел, когда пузырь в зоне' },
    { id: 'd_keys', fid: 'zhuk', base: 'keys', name: 'Ключики', first: 5, desc: 'Брелоки лежат рубашкой вверх. Открой два: одинаковые — пара твоя, и ходишь ещё. Запоминай, что открывал Жучок! Кто первым соберёт 5 пар?', hint: 'тапай брелоки или стрелки + пробел' },
  ];
  const xpNeed = (lvl) => 30 + lvl * 20;
  // Round 22 «Подарок для Дашулика»: the game is a 24th-birthday present. The first start is a gift box; on her birthday (or on her first
  // visit within GRACE days after it) the zal is decorated and the friends throw a party with a cake of AGE candles she blows out.
  const DASHA = {
    name: 'Дашулик', m: 11, d: 21, year0: 2026, age0: 24, grace: 4, coins: 0, cakes: 2,
    party: { // the friends at her party (they speak in their own sounds, the text is in the bubble)
      surprise: { pusya: 'Мур! Сюрприз! С днём рождения, Дашулик!', monty: 'Бу-бу! С днём рождения, Дашулик!', mosq: 'З-з-з! Поздравляем! Ура-а-а!', zhuk: 'Жу-жу! С днём рождения! Я принёс шарик!' },
      cheer: { pusya: 'Мур-р! Все свечки задула!', monty: 'Бу-бу! Вот это сила!', mosq: 'З-з-з! Ура! Ура!', zhuk: 'Жу-жу! Желание сбудется!' },
      gift: { pusya: 'Мур! А наш подарок — этот большущий торт!', monty: 'Бу-бу… Мы вместе испекли этот торт!', mosq: 'З-з-з! Угощайтесь все тортиком!', zhuk: 'Жу-жу! Мы все старались над тортиком!' },
      bye: { pusya: 'Мур! С праздником, Дашулик!', monty: 'Бу-бу… Расти большой! Ой, ты уже…', mosq: 'З-з-з! Самый лучший праздник!', zhuk: 'Жу-жу! Пока-пока, Дашулик!' },
    },
  };
  return {
    DASHA, GIFT, DEVS, DEV_NAME, BOUGHT9, CONSOLES, PHONE, SKUF, skufKg,
    FOODS, FOOD_ORDER, SLOTS, CLOTHES, DECOR, UPGRADES, BONUS_CAPS, BONUS_ORDER,
    BONUS_META, fmtPerks, SETS, ITEM_SET, RARITY_META, itemRarity, ROOMS, GAMES,
    ACH, achList, visibleAchs, STAGES, fat, stage, xpNeed, KG0, KG1, AGES,
    AGES_V4, AGE, GROW, TASKS, TASK, unlocks, FIDS, DUELS, DUEL_CD, FSHIP,
  };
})();
