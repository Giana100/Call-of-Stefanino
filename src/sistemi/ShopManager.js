import { UAV } from './bilanciamento.js';
// Il banco di ciascuna bottega appartiene al mondo di gioco.
export const SHOPS = [
  {
    id: 'valeri',
    name: 'Il Valeri',
    clerk: 'Ada',
    title: 'Dispensa e pronto soccorso',
    icon: 'heart',
    quote: 'Il brodo lo tengo in caldo. Il resto dipende da te.',
    color: '#96d2a4',
    tone: 432,
    list: [
      [
        'spesa',
        'Spesa della settimana',
        120,
        'Riempi le riserve delle due armi senza consumare i prodotti monouso.',
      ],
      ['heal', 'Un bel brodo', 90, 'Ripristina tutta la salute.'],
      ['armor', 'Grembiule di ghisa', 220, 'Danni subiti −45% per 60 s.', 60],
      ['regen', 'La cura della nonna', 250, 'Rigeneri 5 PV al secondo per 60 s.', 60],
      ['marathon', 'Doppio ristretto', 180, 'Stamina illimitata per 90 s.', 90],
      ['life', 'Un altro giro', 950, 'Una resurrezione per questa partita.'],
      [
        'blessing',
        'Benedizione del Valeri',
        450,
        'Sconto del 28% sui danni, cura e dieci secondi di grazia.',
        90,
      ],
    ],
  },
  {
    id: 'jimmy',
    name: 'Jimmy',
    clerk: 'Lapo',
    title: 'Bar e gastronomia di precisione',
    icon: 'flame',
    quote: 'Il conto lo apri qui. La confusione la fai fuori.',
    color: '#ff9765',
    tone: 585,
    list: [
      ['power', 'Bomba di crema', 450, 'Danni raddoppiati per 45 s.', 45],
      ['energy', 'Rifornimento continuo', 340, 'Munizioni e cariche ordinarie infinite per 45 s.', 45],
      ['frenzy', 'Frenesia da banco', 250, 'Cadenza aumentata del 55% per 40 s.', 40],
      ['pop', 'Crosta esplosiva', 480, 'Ogni impatto diretto scatena uno scoppio per 45 s.', 45],
      ['slow', 'Digestione lenta', 300, 'I nemici si muovono a metà velocità per 40 s.', 40],
      ['kit', 'Piatto del giorno', 350, 'Danni +35% e ricarica più rapida per 75 s.', 75],
    ],
  },
  {
    id: 'edicola',
    name: 'L’Edicola',
    clerk: 'Nello',
    title: 'Informazioni e voli locali',
    icon: 'radar',
    quote: 'Lo sai prima di tutti. Specialmente dell’Ape.',
    color: '#82cced',
    tone: 719,
    list: [
      ...UAV.map((a) => [
        a.id,
        a.name,
        a.price,
        Number.isFinite(a.duration)
          ? 'Radar aereo per ' + a.duration + ' s.'
          : 'Radar attivo fino alla fine dell’ondata.',
      ]),
      [
        'wide',
        'Triangolazione',
        230,
        'Radar avanzato, portata di 100 m e tracciamento continuo per 60 s.',
        60,
      ],
      ['reveal', 'Supplemento domenicale', 175, 'Localizza le provviste sul radar per 90 s.', 90],
      ['priority', 'Cronaca locale', 200, 'Evidenzia le mutazioni più pericolose per 75 s.', 75],
      ['reroll', 'Seconda edizione', 35, 'Un cambio gratuito alla prossima scelta delle carte.'],
      ['learning', 'Ripetizioni serali', 325, 'Esperienza doppia per 60 s.', 60],
      ['forecast', 'Soffiata', 130, 'Rivela il prossimo boss e la sua mutazione.'],
    ],
  },
];
export const PRODUCTS = SHOPS.flatMap((s) =>
  s.list.map(([id, name, price, description, duration]) => ({
    id,
    name,
    price,
    description,
    duration,
    shop: s.id,
  })),
);
export const cooperativi = [
  {
    shop: 'edicola',
    id: 'credits',
    name: 'Cassa del paese',
    price: 420,
    description: 'Stefanini raddoppiati per la squadra per 60 s.',
    duration: 60,
  },
  {
    shop: 'valeri',
    id: 'rescue',
    name: 'Tutti a tavola',
    price: 880,
    description: 'Rialza tutti i compagni a terra.',
  },
  {
    shop: 'jimmy',
    id: 'festival',
    name: 'Sagra improvvisata',
    price: 460,
    description: 'Un rifornimento per la squadra e una sfida a tempo.',
  },
];
export const comuni = new Set([
  'slow',
  'priority',
  'learning',
  'wide',
  'reveal',
  'credits',
  'rescue',
  'festival',
  ...UAV.map((a) => a.id),
]);
export class ShopManager {
  constructor(run, radar, game, events, loadout) {
    this.loadout = loadout;
    Object.assign(this, { run, radar, game, events });
    this.forecast = null;
  }
  price(product) {
    return Math.ceil(
      product.price * (this.events?.has?.('sale') ? 0.5 : 1) * (1 - (this.online?.discount || 0)),
    );
  }
  list(id) {
    return (this.online ? [...PRODUCTS, ...cooperativi] : PRODUCTS)
      .filter((t) => t.shop === id)
      .map((t) => ({
        ...t,
        shared: !!this.online && comuni.has(t.id),
        cost: this.price(t),
        unavailable: this.reason(t),
      }));
  }
  reason(item) {
    const r = this.run;
    if (r.ended) return 'Turno finito';
    if (this.online) {
      if (item.id === 'rescue' && !this.online.rescue) return 'Squadra in piedi';
      if (item.id === 'festival' && this.online.festival) return 'In corso';
      if (item.duration && r.timers[item.id] > 0) return 'Già attivo';
      if (item.id.startsWith('uav') && this.radar?.left > 0) return 'Ape in volo';
    }
    if (
      !r.night &&
      [
        'heal',
        'life',
        'blessing',
        'power',
        'armor',
        'regen',
        'slow',
        'learning',
        'priority',
        'forecast',
        'reroll',
        'uav3',
      ].includes(item.id)
    )
      return 'Solo dopo il tramonto';
    if (item.id === 'spesa' && !this.loadout?.manca()) return 'Scorte al completo';
    if (item.id === 'heal' && r.hp >= r.maxHp) return 'Salute piena';
    if (item.id === 'forecast') {
      if (!this.game?.nextBoss) return 'Nessuna previsione';
      if (this.forecast === this.game.nextBoss) return 'Già rivelato';
    }
    if (item.id.startsWith('uav') && this.radar?.covers(item.id)) return 'Servizio già attivo';
    return '';
  }
  buy(shop, id) {
    const i = (this.online ? [...PRODUCTS, ...cooperativi] : PRODUCTS).find(
      (p) => p.id === id && p.shop === shop,
    );
    const r = this.run;
    if (!i) return { ok: false, reason: 'Prodotto assente' };
    const reason = this.reason(i);
    if (reason) return { ok: false, reason };
    const cost = this.price(i);
    if (!r.economy.pay(cost)) return { ok: false, reason: 'Stefanini insufficienti' };
    const service = UAV.find((u) => u.id === id);
    let result = i.name;
    if (service) this.radar.start(service, this.game.state.wave);
    if (i.duration) r.timers[id] = (r.timers[id] || 0) + i.duration;
    if (id === 'spesa') this.loadout.pieno();
    if (id === 'life') r.lives++;
    if (id === 'heal' || id === 'blessing') r.heal(r.maxHp);
    if (id === 'blessing') r.timer('grace', 10);
    if (id === 'reroll') r.freeRolls++;
    if (id === 'forecast') {
      this.forecast = this.game.nextBoss;
      result = this.forecast.name + ' · ' + this.forecast.ability;
    }
    r.emit('purchase', { shop, id, result, cost });
    return { ok: true, cost, result };
  }
}
