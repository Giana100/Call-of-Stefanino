import { Vector3 } from 'three';
import { CharacterVariantSystem } from '../infettiRig.js';
import { INFECTED } from '../sistemi/ZombieAIController.js';
import { LimbDamageSystem } from '../sistemi/LimbDamageSystem.js';
import { BOSSES } from '../incubo.js';
import { inizio } from './RegoleOrda.js';
import { Branco } from './Branco.js';
import { mimica } from './Volto.js';

export class PalcoOrda {
  constructor(scene, profile) {
    const rig = (this.rig = new CharacterVariantSystem({ scene }, 6));
    rig.profile(profile);
    this.limbs = new LimbDamageSystem(null);
    this.actor = { motion: new Branco() };
    this.list = [this.actor];
    this.eye = new Vector3();
  }
  set(spec) {
    const a = this.actor;
    const kind = INFECTED.find((h) => h.id === spec.id) ?? INFECTED[0],
      boss = BOSSES.find((h) => h.id === spec.id);
    Object.assign(a, {
      type: kind.index,
      kind: spec.id,
      id: spec.id,
      style: kind.style,
      skin: 1,
      age: 0,
      boss: !!boss,
      color: boss?.color || kind.color,
      stage: boss ? 2 : 0,
      scale: 1,
      size: boss?.id === 'merenda' ? 1.31 : kind.width,
      walk: 0,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vz: 0,
      yaw: 0,
      birth: 1,
      cast: 0,
      flinch: 0,
      pulse: 0,
      ghost: 0,
      decoy: 0,
      dead: false,
      death: 0,
      seed: 1.07,
      volition: 0.43,
      walkPhase: 0.29,
      above: 0,
      detail: true,
      playerDistance: 3,
      serialNo: 0,
      index: 0,
      howl: 3.5,
      hp: 100,
      maxHp: 100,
      ink: 0,
      swing: 0,
      attackStyle: 0,
      sleep: false,
    });
    this.limbs.init(a);
    inizio(a);
  }
  sample(p, g, t) {
    const a = this.actor;
    a.age = t * g.seconds;
    a.cast = g.mode === 'cast' ? t : 0;
    a.flinch = g.mode === 'hit' ? Math.sin(Math.PI * t) : 0;
    a.film.stage = g.n % 2 ? 3 : 0;
    p.copia(a.motion.sample(a, a.age, 0, null, g, t));
    if (g.mode === 'vault') p.root.y += 0.47 * Math.sin(t * Math.PI);
  }
  show(p, g, t, opt) {
    const a = this.actor;
    if (g.classe !== 'Boss' && g.classe !== 'Orda') {
      a.cast = a.flinch = 0;
      a.motion.lid = 1;
      a.motion.jaw = 0.23;
      a.motion.curl = 0.4;
    }
    const override = mimica[opt.expression] || (g.classe === 'Espressioni' ? mimica[g.mode] : null);
    if (override) {
      a.motion.jaw = override[4];
      a.motion.lid = Math.max(0.082, 1 - override[0]);
      a.motion.eye = override[5];
      a.motion.tilt = 0.114 * override[1];
    }
    a.studioPose = p;
    this.rig.draw(this.list, null, t * g.seconds);
    this.eye.setFromMatrixPosition(a.body.bones[0].matrix);
  }
}
