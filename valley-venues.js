export const valleyVenues = {
    restaurant: { title: 'Ресторан · Лаванда', place: 'cafe', entry: [32, -6], open: 1560, close: 3150, capacity: 8, theme: 0xa06d42, stay: 68 },
    bar: { title: 'Бар · Лаванда', place: 'shops', entry: [-8, 69], open: 2310, close: 3200, capacity: 6, theme: 0x854b60, stay: 52 },
    coffee: { title: 'Кофейня · Каменка', place: 'shops', entry: [-11, 67], open: 1150, close: 2920, capacity: 6, theme: 0xa3764b, stay: 48 },
    clothes: { title: 'Магазин одежды · Лаванда', place: 'shops', entry: [3, 71], open: 1240, close: 2940, capacity: 5, theme: 0x397477, stay: 54 },
    food: { title: 'Продукты · Каменка', place: 'shops', entry: [-3, 69], open: 1120, close: 3030, capacity: 6, theme: 0x68734d, stay: 47 },
    hall: { title: 'Роза Холл · концертный зал', place: 'park', entry: [370, 39], open: 2460, close: 3250, capacity: 12, theme: 0x803847, stay: 90 },
    station: { title: 'Ж/д вокзал · зал ожидания', place: 'park', entry: [220, -45], open: 1050, close: 3280, capacity: 12, theme: 0x52707c, stay: 46 },
    olympia: { title: 'Олимпия · кассовый зал', place: 'hill', entry: [74, 90], open: 1340, close: 3020, capacity: 6, theme: 0x8c4b4e, stay: 34 },
    strela: { title: 'Стрела · кассовый зал', place: 'shops', entry: [-109, 107], open: 1490, close: 2650, capacity: 6, theme: 0x3e6476, stay: 34 },
    tirol: { title: 'Тироль · музей канатной дороги', place: 'shops', entry: [-143.58, 95.62], open: 1570, close: 2670, capacity: 6, theme: 0x77785d, stay: 34 },
    salon: { title: 'Салон красоты · Долина', place: 'shops', entry: [4, 72], open: 1360, close: 2820, capacity: 4, theme: 0x855c79, stay: 61 },
    gym: { title: 'Спортзал · Долина', place: 'cafe', entry: [35, -7], open: 1170, close: 2950, capacity: 5, theme: 0x55767f, stay: 58 },
    arcade: { title: 'Игровая гостиная · Лаванда', place: 'shops', entry: [-5, 71], open: 1600, close: 3070, capacity: 6, theme: 0x705380, stay: 56 },
};
export const valleyVenueIds = Object.keys(valleyVenues);
export function valleyEvent(day) {
    const titles = ['Камерный концерт', 'Вечер танцев', 'Кино в горах', 'Городской джем'];
    return { title: titles[day % titles.length], at: 2520 + (day % 3) * 78, venue: 'hall' };
}
export function venueSpot(id, slot, staff = false) {
    if (staff)
        return [-3.6, -3.1];
    if (id === 'hall')
        return [(-2.7 + (slot % 4) * 1.8), .5 - Math.floor(slot / 4) * 1.13];
    if (id === 'station' || id === 'olympia' || id === 'strela' || id === 'tirol')
        return [(slot % 2 ? -1 : 1) * (1.67 + Math.floor(slot % 6 / 2) * .8), 1 - Math.floor(slot / 6) * 2.3];
    return [(slot % 2 ? -1 : 1) * (1.8 + Math.floor(slot / 2) % 2 * 1.16), 1.18 - Math.floor(slot / 4) * 2.58];
}
//# sourceMappingURL=valley-venues.js.map