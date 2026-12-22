// Authored local-space floor plans. X is measured along the entrance façade;
// D is depth into the room. Each named waypoint is a public destination.
export const plans={
 rent:{
  name:'Прокат · технологический маршрут',
  zones:[
   ['check','Оформление',-3.13,2.45,4.55,3.98,'threshold'],
   ['return','Возврат',3.38,6.30,4.32,3.2,'threshold'],
   ['fit','Примерка ботинок',-3.25,9.36,5.38,8.45,'fit'],
   ['issue','Выдача лыж и досок',2.48,12.98,4.54,7.12,'threshold'],
   ['tune','Проверка снаряжения',-2.6,16.34,6.22,2.83,'fit'],
   ['work','Сушка · сервис · склад',-1.4,21.92,11.15,4.88,'service']
  ],
  counters:[[-3.6,3.25,2.55,'1 · Оформление'],[3.45,5.89,2.17,'Возврат'],[2.65,14.17,2.3,'3 · Выдача']],
  furniture:[
   ['SkiRack',-4.72,1.0,Math.PI],['BoardRack',3.85,1.07,Math.PI],
   ['FittingWall',-5.16,7.0,-Math.PI/2],['FittingWall',-5.66,10.7,-Math.PI/2],['FittingWall',-6.14,13.85,-Math.PI/2],
   ['FittingBench',-3.02,6.78,Math.PI/2],['FittingBench',-3.02,9.26,Math.PI/2],['FittingBench',-3.02,11.73,Math.PI/2],
   ['BoardRack',4.28,8.02,Math.PI/2],['SkiRack',4.15,10.39,Math.PI/2],['SkiRack',3.66,16.61,Math.PI/2],
   ['FittingBench',-5.18,15.61,0],['FittingBench',-5.24,17.07,0],
   ['FittingWall',-6.36,21.16,-Math.PI/2],['SkiRack',0.76,21.36,Math.PI/2],['SkiRack',-1.44,23.76,Math.PI],
   ['BoardRack',2.72,22.73,Math.PI/2],['FittingWall',-5.22,24.01,Math.PI]
  ],
  partitions:[[-3.06,18.75,8.90,.16,'service'],[3.16,18.75,2.05,.16,'service']],
  signs:[[-3.52,5.28,'02  ПРИМЕРКА','Ботинки · размеры'],[3.3,9.73,'03  ВЫДАЧА','Лыжи · сноуборды'],[3.15,4.58,'↶  ВОЗВРАТ','Отдельная стойка'],[-4.2,18.75,'СЕРВИС','Сушка · обслуживание']],
  targets:{desk:[-2.9,1.91],returns:[2.24,4.62],fitting:[-1.88,9.21],issue:[1.64,12.85],service:[.05,20.35]}
 },
 locker:{
  name:'Хранение · шкафчики и переобувание',
  zones:[
   ['front','Приём багажа',-6.15,3.35,7.18,5.0,'threshold'],
   ['bag','Крупный багаж',6.68,3.5,5.85,5.3,'fit'],
   ['left','Шкафчики A',-5.24,12.03,9.82,10.69,'fit'],
   ['right','Шкафчики B',5.72,12.03,9.90,10.69,'fit'],
   ['change','Переобувание и приватные кабины',0,22.15,19.73,7.71,'threshold'],
   ['staff','Персонал · выдача вещей',.58,27.21,19.65,2.12,'service']
  ],
  counters:[[-6.77,4.04,3.3,'Приём багажа']],
  furniture:[
   ['Luggage',7.28,3.14,0],['Luggage',8.87,3.54,0],['FittingBench',6.65,5.34,0],['FittingBench',8.88,5.34,0],
   ...[7.75,10.15,12.55,14.95].flatMap((d)=>[
    ['Lockers',-7.06,d,Math.PI/2],['Lockers',-7.78,d,-Math.PI/2],
    ['Lockers',-2.83,d,-Math.PI/2],['Lockers',2.83,d,Math.PI/2],
    ['Lockers',7.06,d,-Math.PI/2],['Lockers',7.78,d,Math.PI/2]
   ]),
   ...[8.3,13.10,17.3].flatMap((d)=>[['FittingBench',-4.92,d,Math.PI/2],['FittingBench',5.0,d,Math.PI/2]]),
   ['FittingBench',-7.8,21.12,0],['FittingBench',-5.77,21.12,0],['FittingBench',6.01,21.12,0],['FittingBench',8.03,21.12,0],
   ['FittingBench',-7.8,23.50,0],['FittingBench',-5.70,23.50,0],['FittingBench',6.04,23.50,0],['FittingBench',8.08,23.50,0],
   ...[-7,-4.7,-2.35,0,2.35,4.70,7.05].map(x=>['Lockers',x,27.5,0])
  ],
  partitions:[[-8.87,19.75,2.35,.15,'privacy'],[-5.0,19.75,2.22,.15,'privacy'],[5.0,19.75,2.22,.15,'privacy'],[8.87,19.75,2.35,.15,'privacy'],[0,25.70,9.08,.16,'service'],[6.95,25.70,3.10,.16,'service'],[-6.95,25.70,3.10,.16,'service']],
  signs:[[-4.5,6.20,'A  ШКАФЧИКИ','Левая секция'],[4.5,6.20,'B  ШКАФЧИКИ','Правая секция'],[0,18.7,'ПЕРЕОБУВАНИЕ  ↑','Скамьи и кабины'],[-6,2.92,'БАГАЖ','Приём и выдача']],
  targets:{baggage:[-5.41,2.73],bankA:[-4.72,10.08],bankB:[5.09,10.3],change:[0,22.32]}
 },
 court:{
  name:'Мзымта Двор · петля торговой галереи',
  zones:[
   ['preview','Сезонная выкладка',0,3.0,11.7,4.26,'threshold'],
   ['ceramic','Керамическая мастерская',-5.97,11.57,7.18,10.3,'fit'],
   ['wood','Дерево и подарки',5.46,8.76,6.16,7.43,'threshold'],
   ['textile','Текстиль',6.16,17.28,8.50,7.96,'fit'],
   ['market','Ярмарочная галерея',16.0,16.77,9.35,10.84,'threshold'],
   ['show','Сезонная выставка',23.84,12.06,5.72,12.95,'fit'],
   ['work','Склад и мастерские',7.65,26.78,31.35,4.55,'service']
  ],
  counters:[[4.75,4.10,2.94,'Касса'],[-7.6,11.23,2.32,'Керамика'],[19.35,17.91,2.36,'Упаковка']],
  furniture:[
   ['CraftIsland',-4.04,1.90,0],['CraftIsland',4.10,1.9,0],
   ['CeramicsShelf',-7.49,2.10,-Math.PI/2],['TextileShelf',7.57,2.08,Math.PI/2],
   ['CeramicsShelf',-8.08,5.18,-Math.PI/2],['CeramicsShelf',-8.45,8.22,-Math.PI/2],['CeramicsShelf',-9.03,14.13,-Math.PI/2],['CeramicsShelf',-9.57,17.63,-Math.PI/2],['CeramicsShelf',-9.93,20.77,-Math.PI/2],
   ...[6.0,9.0,12.0,16.07,20.1].map(d=>['CraftIsland',-4.26,d,Math.PI/2]),
   ['ParcelStack',7.36,6.38,0],['CraftIsland',4.79,7.56,0],['CraftIsland',4.79,10.18,0],
   ...[7.0,9.7,13.0,15.40,18.02,21.4].map(d=>['TextileShelf',8.10,d,Math.PI/2]),
   ...[13.39,16.42,19.44].flatMap(d=>[['CraftIsland',5.02,d,Math.PI/2],['CraftIsland',12.8,d,0],['CraftIsland',16.52,d,0],['CraftIsland',22.68,d,Math.PI/2]]),
   ...[2.3,5.4,8.45,11.52,14.53,17.66,20.70].map(d=>['CeramicsShelf',25.25,d,Math.PI/2]),
   ...[4.2,7.4,10.6,14.1,17.3,20.5].map(x=>['TextileShelf',x,22.5,0]),
   ...[-8,-5.51,-3.02,1,4,7,10,13].map(x=>['ParcelStack',x,26.75,0]),
   ['ParcelStack',20.5,5.70,0],['TextileShelf',21.5,7.10,Math.PI/2],['CeramicsShelf',18.12,10.33,Math.PI],
   ['PendantCluster',-4.9,7.5,0,.93,2.34],['PendantCluster',4.2,7.9,0,.93,2.34],
   ['PendantCluster',-5.3,14.2,0,.93,2.34],['PendantCluster',5.3,16.6,0,.93,2.34],
   ['PendantCluster',13.8,16.6,0,.93,2.34],['PendantCluster',22.0,14.3,0,.93,2.34]
  ],
  partitions:[
   [-9.15,23.42,4.20,.18,'service'],[-4.85,23.42,3.0,.18,'service'],[4.83,24.81,10.0,.18,'service'],[13.10,24.81,2.60,.18,'service'],
   [13.3,8.9,2.92,.14,'wing'],[18.6,5.1,.16,5.85,'wing']
  ],
  signs:[[-5.05,5.24,'КЕРАМИКА','Посуда и мастерская'],[5.2,6.45,'ДЕРЕВО','Подносы и подарки'],[4.75,12.20,'ТЕКСТИЛЬ','Шерсть и лён'],[14.55,11.45,'ЯРМАРКА  →','Сезонная подборка']],
  targets:{pottery:[-2.14,10.28],textile:[3.32,15.80],rightWing:[19.96,12.12],checkout:[3.74,2.74],rear:[-1.3,26.65]}
 },
 pass:{
  name:'Кассы · сервис, очередь и ожидание',
  zones:[
   ['entry','Вестибюль',0,2.31,14.47,3.9,'threshold'],
   ['queue','Очередь в кассы',-7.20,7.02,13.15,6.42,'fit'],
   ['express','Терминалы',4.42,6.94,4.94,5.68,'threshold'],
   ['wait','Ожидание и помощь группам',11.9,7.70,9.30,8.84,'fit'],
   ['back','Сотрудники · служебная зона',0,17.49,33.70,8.65,'service'],
   ['access','Проход вдоль стоек',-1.20,11.64,17.85,1.80,'threshold']
  ],
  counters:[[-11.35,10.45,2.42,'Касса 01'],[-7.5,10.45,2.42,'Касса 02'],[-3.65,10.45,2.42,'Касса 03'],[11.96,10.62,3.3,'Группы и помощь']],
  kiosks:[[3.08,5.8],[5.25,5.8],[4.12,8.05]],
  queue:[[-13.4,-4.15,5.0],[-12.10,-2.79,7.16],[-13.4,-4.15,9.02]],
  furniture:[
   ...[-13.75,-11.12,-8.49,-5.86].map(x=>['WaitSeats',x,1.48,Math.PI]),
   ...[4.52,7.05,9.51,11.9].map(d=>['WaitSeats',15.46,d,Math.PI/2]),
   ['WaitSeats',9.90,4.78,0],['WaitSeats',12.45,4.78,0],['WaitSeats',9.53,7.65,0],
   ['PassDisplay',7.55,2.95,0,.82],['PassDisplay',-14.97,5.7,-Math.PI/2,.86],
   ...[-13.86,-10.95,-8.04,-5.13,-2.23,1.04,4.23,7.35,10.57,13.87].map(x=>['PassDisplay',x,17.28,0,.86]),
   ...[-11,-8.2,-5.5,-2.7,1,4,8,11,14].map(x=>['ParcelStack',x,20.55,0]),
   ...[-6.2,0,6.4].flatMap(x=>[['WaitSeats',x,15.27,0],['WaitSeats',x,18.92,Math.PI]])
  ],
  partitions:[[-10.62,13.20,12.48,.18,'service'],[1.19,13.20,7.92,.18,'service'],[12.54,13.20,9.05,.18,'service']],
  signs:[[-8.0,3.18,'01–03   КАССЫ','Очередь слева'],[4.10,4.15,'БЫСТРАЯ ВЫДАЧА','Терминалы 1–3'],[11.8,3.95,'ГРУППЫ И ПОМОЩЬ','Зал ожидания справа']],
  targets:{queue:[-8.3,4.20],ticket:[-3.68,9.64],express:[4.2,7.20],help:[10.95,8.70],staff:[6.66,16.2]}
 },
}
export function contains(p,x,d){
 let inside=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const a=p[i],b=p[j]
  if((a[1]>d)!==(b[1]>d)&&x<(b[0]-a[0])*(d-a[1])/(b[1]-a[1])+a[0])inside=!inside
 }
 return inside
}
export function clipZone(zone,polygon){
 const [id,title,x,d,w,h,finish]=zone
 let out=polygon.slice()
 const side=[
  [a=>a[0]>=x-w/2,(a,b)=>[x-w/2,a[1]+(b[1]-a[1])*(x-w/2-a[0])/(b[0]-a[0])]],
  [a=>a[0]<=x+w/2,(a,b)=>[x+w/2,a[1]+(b[1]-a[1])*(x+w/2-a[0])/(b[0]-a[0])]],
  [a=>a[1]>=d-h/2,(a,b)=>[a[0]+(b[0]-a[0])*(d-h/2-a[1])/(b[1]-a[1]),d-h/2]],
  [a=>a[1]<=d+h/2,(a,b)=>[a[0]+(b[0]-a[0])*(d+h/2-a[1])/(b[1]-a[1]),d+h/2]]
 ]
 for(const [test,intersection] of side){
  const old=out;out=[]
  for(let i=0;i<old.length;i++){
   const a=old[i],b=old[(i+1)%old.length],x=test(a),y=test(b)
   if(x)out.push(a)
   if(x!==y)out.push(intersection(a,b))
  }
 }
 return {id,title,finish,points:out.filter((p,i)=>!i||Math.hypot(p[0]-out[i-1][0],p[1]-out[i-1][1])>.0001),x,d,w,h}
}

