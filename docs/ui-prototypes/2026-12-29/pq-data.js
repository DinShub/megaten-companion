/* Shared, real Persona Q content for all four prototypes.
   Source: aqiu384/megaten-fusion-tool @ f7d41c3, src/app/pq/data/ (demon-data, skill-data, enemy-data,
   fusion-chart, comp-config). The recipe follows upstream's pair rule: Magician x Justice = Emperor, then
   the first Emperor at or above the parents' average level + 0.5. It was worked out once by script; no
   engine runs here. In PQ a persona has no stats or affinities of its own: it brings HP, SP and skills. */
(function () {
  const PARENTS = [{"name": "Jack Frost", "lv": 16, "arcana": "Magician", "hp": 55, "sp": 25, "inh": "111011111111", "skills": [{"n": "Ice Wall", "cost": "16 SP", "el": "Support", "target": "All allies", "fx": "Adds Ice resistance for 3 turns", "lv": 0}, {"n": "Mabufu", "cost": "14 SP", "el": "Ice", "target": "All foes", "fx": "42 power", "lv": 0}, {"n": "Bufula", "cost": "28 SP", "el": "Ice", "target": "1 foe", "fx": "85 power", "lv": 17}, {"n": "Ice Boost", "cost": "", "el": "Passive", "target": "", "fx": "Ice damage dealt x1.2", "lv": 18}, {"n": "Scarecrow", "cost": "8 SP", "el": "Ailment", "target": "1 foe", "fx": "70% Agility Bind", "lv": 19}, {"n": "Sutakora Foot", "cost": "1 gauge", "el": "Navigation", "target": "", "fx": "Escapes battle and teleports to floor entrance", "lv": 20}]}, {"name": "Virtue", "lv": 29, "arcana": "Justice", "hp": 72, "sp": 32, "inh": "000111011111", "skills": [{"n": "Diarama", "cost": "18 SP", "el": "Recovery", "target": "1 ally", "fx": "115 power, HP restore", "lv": 0}, {"n": "Arrow Rain", "cost": "64 HP", "el": "Stab", "target": "All foes", "fx": "68 power, 70% accuracy", "lv": 0}, {"n": "Hamaon", "cost": "24 SP", "el": "Light", "target": "1 foe", "fx": "60% instakill", "lv": 30}, {"n": "Masukukaja", "cost": "18 SP", "el": "Support", "target": "All allies", "fx": "Sukukaja", "lv": 31}, {"n": "Holy Touch", "cost": "88 HP", "el": "Bash", "target": "1 random foe", "fx": "168 power", "lv": 32}, {"n": "Mahama", "cost": "18 SP", "el": "Light", "target": "All foes", "fx": "30% instakill", "lv": 33}]}];
  const RESULT = {"name": "King Frost", "lv": 25, "arcana": "Emperor", "hp": 100, "sp": 26, "inh": "000011111111", "skills": [{"n": "Absorb Ice", "cost": "", "el": "Passive", "target": "", "fx": "Drains Ice damage taken", "lv": 0}, {"n": "Bufula", "cost": "28 SP", "el": "Ice", "target": "1 foe", "fx": "85 power", "lv": 0}, {"n": "Ice Wall", "cost": "16 SP", "el": "Support", "target": "All allies", "fx": "Adds Ice resistance for 3 turns", "lv": 26}, {"n": "Mabufu", "cost": "14 SP", "el": "Ice", "target": "All foes", "fx": "42 power", "lv": 27}, {"n": "Ice Boost", "cost": "", "el": "Passive", "target": "", "fx": "Ice damage dealt x1.2", "lv": 28}, {"n": "Spotter", "cost": "", "el": "Navigation", "target": "", "fx": "20% chance of rare material from Power Spots", "lv": 29}]};
  const LIST = [{"name": "Oberon", "lv": 9, "arcana": "Emperor", "hp": 26, "sp": 23, "inh": "000111111111"}, {"name": "Jack Frost", "lv": 16, "arcana": "Magician", "hp": 55, "sp": 25, "inh": "111011111111"}, {"name": "Setanta", "lv": 18, "arcana": "Emperor", "hp": 92, "sp": 16, "inh": "111000000111"}, {"name": "King Frost", "lv": 25, "arcana": "Emperor", "hp": 100, "sp": 26, "inh": "000011111111"}, {"name": "Virtue", "lv": 29, "arcana": "Justice", "hp": 72, "sp": 32, "inh": "000111011111"}, {"name": "Oukuninushi", "lv": 34, "arcana": "Emperor", "hp": 121, "sp": 20, "inh": "111000000111"}, {"name": "Thoth", "lv": 41, "arcana": "Emperor", "hp": 109, "sp": 42, "inh": "000111011000"}, {"name": "Pabilsag", "lv": 46, "arcana": "Emperor", "hp": 150, "sp": 23, "inh": "111111101000"}, {"name": "Kingu", "lv": 60, "arcana": "Emperor", "hp": 130, "sp": 38, "inh": "111111111000"}, {"name": "Barong", "lv": 65, "arcana": "Emperor", "hp": 160, "sp": 36, "inh": "000111011111"}, {"name": "Odin", "lv": 72, "arcana": "Emperor", "hp": 198, "sp": 45, "inh": "111011111111"}];
  const BY_LEVEL = {"1": ["Slime"], "2": ["Koropokkur", "Pixie"], "3": ["Agathion", "Anzu", "Apsaras", "Azumi", "Sandman"], "4": ["Onmoraki", "Ukobach"], "5": ["Empusa"], "6": ["Ame-no-Uzume", "Mokoi"], "7": ["Nata Taishi", "Sarasvati"], "8": ["Angel", "Orobas", "Valkyrie"], "9": ["Alp", "Oberon"], "10": ["Chimera", "Cu Sith"], "11": ["Andras", "Yaksini"], "12": ["Raiju", "Xiezhai", "Yatagarasu"], "13": ["Incubus", "Ippon-Datara"], "14": ["Archangel"], "15": ["Berith", "High Pixie"], "16": ["Jack Frost", "Kaguya"], "17": ["Eligor", "Moh Shuvuu", "Oni"], "18": ["Phoenix", "Setanta", "Shiisaa"], "19": ["Titania"], "20": ["Nue", "Power"], "21": ["Legion", "Nozuchi"], "22": ["Ikusa", "Matador"], "23": ["Ares", "Neko Shogun"], "24": ["Queen Mab"], "25": ["Hua Po", "King Frost", "Mothman"], "26": ["Fortuna", "Orochi", "Orpheus Telos", "Tsuchigumo"], "27": ["Mithra", "Turdak"], "28": ["Ganga", "Unicorn"], "29": ["Red Rider", "Succubus", "Virtue"], "30": ["Gorgon", "Mezuki"], "31": ["Narasimha", "Ose"], "32": ["Kaiwan", "Pyro Jack"], "33": ["Clotho", "Gozuki", "White Rider"], "34": ["Hitokotonusi", "Oukuninushi", "Pazuzu", "Rakshasa"], "35": ["Dominion", "Genbu", "Leanan Sidhe"], "36": ["Orthrus"], "37": ["Kikuri-Hime", "Parvati"], "38": ["Anubis", "Oumitsunu", "Samael"], "39": ["Alraune", "Basilisk", "Dis"], "40": ["Kurama Tengu", "Seiryu"], "41": ["Cu Chulainn", "Flauros", "Hanuman", "Thoth"], "42": ["Gabriel", "Ganesha"], "43": ["Throne"], "44": ["Lilith", "Triglav"], "45": ["Girimehkala", "Rangda", "Yatsufusa"], "46": ["Pabilsag"], "47": ["Abaddon", "Black Frost", "Garuda", "Lachesis", "Mot"], "48": ["Raphael", "Suzaku"], "49": ["Niddhoggr", "Tam Lin"], "50": ["Skadi"], "51": ["Belial", "Hell Biker"], "52": ["Black Rider", "Decarabia", "Kartikeya", "Mishaguji", "Uriel"], "53": ["Jinn", "Ouyamatsumi"], "54": ["Ananta"], "55": ["Mother Harlot", "Nebiros"], "56": ["Hariti", "Mara"], "57": ["Jatayu", "Sraosha"], "58": ["Alice", "Cybele", "Ophanim", "Siegfried"], "59": ["Atropos", "Chernobog"], "60": ["Daisoujou", "Kingu", "Thor"], "61": ["Byakko", "Seiten Taisei", "Shiki-Ouji"], "62": ["Arahabaki", "Surt"], "63": ["Belphegor", "Kali", "Pale Rider", "Vasuki"], "64": ["Melchizedek", "Trumpeter", "Tzitzimitl"], "65": ["Barong", "Laksmi", "Suparna"], "66": ["Atavaka", "Norn"], "67": ["Masakado"], "68": ["Hachiman", "Ishtar"], "69": ["Mada"], "70": ["Helel", "Seth", "Thanatos"], "71": ["Michael", "Ongyo-ki"], "72": ["Loki", "Odin", "Vishnu"], "73": ["Astaroth", "Kohryu"], "74": ["Attis"], "75": ["Alilat", "Baal Zebul"], "76": ["Scathach", "Yoshitsune"], "77": ["Satan"], "78": ["Mahakala"], "79": ["Futsunushi"], "80": ["Sandalphon", "Zaou-Gongen"], "82": ["Metatron", "Shiva"], "84": ["Beelzebub"], "86": ["Asura"], "87": ["Chi You", "Warrior Zeus"], "89": ["Ardha"], "91": ["Zeus"], "92": ["Magatsu-Izanagi"], "93": ["Lucifer"]}; // every persona, by level
  const ICE_TARGETS = [{"name": "Messenger of Love", "lv": 23, "area": "Group Date Cafe 1, 4", "pct": 150}, {"name": "Natural Dancer", "lv": 23, "area": "Group Date Cafe 3", "pct": 120}, {"name": "Idle Basalt", "lv": 24, "area": "Group Date Cafe 2, 4", "pct": 110}, {"name": "God of Romance", "lv": 26, "area": "Group Date Cafe 3", "pct": 120}, {"name": "Vehement Idol", "lv": 27, "area": "Group Date Cafe 4", "pct": 120}]; // Lv 22-28 shadows that take more than 100% ice damage
  const TOTAL = 190;
  const INHERIT = ['Cut', 'Bash', 'Stab', 'Fire', 'Ice', 'Elec', 'Wind', 'Light', 'Dark', 'Almighty', 'Recovery', 'Passive'];

  /* ---- shared markup; each prototype styles the classes ---- */
  const inherit = (p) => INHERIT.map((n, i) => `<li class="${p.inh[i] === '1' ? 'yes' : 'no'}">${n}<span class="sr">${p.inh[i] === '1' ? ' can be inherited' : ' cannot be inherited'}</span></li>`).join('');
  const pips = (p) => `<span class="pips" role="img" aria-label="Inherits ${INHERIT.filter((_, i) => p.inh[i] === '1').join(', ')}">${INHERIT.map((n, i) => `<i class="${p.inh[i] === '1' ? 'yes' : 'no'}" title="${n}"></i>`).join('')}</span>`;
  const skills = (p) => p.skills.map((s) => `<li><b>${s.n}</b><span class="when">${s.lv ? `Lv ${s.lv}` : 'Start'}</span><span class="fx">${[s.el, s.target, s.cost].filter(Boolean).join(', ')}. ${s.fx}</span></li>`).join('');
  const targets = () => ICE_TARGETS.map((e) => `<li><b>${e.name}</b><span class="when">${e.pct}%</span><span class="fx">Lv ${e.lv}, ${e.area}</span></li>`).join('');
  const rows = () => LIST.map((p) => {
    const tag = p.name === RESULT.name ? 'Result' : PARENTS.some((x) => x.name === p.name) ? 'Parent' : '';
    return `<tr tabindex="0" data-lv="${p.lv}"><td class="lvl">${p.lv}</td><td class="pname">${p.name}${tag ? `<span class="tag">${tag}</span>` : ''}</td><td class="arc">${p.arcana}</td><td class="num">+${p.hp}</td><td class="num">+${p.sp}</td><td>${pips(p)}</td></tr>`;
  }).join('');

  /* Fill every [data-*] hook the pages share. */
  const fill = () => {
    const put = (k, v) => document.querySelectorAll(`[data-${k}]`).forEach((el) => { el.innerHTML = v; });
    put('total', TOTAL);
    put('r-skills', skills(RESULT)); put('r-inherit', inherit(RESULT)); put('targets', targets()); put('rows', rows());
    PARENTS.forEach((p, i) => { put(`p${i}-skills`, skills(p)); put(`p${i}-sub`, `${p.arcana}, Lv ${p.lv}`); put(`p${i}-bonus`, `HP +${p.hp}, SP +${p.sp}`); });
    const q = document.querySelector('#q');
    const trs = [...document.querySelectorAll('[data-rows] tr')];
    const none = document.querySelector('[data-none]');
    q.addEventListener('input', () => {
      const t = q.value.trim().toLowerCase();
      trs.forEach((tr, i) => { tr.hidden = !!t && !`${LIST[i].name} ${LIST[i].arcana}`.toLowerCase().includes(t); });
      if (none) none.hidden = trs.some((tr) => !tr.hidden);
    });
    document.querySelectorAll('.modes').forEach((m) => {
      const btns = [...m.querySelectorAll('button')];
      btns.forEach((b) => b.addEventListener('click', () => btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)))));
    });
  };

  /* One skippable opening moment: run(at) schedules steps, finish() is the end state. */
  const moment = (run, finish) => {
    let timers = [], playing = true;
    const end = () => { if (!playing) return; playing = false; timers.forEach(clearTimeout); finish(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return end();
    document.addEventListener('pointerdown', end);
    document.addEventListener('keydown', end);
    run((ms, fn) => timers.push(setTimeout(fn, ms)), end);
  };

  if (location.hash === '#preview') document.documentElement.classList.add('is-preview');
  window.PQ = { PARENTS, RESULT, LIST, BY_LEVEL, ICE_TARGETS, TOTAL, fill, moment };
})();
