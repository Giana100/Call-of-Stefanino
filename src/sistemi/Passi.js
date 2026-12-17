// Amplitude, cadence, vertical recoil, lateral lean, forward pitch, shoulder swing, unevenness.
const walk=[
 [.43,1,2.7,.04,.17,.38,0],[.25,1.17,1,.125,.22,.45,.2],
 [.51,.79,4.1,.018,.08,.26,.05],[.39,1.14,3.1,.09,.32,.6,0],
 [.35,.77,1.1,.11,.13,.19,.52],[.29,1.2,5,.026,.28,.32,.11],
 [.56,.97,2.2,.051,.11,.69,.23],[.36,.92,3.2,.13,.19,.52,.38]
];
const run=[
 [.67,1.05,5,.035,.29,.73,0],[.78,.97,6,.066,.46,.66,.07],
 [.53,1.12,4,.12,.31,.59,.17],[.73,.91,3.1,.064,.37,.96,.05],
 [.59,1.07,6.2,.122,.35,.55,.21],[.64,.83,2.92,.12,.18,.64,.34]
];
// Relative swing of the two arms, torso pitch, yaw, weight transfer.
const strikes=[[1.57,.26,.25,.38,2],[.33,1.37,.15,-.53,-3],[1.22,1.18,.34,.01,-6],
 [.79,1.78,-.089,.29,5],[.28,.42,.59,-.08,-9]];
const {hypot,max,min,cos,sin}=Math;
export function poseFor(a){
 const p=a.blend??={};
 const speed=hypot(a.vx,a.vz);
 const w=walk[a.gait],r=run[a.runStyle];
 const k=min(1,max(0,(speed-1.33)*.68));
 const strike=strikes[a.bite?4:a.attackStyle];
 const wave=sin(Math.PI*a.swing);
 const drag=a.crawl||a.kind==='strisciante';
 const prone=a.sleep?1:a.wake?a.wake/.66:drag?min(1,a.crawl?a.downed:1):0;
 const climb=a.climbing?1:0;
 const spider=a.kind==='ragno'?1:0;
 const limp=a.limp?1:0;
 const trip=min(1,a.tripped*3.5);
 const phase=a.walk*(w[1]*(1-k)+r[1]*k)+a.walkPhase;
 const walkWave=sin(phase);
 p.phase=phase;
 p.prone=prone;
 p.roll=(w[3]*(1-k)+r[3]*k)*walkWave*a.aim+(a.wobble?.18*sin(1.4*a.walk):0)+a.flinch*a.hitSide*.14;
 p.pitch=w[4]*(1-k)+k*r[4]+strike[2]*wave+spider*.52+trip*.53+limp*.112-climb*.32+prone*.034;
 p.turn=wave*strike[3]-.15*a.flinch*a.hitSide;
 p.lift=(w[2]*(1-k)+r[2]*k)*Math.abs(cos(phase))*a.aim-(spider*29+trip*20+limp*7)+strike[4]*wave;
 p.reach=w[5]*(1-k)+r[5]*k;
 p.step=w[0]*(1-k)+r[0]*k;
 p.drag=max(limp*.49,(w[6]*(1-k)+r[6]*k));
 p.left=wave*(a.armLoss?1.48:strike[1]);p.right=wave*(a.armLoss?1.48:strike[0]);
 p.lean=prone*1.39;
 p.crawl=drag;
 p.climb=climb;
 return p;
}
