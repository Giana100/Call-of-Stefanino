import assert from 'node:assert/strict';

export const android = {
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0 Mobile Safari/537.36',
  platform: 'Linux armv8l',
};
export const iphone = {
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.4 Mobile/15E148 Safari/604.1',
  platform: 'iPhone',
};

export function schermo(p) {
  const { send, sleep, ev } = p;
  const tocca = async (type, ...touchPoints) =>
    send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints });
  const area = async (sel) =>
    ev(`(()=>{
 const q=document.querySelector(${JSON.stringify(sel)}); if(!q)return;
 const r=q.getBoundingClientRect(),x=r.x+.5*r.width,y=r.y+.5*r.height;
 return {x,y,w:r.width,h:r.height,ok:q.contains(document.elementFromPoint(x,y)),colpito:document.elementFromPoint(x,y)?.outerHTML.slice(0,74)}
 })()`);
  const centro = async (sel, verifica = true) => {
    const a = await area(sel);
    assert(a?.w > 0 && a?.h > 0 && (!verifica || a.ok), sel + ' ' + JSON.stringify(a));
    return { x: a.x, y: a.y };
  };
  const tap = async (sel, delay = 218) => {
    const o = typeof sel === 'string' ? await centro(sel) : sel;
    await tocca('Start', o);
    await sleep(46);
    await tocca('End');
    await sleep(delay);
  };
  const dimensione = async (width, height, dpr = 1) => {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: dpr,
      mobile: true,
      screenWidth: width,
      screenHeight: height,
    });
    await sleep(360);
  };
  const comando = (k) => '#bordoTouch [data-comando=' + k + ']';
  const tasto = (k, tempo) => tap(comando(k), tempo);
  const dito = async (k, id) => ({ ...(await centro(comando(k))), id });
  return { tocca, area, centro, tap, dimensione, tasto, dito, comando };
}
