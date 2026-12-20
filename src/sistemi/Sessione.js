import { Fiera } from '../alba/Fiera.js';
import { Tesori } from '../alba/Tesori.js';
import { Comparsa } from '../boscaioli/Comparsa.js';
import { Registro } from '../boscaioli/Registro.js';
import { Album } from '../boscaioli/Album.js';
import { Compagnia } from '../boscaioli/Compagnia.js';
import { ProdigiFX } from '../alba/ProdigiFX.js';
import { Risposta } from './Risposta.js';
import { Incontri } from '../paese/Incontri.js';
import { Paese } from '../paese/Paese.js';
import { LucoNotte } from '../notte/LucoNotte.js';
import { Incontro } from '../notte/Incontro.js';
import { HorrorDirector } from '../notte/Presagi.js';
import { Torce } from '../notte/Torce.js';
import { Provviste } from './Provviste.js';
import { EnvironmentalEventManager } from './EnvironmentalEventManager.js';
import { TrafficManager } from './TrafficManager.js';
import { Parcheggio } from './Parcheggio.js';
import { Condotte } from './Condotte.js';
import { Luoghi } from './Luoghi.js';
import { gesto } from '../moto/Repertorio.js';
import { Operatore } from '../moto/Operatore.js';
import { Botteghe } from './Botteghe.js';
import { RadarSystem } from './RadarSystem.js';
import { Passaggi } from './Passaggi.js';
import { PercorsiOrda } from './PercorsiOrda.js';
import { LootDistributionManager } from './LootDistributionManager.js';
import { UndergroundSystem } from './UndergroundSystem.js';
import { LadderSystem } from './LadderSystem.js';
import { PlayerTraversalSystem } from './PlayerTraversalSystem.js';
import { InteractionManager } from './InteractionManager.js';
import { Diario } from './Diario.js';
import { Loadout, EQUIPMENT, STARTERS, PRODUCTS_BY_ID } from './Dispensa.js';
import { randomSeed, stream } from './bilanciamento.js';
import { RoguelikeProgression } from './RoguelikeProgression.js';
import { ShopManager } from './ShopManager.js';
import { CombatSystem } from './CombatSystem.js';
import { Esperienza } from './Esperienza.js';
import { group, V } from './Scena.js';
import { EffettiDispensa } from './EffettiDispensa.js';
import { filtraVarchi, apriVarchi } from '../brigata/Varchi.js';
import { Presenze } from '../suono/Presenze.js';
import { Foley } from './Foley.js';

export class Sessione {
  constructor(manager, audio) {
    const { game, sound, engine, level, display, opt } = manager;
    Object.assign(this, { manager, game, sound, engine, level, display, opt, audio });
    this.root = group(engine.scene, 'Luco · vita del paese');
    this.root.visible = false;
    this.emit = this.emit.bind(this);
    this.diary = new Diario(undefined, this.emit);
    this.diary.importa(manager.progress?.data);
    this.combat = new CombatSystem(this);
    this.engine.scene.userData.buio = game.piazza.buio;
    this.fx = new EffettiDispensa(this);
    this.prodigiFx = new ProdigiFX(this);
    this.xp = new Esperienza(this);
    this.foley = new Foley(this);
    this.presenze = new Presenze();
    this.under = new UndergroundSystem(this);
    this.ladders = new LadderSystem(this, this.under);
    this.traversal = new PlayerTraversalSystem(this);
    this.operatore = new Operatore(this);
    this.interactions = new InteractionManager(this);
    this.loot = new LootDistributionManager(this);
    engine.street ??= engine.strade?.(level);
    this.passaggi = engine.street ? new Passaggi(this) : null;
    this.paths = new PercorsiOrda(this, this.passaggi);
    this.props = new Luoghi(this);
    this.parking = new Parcheggio(this);
    this.pumps = new Condotte(this);
    this.traffic = new TrafficManager(this);
    this.events = new EnvironmentalEventManager(this);
    this.stores = new Botteghe(this);
    this.provviste = new Provviste(this);
    this.notte = new LucoNotte(this);
    this.incontri = new Incontri(this);
    this.bosco = new Compagnia(this);
    this.tesori = new Tesori(this);
    this.fiera = new Fiera(this);
    this.registro = new Registro();
    this.album = new Album(this, this.registro);
    this.comparsa = new Comparsa(this);
    this.paese = new Paese(this);
    this.torce = new Torce(this);
    this.terrore = new HorrorDirector(this);
    this.incontro = new Incontro(this);
    this.risposta = new Risposta(this);
    engine.portali?.registra(
      this.props.root,
      this.parking.root,
      this.traffic.root,
      this.stores.root,
      level.range,
    );
    this.radar = new RadarSystem(this);
    this.tip = V();
    this.origin = V();
    this.stop = 0;
  }
  start(night, test) {
    this.stop = 0;
    this.low = this.opt.quality === 0;
    this.root.visible = true;
    this.presenze.reset();
    this.torce.reset();
    this.terrore.reset();
    this.incontro.reset();
    this.player.s.torcia = false;
    this.seed = test?.seed ?? randomSeed();
    this.rng = stream(this.seed ^ 417);
    const diary = test ? null : this.diary;
    const run = (this.run = new RoguelikeProgression({
      random: stream(this.seed ^ 537),
      emit: this.emit,
      night,
      diary,
    }));
    this.game.zombies.effects = run;
    this.game.regia.solo = this;
    this.game.zombies.paths = this.paths;
    this.loadout = new Loadout(diary, night, !!this.manager.orePiccole && !test);
    this.notte.avvia(night);
    this.incontri.avvia(this.seed);
    this.paese.avvia();
    this.loot.start();
    this.provviste.start();
    this.parking.start();
    this.traffic.start();
    this.events.start(test);
    this.shops = new ShopManager(run, this.radar, this.game, this.events, this.loadout);
    for (const i of STARTERS) diary?.add('equipment', EQUIPMENT[i].key);
    this.loadout.inizia(this);
    this.passaggi?.refresh();
    this.bosco.avvia(this.seed, night);
    this.tesori.avvia(this.seed, night, test?.online);
    this.risposta.avvia();
    this.gui?.reset();
  }
  clear() {
    this.audio.parlato?.(false);
    this.torce.reset();
    this.terrore.reset();
    this.incontro.reset();
    this.risposta.reset();
    this.run?.end();
    this.stop = 0;
    this.run = null;
    this.game.zombies.effects = null;
    this.game.zombies.paths = null;
    this.paths.reset();
    this.radar.reset();
    this.under.reset();
    this.events.reset();
    this.pumps.reset();
    this.traffic.reset();
    this.ladders.reset();
    this.incontri.reset();
    this.paese.reset();
    this.comparsa.reset();
    this.bosco.reset();
    this.tesori.reset();
    this.fiera.reset();
    this.interactions.reset();
    this.notte.avvia(false);
    this.passaggi?.refresh(this.interactions.local);
    this.loot.reset();
    this.root.visible = false;
    this.combat.reset();
    this.game.piazza.pulisci();
    apriVarchi(this.engine.bins, this.game.piazza);
    this.fx.reset();
    this.prodigiFx.reset();
    this.xp.reset();
    this.gui?.reset();
  }
  raycast(ray, reach) {
    let hit = this.traversal.raycast(ray, reach);
    if (this.game.piazza.sfondati.size)
      hit = filtraVarchi(this.game.piazza, ray, reach, hit, (r, d) => this.traversal.raycast(r, d));
    const moving = this.interactions?.raycast(ray, hit?.distance ?? reach);
    if (moving) hit = moving;
    return hit;
  }
  floor(p) {
    return this.traversal?.surface(p) ?? this.level.alt(p.x, p.z);
  }
  fire(ray, vm) {
    const cam = this.engine.cam;
    this.tip.copy(vm.muzzle).applyQuaternion(cam.quaternion).add(cam.position);
    return this.combat.fire(ray, this.player.s, this.tip);
  }
  inventory() {
    return this.loadout.items;
  }
  emit(k, d = {}) {
    const r = this.run;
    if (!r || r.ended) return;
    const s = this.player.s;
    switch (k) {
      case 'chapter':
        r.flush();
        break;
      case 'prodigio':
        this.prodigiFx.mostra(d);
        return;
      case 'kill':
        this.bosco.missioni(d);
        this.combat.prodigi.ucciso(d);
        d.money = r.killed(d);
        this.provviste.premio(d);
        if (d.boss) {
          this.loot?.prize(d, 3);
          // La scelta della carta in solitaria aspetta il congedo.
          if (!this.coop) r.timer('grace', 2.18);
        }
        if ([4, 8, 15, 25, 50].includes(r.combo))
          this.emit('announce', {
            line: {
              4: 'Quattro in fila. Il forno è caldo.',
              8: 'Otto. Chi ha preso il numerino?',
              15: 'Quindici. Pare il mercato.',
              25: 'Venticinque. È finita la farina.',
              50: 'Cinquanta. Oggi offro io.',
            }[r.combo],
          });
        break;
      case 'damage': {
        const taken = r.hurt(d.amount, d.name, false, d);
        if (!taken) return;
        d.taken = taken;
        this.operatore.impulse(taken);
        gesto(s, 'urto', 0.41);
        this.risposta.subisci(d, k);
        break;
      }
      case 'fall':
        this.operatore.impulse(d.amount || 13);
        this.risposta.subisci(d, k);
        break;
      case 'shield':
        this.risposta.subisci(d, k);
        break;
      case 'orb':
        this.xp.drop(d);
        return;
      case 'fireFood':
        r.diary?.conta(d.tool.id, 'usi');
        break;
      case 'impact':
        if (d.killed && d.weapon) r.diary?.conta(PRODUCTS_BY_ID[d.weapon]?.id, 'eliminati');
        r.leech(d.amount);
        this.combat.prodigi.colpito(d);
        this.risposta.confermaColpo(d);
        this.gui?.event(k, d);
        return;
      case 'impulse':
        this.combat.blast(this.origin.set(s.x, s.feet + 0.47, s.z), d.radius, d.amount, null, {
          push: 8,
          stun: 0.72,
        });
        break;
      case 'mortadella':
        this.stop = 0;
        break;
      case 'pickup': {
        r.stat.oggetti++;
        r.armi.add(d.id);
        const tool = EQUIPMENT[d.id];
        gesto(s, 'raccogli', 0.63, d.id);
        this.manager.items.push(tool.name);
        break;
      }
    }
    this.fx.shock(k, d);
    this.foley.emit(k, d);
    this.gui?.event(k, d);
  }
  before(dt, s) {
    this.run.tick(dt);
    this.run.esplora(dt, s);
    this.run.registra(s, dt, this.level.alt(s.x, s.z));
    this.incontri.ora = this.run.time;
    if (this.run.hp > 0) this.incontri.osserva(s);
    this.notte.avanza(this.game.state?.seconds || 0);
    const clock = dt * this.run.worldScale;
    this.under.tick(dt, s);
    this.pumps.tick(dt, s);
    this.events.tick(dt, s);
    this.traffic.tick(clock, s);
    this.props.tick(dt, s);
    this.loot.tick(dt, s);
    this.provviste.tick(dt, s);
    this.interactions.tick(dt, s);
    // Dopo l'aggiornamento di ante, mobili e traffico, prima dei percorsi.
    this.passaggi?.refresh(this.interactions.local);
    this.bosco.tick(dt);
    this.tesori.tick(dt);
    this.combat.prodigi.tick(dt, s);
    this.combat.tick(clock, s);
    this.xp.tick(dt, s);
    return clock;
  }
  after(dt, s) {
    this.risposta.tick(dt, s);
    this.paese.tick(dt, s);
    this.notte.mostra(s, this.run.time);
    this.torce.tick(dt, s);
    this.mixTeam = this.presenze.tick(this, s, dt);
    this.under.render(dt, s);
    this.ladders.draw(s);
    apriVarchi(this.engine.bins, this.game.piazza);
    this.prodigiFx.tick(dt, s);
    this.comparsa.tick(dt, s);
    this.fiera.tick(dt, s);
    this.fx.tick(dt, s);
    this.stores.tick(dt, s);
    this.radar.tick(dt, s);
    this.gui?.frame(dt, s);
  }
}
