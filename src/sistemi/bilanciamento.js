// Campagna di Luco. Tempi in secondi di simulazione, distanze in metri.
export const WAVE_CONFIG = {
  population: [[1,8],[2,12],[3,18],[5,30],[10,55],[15,85],[20,120],[30,180]],
  restSeconds:24, bossRestSeconds:45, bossEvery:5, warningSeconds:4.2,
  maxActive:108, spawnSeconds:1.03, fastSpawnSeconds:.116,
  maxDetail:11, maxCadavers:16, maxDebris:72,
};
export const REWARDS = {
  // Stefanini ed esperienza base. L'esperienza delle uccisioni cade nel mondo.
  common:[10,8], special:[30,13], elite:[75,23], wave:[150,26], boss:[750,108],
  event:[250,45], secret:[100,35], explore:[0,12], challenge:[0,58],
};
export const RUN = {
  firstThreshold:30, growth:12, rerollCost:50, rerollStep:25, maxChoices:5, baseMagnet:2.9,
  comboWindow:3.2, dashDuration:.18, dashSpeed:17, reviveTime:2.8,
  xpLife:160, xpLimit:420, damageCooldown:.54, hardLanding:10.2,
};
export const RARITIES = [
 ['Comune',50,'#f7f5e8'],['Non comune',25,'#89de8d'],['Rara',15,'#6dbaff'],
 ['Epica',7,'#ce91ff'],['Leggendaria',2.5,'#ffc455'],['Mitologica',.5,'#ff605f']
].map(([name,weight,color],id)=>({id,name,weight,color}));
export const LOOT = {
  cell:100, candidates:12, perCell:3, renderDistance:66, reach:2.25,
  mythicMortadellaChance:.16, rareZoneBoost:1.28, rollingLimit:60
};
export const RANDOM = {
 worldMin:18,worldMax:43, waveChance:.38, lateWaveChance:.72, doubleWaveChance:.19, specialAt:3,
};
export const UAV = [
 ['Ape di serie',30,350],['Ape avanzata',60,750],['Ape potenziata',90,1200],['Ape di turno',Infinity,2000]
].map(([name,duration,price],i)=>({id:'uav'+i,name,price,duration}));
export function randomSeed() {
 const values=new Uint32Array(1);
 if (globalThis.crypto?.getRandomValues) return crypto.getRandomValues(values)[0];
 return (Math.random()*4294967296)>>>0;
}
// Flussi indipendenti. La frequenza di rendering non decide il contenuto dei depositi.
export function stream(seed) {
 let n=seed>>>0;
 return ()=>{
  n=(n+0x6d2b79f5)>>>0;
  let t=Math.imul(n^(n>>>15),1|n);
  t^=t+Math.imul(t^(t>>>7),61|t);
  return ((t^(t>>>14))>>>0)/4294967296;
 };
}
export function weighted(items,weight,rng) {
 let n=0;
 for(const item of items)n+=weight(item);
 if(!(n>0))return null;
 let r= Math.min(.999999999,rng())*n;
 for(const item of items) if((r-=weight(item))<0)return item;
 return items.at(-1);
}


// Lunghezza, larghezza, velocità in m/s, corsie consentite e timbro.
export const VEHICLES={
 panda:[3.46,1.48,8.6,[0,1,6],'motor'],
 panda2:[3.69,1.62,9.6,[0,1,3,6],'motor'],
 berlina:[3.86,1.64,10.6,[0,1,6],'motor'],
 ape:[2.69,1.27,6.76,[0,3,10,11],'motorino'],
 motorino:[1.84,.602,9.13,[2,4,5,7,8,9],'motorino'],
 bici:[1.796,.58,4.76,[2,4,5,7,8,9],''],
 trattore:[3.51,1.91,4.21,[1,3,11],'tractor'],
 furgone:[4.78,1.928,9.4,[1,3,11],'motor'],
 bus:[6.858,2.1,8.6,[1],'tractor'],
 camion:[6.36,2.081,8.24,[1],'tractor']
};
export const TRAFFIC={
 day:22,earlyNight:14,limit:30,reaction:17.2,stopTime:1.14,parkDelay:[9,26],parkShift:2.7,
 parkingChance:.54,near:124,far:182,distantTick:.126,nightStop:8,parkingLoot:.57,
};
