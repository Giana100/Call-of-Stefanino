// Descrittori comuni alla partita, all'ispettore e all'inventario. Gli indici individuano
// altrettante traiettorie del peso e degli arti in Branco. La durata, da sola, non è una variante.
export const orda = [],
  bestia = {},
  scena = {},
  avversari = [];
function set(mode, name, seconds, loop, labels, bases) {
  const refs = bases.split(' ');
  bestia[mode] = labels.split('|').map((label, n) => {
    const b = refs[n % refs.length];
    const base = b.startsWith('@')
      ? 'xs_' + b.slice(1)
      : b.startsWith('+')
        ? 'ky_' + b.slice(1)
        : b.startsWith('*')
          ? 'qu_Zombie' + b.slice(1)
          : 'lu_' + b;
    const g = {
      id: 'orda.' + mode + '.' + n,
      classe: 'Orda',
      persona: 'Infetti',
      name: name + ' · ' + label,
      mode,
      n,
      base,
      seconds,
      loop,
      tech: 'Retarget, dinamica del corpo e vincoli di contatto',
    };
    orda.push(g);
    return g;
  });
}
set(
  'still',
  'Attesa',
  3.6,
  true,
  'Braccia tese|A peso morto|Data per persa|Collo storto|In ascolto|Proteso in avanti|In bilico|Scossa|Cieco|Sulle ginocchia|Gomitata a vuoto|Cerca il fiato|Fame|Mani al viso|Sfida',
  '@Zombie_ID *Idle @Depressed_ID @Drunk_ID @Followed_ID @Old_ID @Balance_ID scossa @InTheDark_ID @Crouched_ID +Skeletons_Idle @Heavyset_ID morso feroce @Angry_ID',
);
set(
  'drag',
  'Passo lento',
  1.67,
  true,
  'Presa lontana|Cedimento destro|Ginocchio sinistro|Tallone destro|Peso in avanti|Vicolo buio|Sempre seguito|Ramingo|Piedi divaricati|Braccia molli|Pugno basso|Schiena curva|Trascina a sinistra|Sobbalzi|Inciampa di lato',
  '@Zombie_FW *Walk @LimpLeft_FW @DragRightLeg_FW @BentForward_FW @InTheDark_FW @Followed_FW @Drunk_FW @WideLegs_FW @Depressed_FW @Stiff_FW @Old_FW @DragLeftLeg_FW +Skeletons_Walking @CrossOver_FW',
);
set(
  'hunt',
  'Caccia',
  0.96,
  true,
  'Assetato|Pugni alti|Spallata|Cerca un varco|Gomiti aperti|Carica|In punta|Grossa stazza|Ostinato|Curvo e basso',
  '*Walk @Angry_FW @Zombie_FW @Balance_FW @WildArms_FW @Rushed_FW @Tiptoe_FW @Heavyset_FW @Strutting_FW @Crouched_FW',
);
set(
  'rush',
  'Corsa',
  0.72,
  true,
  'Presa alta|Corsa in avanti|Braccia all’indietro|In fuga|Spalla avanti|Pesante|Ginocchia alte|Ripiegato|Taglio interno|Scarto|Sbilanciato|Slancio',
  '@Zombie_FR *Run @WildArms_FR @Followed_FR @Angry_FR @Heavyset_FR @HighKnees_FR @Crouched_FR +Running_A +Running_B @Rushed_FR @Neutral_FR',
);
set(
  'charge',
  'Scatto irregolare',
  0.57,
  true,
  'Guida di gomito|Sbracciata|Gambe corte|Strappo|Braccia basse|Affondo|Taglio verso destra|Mani a uncino',
  '@WildArms_FR @Zombie_FR @HighKnees_FR @Rushed_FR *Run @Crouched_FR @Followed_FR @Angry_FR',
);
set(
  'see',
  'Avvistamento',
  0.73,
  false,
  'Aguzza la vista|Indica|Sollevamento lento|Dietro la spalla|Si contrae|Di scatto|Spalanca le braccia|Annusa|Giù la testa|Ruggito muto',
  '@InTheDark_ID qui +Skeletons_Taunt @Followed_ID +Melee_Blocking scossa @Balance_ID morso +Skeletons_Idle feroce',
);
set(
  'cry',
  'Richiamo',
  0.81,
  false,
  'Mani alla gola|Testa indietro|A pugni stretti|Scampanata|Aiuto|Mani al petto|Convulsione|Pancia in fuori|Disperazione|Lamento breve',
  'feroce +Skeletons_Taunt +Cheering campana +Skeletons_Taunt_Longer @BeatChest_ID scossa morso @Waving_ID +Ranged_Magic_Raise',
);
set(
  'strike',
  'Attacco',
  1 / 1.74,
  false,
  'Fendente destro|Da sinistra|Doppio colpo|Rovescio|Morso|Dall’alto|Spazzata|Montante|Gancio stretto|Spintone|Artiglio|Affondo sinistro|Incrocio|Testata|Stretta|Finta|Gomito|Dal basso|Doppio morso|Avvitato',
  'artiglio +Melee_1H_Attack_Slice_Diagonal +Melee_2H_Attack_Chop +Melee_1H_Attack_Slice_Horizontal *Bite +Melee_1H_Attack_Chop +Melee_2H_Attack_Slice +Melee_Unarmed_Attack_Punch_A +Melee_Block_Attack spinta',
);
set(
  'grab',
  'Presa',
  1 / 1.74,
  false,
  'Al collo|Al fianco|Da destra|Da sinistra|Tira a sé|Dal basso|Rastrello|A tenaglia',
  '*Bite morso artiglio +Melee_1H_Attack_Stab tirata +Melee_2H_Attack_Stab +Melee_Dualwield_Attack_Slice spinta',
);
set(
  'trip',
  'Inciampo',
  0.57,
  false,
  'Tallone|Sul fianco|Ginocchia|Passo lungo|Punta destra|A braccia aperte|Scivola|Testa bassa',
  'sbilanciato +Dodge_Left +Jump_Land @DragLeftLeg_FW @LimpRight_FW @Balance_ID scivolata spallata',
);
set(
  'fall',
  'Caduta',
  0.69,
  false,
  'Sul petto|Sulla schiena|A sinistra|A destra|A cavatappi|Con le mani|Scivolamento|In ginocchio|Sulle spalle|Testa avanti|Arresto al muro|Ribaltamento',
  '+Death_A +Death_B +Dodge_Left +Dodge_Right sbilanciato +Lie_Down scivolata +Sit_Floor_Down +Dodge_Backward +Dodge_Forward spinta impatto',
);
set(
  'rise',
  'Si rialza',
  0.92,
  false,
  'Perno sinistro|Spinta destra|Ritorno dal buio|Sulle mani|Ginocchio alto|Sollevamento sulle braccia|Dalla schiena|Colpo di reni',
  'ripresa +Sit_Floor_StandUp +Spawn_Ground +Push_Ups +Jump_Start tirata +Lie_StandUp +Sit_Ups',
);
set(
  'belly',
  'Strisciante',
  1.24,
  true,
  'Cerca la presa|A gomiti larghi|Passo del ragno|Presa a destra|Doppia spinta|Zampe aperte|Trascina il piede|Breve scatto|Rasoterra|Dorso arcuato',
  '*Crawl +Crawling +Push_Ups',
);
set(
  'climb',
  'Arrampicata',
  1,
  true,
  'Passo incrociato|Due pioli|A mani larghe|Sguardo al cielo|Spinta dei talloni|Arranca|Scende|Spalle strette',
  'scaletta presa balcone uscita',
);
set(
  'vault',
  'Ostacolo',
  0.74,
  false,
  'Rincorsa|Di spalla|Perno destro|Perno sinistro|In alto|Accucciato|Trazione|Rotolamento',
  'basso appoggio_doppio recinzione davanzale +Jump_Full_Long +Jump_Full_Short tirata cornice',
);
set(
  'hit',
  'Impatto',
  0.49,
  false,
  'Testa · fronte|Testa · tempia|Testa · nuca|Testa · mento|Busto · diretto|Busto · fianco|Busto · dorso|Busto · basso|Braccio D · fronte|Braccio D · lato|Braccio D · da dietro|Braccio S · fronte|Braccio S · lato|Braccio S · da dietro|Gamba D · fronte|Gamba D · lato|Gamba D · da dietro|Gamba S · fronte|Gamba S · lato|Gamba S · da dietro',
  'impatto +Hit_A +Hit_B +Melee_Block_Hit scossa',
);
set(
  'reel',
  'Barcollamento',
  0.81,
  false,
  'Indietro|Fuori asse|Gira a vuoto|Contraggi|Muove il fianco|Spallata|Contraccolpo al muro|Respinto dalla folla|In ginocchio|Braccia aperte|Protegge il volto|Tentenna',
  '+Dodge_Backward @Drunk_FW +Dodge_Left scossa +Dodge_Right spallata spinta sbilanciato +Jump_Land @Balance_ID copriti @Drunk_ID',
);
set(
  'turn',
  'Contagio',
  1.14,
  false,
  'Tremore|Morso|Fianco rigido|Conati|Mani aperte|Respiro|Chiede aiuto|Scatto del collo',
  'scossa morso +Skeletons_Idle +Hit_A +Spawn_Ground @Heavyset_ID feroce @Followed_ID',
);
set(
  'end',
  'Eliminazione',
  1.12,
  false,
  'Mani al petto|Contraccolpo|Sulla spalla|Gira a destra|Solleva il mento|Morso a vuoto|Perde l’appoggio|In ginocchio|Alla parete|A coda di pesce|In avanti|Sul braccio|Rotazione|A peso morto|Ultimo richiamo',
  '+Death_B +Death_A +Dodge_Left +Dodge_Right +Hit_B morso scivolata +Lie_Down spinta sbilanciato impatto +Sit_Floor_Down artiglio @Depressed_ID feroce',
);

export const maschere = [
  ['specchio', 'Stefanino · Il doppio', 'doppio', 'Ti riconosci?|Specchio rotto'],
  ['campanaro', 'Il Campanaro', 'campana', 'Un solo tocco|Suona a distesa'],
  ['merenda', 'Il Re della Merenda', 'morso', 'Il conto|L’ultimo boccone'],
  ['edicola', 'La Prima Pagina', 'titoli', 'Ultim’ora|Fuori stampa'],
  ['nebbia', 'La Nebbia del Mulinaccio', 'foschia', 'Il bivio|Smarrito'],
];
const atti = [
  ['intro', 'Introduzione', 'Si rivela|Silhouette', 0.72, 'ky_Spawn_Ground'],
  ['turn', 'Trasformazione', 'Frattura|Perdita di controllo', 0.64, 'lu_scossa'],
  ['enter', 'Entrata', 'Passo largo|Spallata', 0.68, 'lu_spallata'],
  ['still', 'Attesa', 'Scruta|Respira a fatica', 3.58, 'qu_ZombieIdle'],
  ['taunt', 'Sfida', 'Segno|Proposta', 1.36, 'ky_Skeletons_Taunt'],
  ['laugh', 'Risata', 'Sotto i baffi|Incontenibile', 1.23, 'xs_BeatChest_ID'],
  ['cry', 'Urlo', 'Chiama|Supplica', 0.81, 'lu_feroce'],
  ['hunt', 'Marcia', 'Impassibile|Aggressiva', 1, 'xs_Zombie_FW'],
  ['rush', 'Corsa', 'Inseguimento|Avventata', 0.69, 'xs_Zombie_FR'],
  ['cast', 'Potere', '', 0.84, 'ky_Ranged_Magic_Spellcasting'],
  ['hit', 'Contraccolpo', 'Protezione|Cedimento', 0.52, 'lu_impatto'],
  ['phase', 'Cambio di fase', 'Rivendica|Si spezza', 0.91, 'lu_sbilanciato'],
  ['stun', 'Stordimento', 'Occhi al cielo|In ginocchio', 0.65, 'ky_Hit_B'],
  ['rise', 'Recupero', 'Con la testa|Con i pugni', 0.77, 'lu_ripresa'],
  ['end', 'Finale', 'Ultimo gesto|Silenzio', 1.84, 'ky_Death_B'],
  ['strike', 'Assalto', 'Rovescia|Carica', 1 / 1.32, 'lu_artiglio'],
];
for (const [actor, persona, ref, special] of maschere) {
  const book = (scena[actor] = {});
  for (const [mode, title, names, seconds, src] of atti) {
    const motion = mode === 'rush' || mode === 'hunt';
    book[mode] = (names || special).split('|').map((name, n) => {
      const base = motion
        ? n
          ? src
          : mode === 'hunt'
            ? 'xs_Proud_FW'
            : 'xs_Heavyset_FR'
        : mode === 'still' && !n
          ? 'xs_Zombie_ID'
          : n
            ? src
            : 'lu_' + ref;
      const g = {
        id: actor + '.' + mode + '.' + n,
        classe: 'Boss',
        actor,
        persona,
        name: title + ' · ' + name,
        mode,
        n,
        base,
        signature: 'lu_' + ref,
        seconds,
        loop: motion || mode === 'still',
        tech: 'Regia del boss, cinque fasce di salute, maschere e dinamica',
      };
      avversari.push(g);
      return g;
    });
  }
}
export const faseSalute = (a) => {
  const q = a.hp / a.maxHp;
  return q > 0.75 ? 0 : q > 0.5 ? 1 : q > 0.25 ? 2 : q > 0.1 ? 3 : 4;
};
