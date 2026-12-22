import {approach} from '/plateau-drive/rosa-data.js?v=5.1'
import {busRoad} from '/plateau-drive/valley-transit.js?v=5.1'
import {auditedRoadOffset} from '/plateau-drive/valley-streets.js?v=5.1'

// Follow the station loop clockwise, then return via the service crossover.
// The scheduled bus starts facing the other way (doors towards the tracks).
const loop=approach.service[2], hub=approach.service[1]
const path=[...loop.slice(3,12),[-907.9,-1013.52],loop[1],...busRoad.slice(4),...hub.slice(3,6)]
const stop=path.length-4
const anchors=path.map(([x,z],i)=>{
  const a=path[Math.max(i-1,0)],b=path[Math.min(i+1,path.length-1)]
  const h=Math.atan2(b[1]-a[1],b[0]-a[0])
  const offset=i===stop?.69:i>=14&&i<path.length-24?1.24:0
  const p=auditedRoadOffset(x,z)
  return [p.x-Math.sin(h)*offset,p.z+Math.cos(h)*offset]
})
// Trim the polyline corners and blend the tangents through each junction.
const points=[]
let berth
anchors.forEach(([x,z],i)=>{
  if(i===stop)berth=points.length
  if(!i||i===stop||i===anchors.length-1){points.push([x,z]);return}
  const trim=([a,b])=>{
    const q=Math.min(.46,(i===11||i===13?9:5)/Math.hypot(a-x,b-z))
    return [(a-x)*q,(b-z)*q]
  }
  const a=trim(anchors[i-1]),b=trim(anchors[i+1])
  for(let k=0;k<=12;k++){
    const u=k/12,v=1-u
    points.push([x+a[0]*v*v+b[0]*u*u,z+a[1]*v*v+b[1]*u*u])
  }
})
const distance=[0]
for(let i=1;i<points.length;i++){
  const [x,z]=points[i],a=points[i-1]
  distance.push(distance[i-1]+Math.hypot(x-a[0],z-a[1]))
}
export const arrivalDistance=distance[berth]
function sample(d){
  d=Math.min(distance.at(-1),Math.max(0,d))
  let i=1
  while(distance[i]<d)i++
  const a=points[i-1],b=points[i],u=(d-distance[i-1])/(distance[i]-distance[i-1])
  return a.map((x,k)=>x+(b[k]-x)*u)
}
export function coachPose(d){
  const a=sample(d-3.6),b=sample(d+3.6),[x,z]=sample(d)
  const angle=-Math.atan2(b[1]-a[1],b[0]-a[0])
  return {x,z,angle,local:(u,v)=>[x+Math.cos(angle)*u+Math.sin(angle)*v,z-Math.sin(angle)*u+Math.cos(angle)*v]}
}
export const landings=[[320.2,34.5],[319.2,34.58]]

const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const xyz=([x,z],y)=>[x,y,z]
const coach=(d,door,open)=>({...coachPose(d),door,open})
export const departure=t=>coach(arrivalDistance+1.1*Math.max(0,t-.7)**2,5.057,1-smooth(t/.65))
export function direct(t,map,still){
  const train={u:79-10*(1-clamp(t/4))**2,open:smooth((t-4)/.85)}
  let eye,focus,actor,heading=0,floor=.04,speed=0,visible=false
  const station=coachPose(0),end=coachPose(arrivalDistance)
  let bus=coach(0,-1.49,1-smooth((t-10)/.7))
  const step=(a,b,u,seconds)=>{
    visible=true
    actor=a.map((v,i)=>v+(b[i]-v)*clamp(u))
    heading=Math.atan2(b[0]-a[0],b[1]-a[1])
    speed=u<1?Math.hypot(b[0]-a[0],b[1]-a[1])/seconds:0
  }
  if(t<7.5){
    const door=79-46.86-5.16
    eye=xyz(map.stationXY(door-6.7,7),2.62)
    focus=xyz(map.stationXY(door,2.75),2.19)
    floor=1.055
    if(t>=5)step(map.stationXY(door,2.13),map.stationXY(door-2.3,5.25),(t-5)/2.5,2.5)
  }else if(t<14.3){
    const d=1.07*Math.max(0,t-10.8)**2
    bus=coach(d,-1.49,bus.open)
    if(t<8.2)floor=.18-.14*clamp((t-7.5)/.7)
    if(t<10)step(station.local(-1.49,5.06),station.local(-1.49,1.82),(t-7.5)/2.5,2.5)
    eye=xyz(station.local(6.9,8.8),2.08)
    focus=xyz(station.local(still?1:Math.min(5,d)-.75,1.1),1.52)
  }else if(t<16.65){
    const d=511+(t-14.3)*9.7
    bus=coach(d,0,0)
    const ref=coachPose(still?522:d)
    eye=xyz(ref.local(-13,-4.8),3.03)
    focus=xyz(ref.local(26,-7.1),2.1)
  }else if(t<19){
    const d=arrivalDistance-410+(t-14.3)*10
    bus=coach(d,0,0)
    const ref=coachPose(still?arrivalDistance-387:d)
    eye=xyz(ref.local(8,still?26:6.9),still?16:4.4)
    focus=xyz(ref.local(0,0),1.55)
  }else{
    bus=coach(arrivalDistance-10*(1-clamp((t-19)/2.4))**2,5.057,smooth((t-21.4)/.7))
    eye=xyz(end.local(5.75,10.7),2.45)
    focus=xyz(end.local(6.1,4.4),1.18)
    if(t>=22.15)step(end.local(5.057,1.8),landings[0],(t-22.15)/2.55,2.55)
  }
  return {train:t<7.5?train:null,bus,actor:actor??[bus.x,bus.z],eye,focus,heading,visible,speed,floor}
}

export async function connect(game,api,notice){
  const button=document.createElement('button')
  document.getElementById('walkPlayer').before(button)
  button.id='arrivalPlayer'
  button.textContent='Мой персонаж'
  button.hidden=true
  const request=async data=>api('player',data,AbortSignal.timeout(8000))
  const script={direct,departure,landings}
  let current=null,wardrobeVersion=1;
  const wear=document.createElement('button');
  wear.id='playerWardrobe';wear.hidden=true;wear.textContent='Внешность';
  button.after(wear);
  wear.onclick=()=>{
    if(!current)return;
    const dialog=document.createElement('dialog');
    dialog.id='avatarEdit';
    const form=document.createElement('form');form.method='dialog';
    const title=document.createElement('strong');title.textContent='Внешность персонажа';form.append(title);
    const fields={
      top:['Верх / цельный комплект',['Первый','Второй']],
      bottom:['Низ (для раздельных комплектов)',['Первый','Второй']],
      foot:['Обувь',['Первая','Вторая']],
      height:['Рост',['Ниже','Средний','Выше'],-1],
      build:['Телосложение',['Узкое','Среднее','Широкое'],-1],
      face:['Ширина лица',['Узкое','Среднее','Широкое'],-1],
      jaw:['Линия челюсти',['Мягкая','Средняя','Выраженная'],-1],
      nose:['Форма носа',['Меньше','Исходная','Выразительнее'],-1],
      lips:['Форма губ',['Тоньше','Исходная','Объёмнее'],-1],
      eyes:['Глаза',['Исходные','Зелёные','Синие','Карие'],-1],
      skin:['Оттенок кожи',['Темнее','Исходный','Светлее'],-1],
      cut:['Укладка',['Исходная','Короче','Волнистая']],
      ...(wardrobeVersion>=2?{eyeShape:['Разрез глаз',['Уже','Исходный','Шире'],-1],cheek:['Скулы',['Мягкие','Средние','Выраженные'],-1],shoulder:['Ширина плеч',['Уже','Исходная','Шире'],-1],outer:['Верхний слой',['Без жилета','Стёганый жилет','Форменный жилет']],accessory:['Аксессуар',['Без аксессуара','Кулон','Очки']]}:{}),
      hair:['Цвет волос',['Тёмный','Каштан','Светлый','Пепельный']],
    };
    const extras=wardrobeVersion>=2?game.playerOptions(current.appearance):{};
    for(const [id,[name,options,base=0]] of Object.entries(fields)){
      const label=document.createElement('label'), select=document.createElement('select');
      label.textContent=name;select.name=id;select.setAttribute('aria-label',name);
      if(id==='hair')select.add(new Option('Исходный',''));
      options.forEach((v,i)=>select.add(new Option(v,String(i+base))));
      for(const row of extras[id]??[])select.add(new Option(row.label,String(row.value)));
      select.value=String(current.fit?.[id]??(id==='hair'?'':0));
      label.append(select);form.append(label);
    }
    const flags={watch:'Золотые часы',makeup:'Макияж',beard:'Щетина',marks:'Веснушки и родинка',...(wardrobeVersion>=2?{lines:'Мимические морщины'}:{})};
    for(const [id,name] of Object.entries(flags)){
      const label=document.createElement('label');label.textContent=name;
      const flag=document.createElement('input');flag.name=id;flag.type='checkbox';flag.checked=!!current.fit?.[id];
      label.append(flag);form.append(label);
    }
    for(const [v,label] of [['save','Сохранить'],['cancel','Отмена']]){
      const submit=document.createElement('button');submit.value=v;submit.textContent=label;form.append(submit);
    }
    dialog.append(form);document.body.append(dialog);
    dialog.onclose=async()=>{
      const data=new FormData(form);dialog.remove();
      if(dialog.returnValue!=='save')return;
      const fit=Object.fromEntries(Object.keys(flags).map(id=>[id,data.has(id)]));
      for(const id of Object.keys(fields)){const value=data.get(id);if(value!=='')fit[id]=Number(value)}
      try{
        const result=await request({action:'fit',fit});
        if(!result.player)throw Error('Персонаж не найден');
        current=result.player;await game.setPlayerFit(current);
      }catch(e){notice(e.message)}
    };
    dialog.showModal();
  };
  async function resume(player){
    if(!player){button.hidden=false;return}
    button.hidden=true
    current=player;wear.hidden=!('fit' in player);
    if(player.phase==='done'){game.usePlayer(player);return}
    let play=false
    if(player.phase==='pending'){
      const state=await request({action:'start',id:player.id})
      player=state.player
      play=state.claimed
    }
    game.arrive(player,script,play,index=>{
      request({action:'finish',id:player.id,landing:index}).catch(()=>notice('Связь прервана. При следующем входе вы окажетесь у остановки.'))
    })
  }
  button.onclick=()=>{
    const dialog=document.createElement('dialog')
    dialog.id='arrivalChoice'
    dialog.innerHTML='<form method="dialog"><strong>Новый персонаж</strong><label><select aria-label="Внешность"><option value="npc-2">Шарлотта Спенсер</option><option value="npc-1">Иван Павоне</option><option value="npc-3">Кэсси Логан</option><option value="npc-6">Алексей Никсон</option><option value="npc-4">Закари Фентон</option></select></label><button value="yes">Подтвердить и приехать</button><button value="cancel">Отмена</button></form>'
    document.body.append(dialog)
    dialog.onclose=async()=>{
      const appearance=dialog.querySelector('select').value
      dialog.remove()
      if(dialog.returnValue!=='yes')return
      button.hidden=true
      try{await resume((await request({action:'create',appearance})).player)}
      catch(e){button.hidden=false;notice(e.message)}
    }
    dialog.showModal()
  }
  if(location.hash==='#arrival-test'){
    game.arrive({id:'arrival-test',appearance:'npc-2'},script,true,()=>{})
    return
  }
  const saved=await request({action:'read'});wardrobeVersion=saved.wardrobeVersion??1;
  await resume(saved.player)
}
