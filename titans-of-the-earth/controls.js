// The Controls panel: a drawn controller and keyboard that show the same actions, for each way to play.
// Hold a real button or key while it is open and both pictures light up.
{
  const $ = (s) => document.querySelector(s),
    how = $('.how'),
    panel = $('#ctlP');
  // c: m move, a attack, s special, u menu.  p: controller parts.  k: keys.  kn: a different word on one key
  const pause = {
    n: 'Pause',
    c: 'u',
    p: ['menu'],
    k: ['Escape', 'KeyP'],
    d: 'Resume, or quit to the title.',
  };
  const DIR = { KeyW: 'Ahead', KeyS: 'Back', KeyA: 'Left', KeyD: 'Right' };
  const view = {
    n: 'First person',
    c: 'u',
    p: ['view'],
    k: ['KeyC'],
    kn: { KeyC: 'View' },
    d: 'Switches between first and third person. The same button in the plane, the robot and the monster.',
  };
  const swap = (n, d) => ({ n, c: 's', p: ['dd'], k: ['KeyG'], kn: { KeyG: 'Swap' }, d });
  const limbs = [
    {
      n: 'Left punch',
      c: 'a',
      p: ['x'],
      k: ['KeyJ'],
      kn: { KeyJ: 'L punch' },
      d: 'Quick. The stick changes it: towards for a step in, down for a low jab.',
    },
    {
      n: 'Right punch',
      c: 'a',
      p: ['y'],
      k: ['KeyK'],
      kn: { KeyK: 'R punch' },
      d: 'Slower and heavier. With the stick down it is a rising fist that lifts.',
    },
    {
      n: 'Left kick',
      c: 'a',
      p: ['a'],
      k: ['KeyU'],
      kn: { KeyU: 'L kick' },
      d: 'With the stick down it hits low, and goes under a standing block.',
    },
  ];
  const stick = {
    n: 'Move and block',
    c: 'm',
    p: ['ls'],
    k: ['KeyW', 'KeyA', 'KeyS', 'KeyD'],
    kn: { KeyW: 'Jump', KeyS: 'Crouch', KeyA: 'Move', KeyD: 'Move' },
    d: 'Up jumps, down crouches, away blocks, down and away blocks low. Twice towards or away dashes. A short tap up or down steps aside.',
  };
  const MODES = [
    {
      id: 'plane',
      t: 'Plane',
      acts: [
        {
          n: 'Pitch, roll',
          c: 'm',
          p: ['ls'],
          k: ['KeyW', 'KeyA', 'KeyS', 'KeyD'],
          kn: { KeyW: 'Nose', KeyS: 'Nose', KeyA: 'Roll', KeyD: 'Roll' },
          d: 'Left and right roll, up and down move the nose. Roll into a turn, then pull. Climb too steeply without speed and it stalls.',
        },
        {
          n: 'Mouse',
          c: 'm',
          p: [],
          k: ['Move'],
          kn: { Move: 'Easy steering' },
          d: 'The mouse steers with help: point where you want to go and the plane banks by itself.',
        },
        {
          n: 'Rudder left',
          c: 'm',
          p: ['lb'],
          k: ['ArrowLeft'],
          kn: { ArrowLeft: 'Rudder' },
          d: 'Turns the nose without rolling. LB and RB together level the wings, or X on the keyboard.',
        },
        {
          n: 'Rudder right',
          c: 'm',
          p: ['rb'],
          k: ['ArrowRight'],
          kn: { ArrowRight: 'Rudder' },
          d: 'Turns the nose without rolling. LB and RB together level the wings, or X on the keyboard.',
        },
        {
          n: 'Look around',
          c: 'a',
          p: ['rs'],
          k: [],
          d: 'Swings the camera all the way round. Let go and it looks straight ahead again.',
        },
        {
          n: 'Gatling',
          c: 'a',
          p: ['rt'],
          k: ['Space', 'Left'],
          d: 'Hold it down. Headshots do double damage.',
        },
        {
          n: 'Missile',
          c: 'a',
          p: ['b'],
          k: ['KeyF', 'Right'],
          d: 'Leaves from under the wings and flies to the monster you are aiming at.',
        },
        {
          n: 'Nuke',
          c: 'a',
          p: ['x'],
          k: ['KeyN'],
          d: 'Turns nuclear mode on and off. There are as many as you like: A again drops the next one further along your flight path. Y picks the size, from 12 kilotons to Tsar Bomba. The right stick puts the circle on the target and A drops, while the left stick keeps flying. Tilt straight down above 560 m for the bombardier sight.',
        },
        {
          n: 'Brake, tap to roll',
          c: 'm',
          p: ['a'],
          k: ['KeyQ', 'Shift'],
          kn: { KeyQ: 'Brake', Shift: 'Roll' },
          d: 'Hold it for the air brake. A short tap is a barrel roll, or a somersault with the stick up or down.',
        },
        {
          n: 'Level the wings',
          c: 'm',
          p: [],
          k: ['KeyX'],
          kn: { KeyX: 'Level' },
          d: 'Brings the wings level. On the controller hold LB and RB together.',
        },
        {
          n: 'Turn back',
          c: 'm',
          p: ['l3'],
          k: ['KeyB'],
          kn: { KeyB: 'Back' },
          d: 'A half loop: in one second you face the other way.',
        },
        { n: 'Burner', c: 'm', p: ['lt'], k: ['KeyE'], d: 'Up to Mach 3 while the fuel lasts.' },
        {
          n: 'Robot',
          c: 's',
          p: ['du', 'y'],
          k: ['KeyT', 'KeyL'],
          d: 'The plane unfolds into the robot. Heading for a monster, it goes straight in with a dive kick.',
        },
        {
          n: 'Pick a part',
          c: 'a',
          p: ['dp'],
          k: ['Comma', 'Period'],
          kn: { Comma: 'Aim', Period: 'Aim' },
          d: 'Step the aim from one part of the monster to the next. Tab, or clicking the right stick, goes to the next monster.',
        },
        view,
        swap('Be a monster', 'Change sides in the middle of a fight.'),
        pause,
      ],
      tips: [
        ['Launch the nuke', 'x', 'x'],
        ['Level the wings', 'lb', '+', 'rb'],
        ['Somersault', 'ls', '+', 'a'],
        ['Speed and fire', 'lt', '+', 'rt'],
      ],
    },
    {
      id: 'robot',
      t: 'Robot',
      acts: [
        {
          n: 'Move',
          c: 'm',
          p: ['ls'],
          k: ['KeyW', 'KeyA', 'KeyS', 'KeyD'],
          kn: DIR,
          d: 'The robot goes where you push, as the camera sees it. It walks through houses.',
        },
        {
          n: 'Turn, aim',
          c: 'm',
          p: ['rs'],
          k: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Move'],
          kn: { Move: 'Turn', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Turn', ArrowRight: 'Turn' },
          d: 'Left and right turn it, up and down climb and dive. While you hold the missile button it moves the sight.',
        },
        {
          n: 'Missile barrage',
          c: 'a',
          p: ['lb'],
          k: ['KeyF', 'Right'],
          kn: { KeyF: 'Missile', Right: 'Missile' },
          d: 'A tap sends four at the monster. Held, it keeps firing, the view comes in over the shoulder and the right stick aims. It never runs out.',
        },
        {
          n: 'Arm gun',
          c: 'a',
          p: ['rt'],
          k: ['Space', 'Left'],
          kn: { Space: 'Fire', Left: 'Fire' },
          d: 'Finds the monster by itself, in any direction.',
        },
        {
          n: 'Nuke',
          c: 'a',
          p: ['x'],
          k: ['KeyN'],
          d: 'Arms the nuclear missile, and pressing it again launches it at your target. In a close fight X is a punch, and LB with X launches it.',
        },
        {
          n: 'Airstrike',
          c: 'a',
          p: [],
          k: ['KeyH'],
          kn: { KeyH: 'Jets' },
          d: 'Two jets bomb the spot under your sight, or the monster you are fighting. On the controller hold LB, aim with the right stick and press Y.',
        },
        {
          n: 'Change into the pilot',
          c: 's',
          p: [],
          k: ['Backspace'],
          d: 'Hold both sticks pressed for a second to climb out, first into the armor, then on foot.',
        },
        {
          n: 'Running stab',
          c: 'a',
          p: [],
          k: [],
          d: 'While it runs, X stabs forward with the saber. Hold X to keep charging, let go for a wide second swing. On the keyboard N or R.',
        },
        {
          n: 'Blade',
          c: 'a',
          p: [],
          k: ['KeyR'],
          kn: { KeyR: 'Blade' },
          d: 'A swing of the blade. On the controller hold LB and press X.',
        },
        { n: 'Crouch', c: 'm', p: ['b'], k: ['KeyX'], d: 'Hold it to stay low.' },
        {
          n: 'Shield',
          c: 's',
          p: ['rb'],
          k: ['KeyV'],
          d: 'Hold it to raise the shield. It cannot fire while blocking, and too many hits break the guard.',
        },
        {
          n: 'Jump, dash',
          c: 'm',
          p: ['a'],
          k: ['Shift'],
          kn: { Shift: 'Jump, dash' },
          d: 'A high jump from the ground. In the air it is a quick dash.',
        },
        {
          n: 'Run, rockets',
          c: 'm',
          p: ['lt'],
          k: ['KeyE'],
          kn: { KeyE: 'Run' },
          d: 'On the ground with the stick pushed: a sprint. Standing still or in the air: the rockets, for as long as you hold it.',
        },
        {
          n: 'Keep running',
          c: 'm',
          p: ['l3'],
          k: [],
          d: 'Sprint without holding the trigger. Let the stick go to stop.',
        },
        {
          n: 'Plane',
          c: 's',
          p: ['du', 'y'],
          k: ['KeyT', 'KeyL'],
          d: 'Folds back into the plane. Flying far out of a fight does it by itself.',
        },
        {
          n: 'Pick a part',
          c: 'a',
          p: ['dp'],
          k: ['Comma', 'Period'],
          kn: { Comma: 'Aim', Period: 'Aim' },
          d: 'Step the aim from one part of the monster to the next. Tab, or clicking the right stick, goes to the next monster.',
        },
        view,
        swap('Be a monster', 'Change sides in the middle of a fight. The same button changes back.'),
        pause,
      ],
      tips: [
        ['Walk up to a monster and the fight buttons take over', 'ls'],
        ['Nuclear missile where you aim', 'lb', '+', 'x'],
        ['Airstrike where you aim', 'lb', '+', 'y'],
        ['Dash any way', 'lt', '+', 'ls', 'a'],
        ['Crash landing, three hits to nearby buildings', 'lt', 'then let go'],
      ],
    },
    {
      id: 'fight',
      t: 'Robot fight',
      acts: [
        stick,
        ...limbs,
        {
          n: 'Right kick',
          c: 'a',
          p: ['b'],
          k: ['KeyI'],
          kn: { KeyI: 'R kick' },
          d: 'The longest reach. With the stick down it sweeps the legs away.',
        },
        {
          n: 'Missile',
          c: 'a',
          p: ['lb'],
          k: ['KeyF', 'Right'],
          kn: { KeyF: 'Missile' },
          d: 'Four at the monster, from any distance. Hold it for more.',
        },
        {
          n: 'Overdrive',
          c: 's',
          p: ['rb'],
          k: ['KeyV'],
          kn: { KeyV: 'Drive' },
          d: 'When the meter at the top left is full. Your blows fill it, and so do good blocks.',
        },
        {
          n: 'Arm gun',
          c: 'a',
          p: ['rt'],
          k: ['Space', 'Left'],
          kn: { Space: 'Fire', Left: 'Fire' },
          d: 'Still works between blows.',
        },
        {
          n: 'Fly up',
          c: 'm',
          p: ['lt'],
          k: ['KeyE'],
          d: 'Up and out of the fight, for as long as you hold it.',
        },
        {
          n: 'Step round, view',
          c: 'm',
          p: ['rs'],
          k: ['ArrowUp', 'ArrowDown'],
          kn: { ArrowUp: 'Step', ArrowDown: 'Step' },
          d: 'Up and down step round the monster, left and right swing the camera.',
        },
        {
          n: 'Plane',
          c: 's',
          p: ['du', 'l3'],
          k: ['KeyT', 'KeyL'],
          d: 'Folds into the plane and climbs out of the fight. Change back while flying at a monster and you arrive with a dive kick.',
        },
        view,
        swap('Be the monster', 'Change sides in the middle of a fight.'),
        pause,
      ],
      tips: [
        ['Throw, the left stick picks the building', 'x', '+', 'a'],
        ['The other throw', 'y', '+', 'b'],
        ['Break a grab as it lands', 'x', 'or', 'y'],
        ['Twin hammer', 'x', '+', 'y'],
        ['Falling axe', 'a', '+', 'b'],
        ['Sky breaker', '\u2192\u2193\u2198', 'y'],
        ['Plasma burst', '\u2193\u2198\u2192', 'x'],
        ['Cyclone kick', '\u2193\u2199\u2190', 'b'],
        ['Breaker', 'x', 'x', 'y'],
        ['Rising fist', 'y', 'y'],
        ['After three hits, finish it', 'x', 'y', 'or', 'lb'],
      ],
    },
    {
      id: 'mfight',
      t: 'Monster fight',
      acts: [
        stick,
        ...limbs.map((a, i) =>
          i === 1
            ? {
                ...a,
                d: 'Slower and heavier: it sends the robot flying. In the air or crouched it is a ground slam.',
              }
            : i === 2
              ? { ...a, d: 'Three in a row and the last one sends it flying.' }
              : { ...a, d: 'Right hand, left hand, then both together.' },
        ),
        {
          n: 'Tail',
          c: 'a',
          p: ['b', 'lb'],
          k: ['KeyI', 'KeyR', 'Right'],
          kn: { KeyI: 'Tail', KeyR: 'Tail' },
          d: 'A long sweep all round. At full strength it also fells a building.',
        },
        {
          n: 'Its own power',
          c: 's',
          p: ['rb'],
          k: ['KeyV'],
          kn: { KeyV: 'Power' },
          d: 'The titan: atomic burst. Ironback: earthbreaker, jump over it. Reaver: blade rush. Tempest: thunderstorm.',
        },
        {
          n: 'Beam',
          c: 'a',
          p: ['rt'],
          k: ['Space', 'Left'],
          d: 'Hold it down. Every monster has its own: fire, heavy bursts, a thin cutting line, or lightning.',
        },
        { n: 'Fly', c: 'm', p: ['lt'], k: ['KeyE'], d: 'Hold it to stay in the air.' },
        {
          n: 'Step round, view',
          c: 'm',
          p: ['rs'],
          k: ['ArrowUp', 'ArrowDown'],
          kn: { ArrowUp: 'Step', ArrowDown: 'Step' },
          d: 'Up and down step round the robot, left and right swing the camera.',
        },
        view,
        swap('Be the robot', 'Change sides in the middle of a fight.'),
        pause,
      ],
      tips: [
        ['Double swipe', 'x', 'x', 'x'],
        ['Tail drop', 'roll the stick', 'b'],
        ['Grab and throw', 'x', '+', 'a'],
        ['The other grab', 'y', '+', 'b'],
        ['Kicks', 'a', 'a', 'a'],
        ['Dash', '\u2192 \u2192'],
      ],
    },
    {
      id: 'titan',
      t: 'Monster',
      acts: [
        {
          n: 'Walk',
          c: 'm',
          p: ['ls'],
          k: ['KeyW', 'KeyA', 'KeyS', 'KeyD'],
          kn: DIR,
          d: 'On the keyboard, tap W twice to run.',
        },
        { n: 'Run', c: 'm', p: ['l3'], k: [], d: 'Click the stick. Whatever is in the way breaks.' },
        { n: 'Aim', c: 'a', p: ['rs'], k: ['Move'], d: 'Turn its head to point the beam.' },
        {
          n: 'Beam',
          c: 'a',
          p: ['rt'],
          k: ['Space', 'Left'],
          d: 'Hold it down. Every monster has its own: fire, heavy bursts, a thin cutting line, or lightning.',
        },
        {
          n: 'Its own power',
          c: 's',
          p: ['rb'],
          k: ['KeyV'],
          kn: { KeyV: 'Power' },
          d: 'Ironback: earthbreaker. Reaver: blade rush. Tempest: thunderstorm.',
        },
        {
          n: 'Swipes',
          c: 'a',
          p: ['x'],
          k: ['KeyF'],
          d: 'Right hand, left hand, then both together. Hold it to keep going.',
        },
        {
          n: 'Tail',
          c: 'a',
          p: ['lb'],
          k: ['KeyR', 'Right'],
          d: 'Fells one whole building, then takes ten seconds to recharge.',
        },
        {
          n: 'Crouch',
          c: 'm',
          p: ['b'],
          k: ['KeyX'],
          d: 'Hold it to stay low and creep between the towers.',
        },
        { n: 'Slam', c: 'a', p: ['y'], k: ['KeyQ'], d: 'Shakes everything around you.' },
        {
          n: 'Jump, climb',
          c: 'm',
          p: ['a'],
          k: ['Shift'],
          kn: { Shift: 'Jump, climb' },
          d: 'Hold for a longer jump. A long one comes down as the meteor. Next to a tall tower it climbs, and pressed again it leaps off.',
        },
        {
          n: 'Fly',
          c: 'm',
          p: ['lt'],
          k: ['KeyE'],
          d: 'Hold it to stay in the air. Punch and tail swoop down, and the jump button dives as the meteor.',
        },
        view,
        swap('Be the robot', 'Change sides in the middle of a fight. The same button changes back.'),
        pause,
      ],
      tips: [
        ['Double swipe', 'x', 'x', 'x'],
        ['Tail drop', 'roll the stick', 'b'],
        ['Tail drop from a running jump', 'a', 'b'],
        ['Cyclone', 'x', 'x', 'lb'],
        ['Point-blank blast', 'x', 'x', 'rt'],
        ['Ring of fire', 'lb', 'rt'],
        ['Meteor', 'hold', 'a'],
      ],
    },
  ];

  const COL = { m: '#4fd0ff', a: '#ffc46a', s: '#7dffb0', u: '#b9c6d8' };
  const FACE = { a: '#7ed957', b: '#ff6b5e', x: '#5aa9ff', y: '#ffd24a' };
  // one controller part as a small picture, about 26 wide, centred on 0,0
  const part = (id) => {
    const f = FACE[id];
    if (f)
      return `<circle r="12" fill="${f}"/><text y="5" text-anchor="middle" class="on">${id.toUpperCase()}</text>`;
    if (id === 'lt' || id === 'rt')
      return `<path d="${id === 'lt' ? 'M-13 10V-1Q-13-11-1-11H9Q13-11 13-7V10Z' : 'M13 10V-1Q13-11 1-11H-9Q-13-11-13-7V10Z'}" class="gl"/><text y="5" text-anchor="middle" class="gt">${id.toUpperCase()}</text>`;
    if (id === 'lb' || id === 'rb')
      return `<rect x="-14" y="-8" width="28" height="16" rx="5" class="gl"/><text y="5" text-anchor="middle" class="gt">${id.toUpperCase()}</text>`;
    if (id === 'ls' || id === 'rs')
      return `<circle r="7" class="gl"/><path d="M0-13l3.5 4h-7zM0 13l3.5-4h-7zM-13 0l4 3.5v-7zM13 0l-4 3.5v-7z" fill="#eef3fa"/>`;
    if (id === 'l3')
      return `<ellipse cy="7" rx="11" ry="4" class="gl"/><path d="M0-13V0M-4-4 0 1 4-4" fill="none" stroke="#eef3fa" stroke-width="2.4"/>`;
    if (id === 'dp' || id === 'dd' || id === 'du')
      return `<path d="M-4-12H4V-4H12V4H4V12H-4V4H-12V-4H-4Z" class="gl"/><path d="${id === 'dp' ? 'M-10.500 0l4 3v-6zM10.500 0l-4 3v-6z' : id === 'du' ? 'M0-10.500l3 4h-6z' : 'M0 10.500l3-4h-6z'}" fill="#eef3fa"/>`;
    return `<circle r="9" class="gl"/><path d="${id === 'menu' ? 'M-4-3H4M-4 0H4M-4 3H4' : 'M-4-3H2V2H-4ZM-1 4H4V-1'}" stroke="#eef3fa" stroke-width="1.500" fill="none"/>`;
  };
  const chip = (id) => `<svg class="gp" viewBox="-15 -15 30 30" aria-hidden="true">${part(id)}</svg>`;

  let mode = 'plane',
    hold = '';
  const cur = () => MODES.find((m) => m.id === mode);
  const byPad = (m, id) => m.acts.findIndex((a) => a.p.includes(id));
  const byKey = (m, k) => m.acts.findIndex((a) => a.k.includes(k));

  function pad(m) {
    const at = {
      lb: [186, 88],
      rb: [374, 88],
      lt: [152, 48],
      rt: [408, 48],
      ls: [194, 140],
      l3: [194, 140],
      dp: [236, 196],
      dd: [236, 196],
      du: [236, 196],
      rs: [324, 196],
      y: [366, 118],
      b: [388, 140],
      a: [366, 162],
      x: [344, 140],
      view: [258, 138],
      menu: [302, 138],
    };
    const lit = (id) => {
      const i = byPad(m, id);
      return i < 0 ? 'class="off"' : `data-a="${i}" style="--c:${COL[m.acts[i].c]}"`;
    };
    const left = [
        ['lt', 34, 'M166 58 120 38'],
        ['lb', 76, 'M152 90 120 80'],
        ['ls', 116, 'M170 136 120 120'],
        ['l3', 152, 'M176 157 120 154'],
        ['du', 186, 'M236 180 222 170 168 186H120'],
        ['dp', 220, 'M214 197 120 220'],
        ['dd', 256, 'M236 216 226 256H120'],
      ],
      right = [
        ['rt', 34, 'M394 58 440 38'],
        ['rb', 63, 'M408 90 440 66'],
        ['y', 92, ''],
        ['b', 126, ''],
        ['a', 160, ''],
        ['x', 194, ''],
        ['rs', 242, 'M344 208 376 242H440'],
      ];
    const lab = (id, x, y, end) => {
      const i = byPad(m, id);
      if (i < 0) return '';
      const a = m.acts[i];
      return `<g data-a="${i}" style="--c:${COL[a.c]}" class="lb"><rect x="${end ? x - 142 : x - 6}" y="${y - 18}" width="148" height="36" fill="transparent"/><g transform="translate(${end ? x - 14 : x + 12} ${y})">${part(id)}</g><text x="${end ? x - 36 : x + 34}" y="${y + 5}" text-anchor="${end ? 'end' : 'start'}">${a.n}</text></g>`;
    };
    const line = (id, d) => {
      const i = byPad(m, id);
      return i < 0 || !d ? '' : `<path d="${d}" class="ln" data-a="${i}" style="--c:${COL[m.acts[i].c]}"/>`;
    };
    const top = (id, x, end) => {
      const i = byPad(m, id);
      return i < 0
        ? ''
        : `<g data-a="${i}" class="lb" style="--c:${COL.u}"><path d="M${at[id][0]} 128V30" class="ln"/><text x="${x}" y="20" text-anchor="${end}">${m.acts[i].n}</text></g>`;
    };
    const st = (x, y, a, b) =>
      `<g ${lit(a)}><circle cx="${x}" cy="${y}" r="26" class="well"/></g>${b ? `<g ${lit(b)}><circle cx="${x}" cy="${y}" r="21" class="ring"/></g>` : ''}<g ${lit(a)}><circle cx="${x}" cy="${y}" r="16" class="cap"/><circle cx="${x}" cy="${y}" r="10" class="dish"/></g>`;
    const face = (id) =>
      `<g ${lit(id)} transform="translate(${at[id]})"><circle r="12.500" class="fb" style="--f:${FACE[id]}"/><text y="5" text-anchor="middle" class="on">${id.toUpperCase()}</text></g>`;
    return `<svg viewBox="-34 0 628 312" role="img" aria-label="Controller. ${m.acts
      .filter((a) => a.p.length)
      .map((a) => a.n)
      .join(', ')}">
 <defs><linearGradient id="bd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33405a"/><stop offset="1" stop-color="#141b2b"/></linearGradient></defs>
 <g ${lit('lt')}><path d="M158 84V62Q160 40 186 40H204Q212 40 212 48V84Z" class="trg"/><path d="M150 100Q152 80 178 78H222V100Z" class="trg" ${byPad(m, 'lb') < 0 ? '' : `data-a="${byPad(m, 'lb')}" style="--c:${COL[m.acts[byPad(m, 'lb')].c]}"`}/><text x="188" y="66" text-anchor="middle" class="gt">LT</text></g>
 <g ${lit('rt')}><path d="M402 84V62Q400 40 374 40H356Q348 40 348 48V84Z" class="trg"/><path d="M410 100Q408 80 382 78H338V100Z" class="trg" ${byPad(m, 'rb') < 0 ? '' : `data-a="${byPad(m, 'rb')}" style="--c:${COL[m.acts[byPad(m, 'rb')].c]}"`}/><text x="372" y="66" text-anchor="middle" class="gt">RT</text></g>
 <path d="M200 90C230 84 330 84 360 90 385 94 399 106 409 132 429 182 447 250 437 282 430 304 404 304 388 286 366 262 352 246 330 246H230C208 246 194 262 172 286 156 304 130 304 123 282 113 250 131 182 151 132 161 106 175 94 200 90Z" fill="url(#bd)" stroke="#6a7c9c" stroke-width="1.500"/>
 <path d="M201 94C230 88 330 88 359 94" fill="none" stroke="#9fb2d0" stroke-opacity=".5"/>
 ${st(194, 140, 'ls', 'l3')}${st(324, 196, 'rs')}
 <g ${lit('dp')}><path d="M228 174H244V188H258V204H244V218H228V204H214V188H228Z" class="dpad"/><path d="M218 196l6 4.500v-9zM254 196l-6 4.500v-9z" class="ar"/></g><g ${lit('dd')}><path d="M236 215l4.500-6h-9z" class="ar"/></g><g ${lit('du')}><path d="M236 177l4.500 6h-9z" class="ar"/></g>
 ${['y', 'b', 'a', 'x'].map(face).join('')}
 ${['view', 'menu'].map((id) => `<g ${lit(id)} transform="translate(${at[id]})">${part(id)}</g>`).join('')}
 <path d="M404 140H430M440 84H430V202H440" class="ln" style="--c:#8d9ab0"/>
 ${left.map(([id, , d]) => line(id, d)).join('')}${right.map(([id, , d]) => line(id, d)).join('')}
 ${left.map(([id, y]) => lab(id, 116, y, 1)).join('')}${right.map(([id, y]) => lab(id, 444, y, 0)).join('')}
 ${top('view', 268, 'end')}${top('menu', 292, 'start')}</svg>`;
  }

  function keyb(m) {
    const key = (code, cap, x, y, w = 50, h = 50) => {
      const i = byKey(m, code),
        a = m.acts[i];
      return a
        ? `<g data-a="${i}" style="--c:${COL[a.c]}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="key"/><text x="${x + w / 2}" y="${y + (h < 40 ? 17 : 21)}" text-anchor="middle" class="kc">${cap}</text>${h < 40 ? '' : `<text x="${x + w / 2}" y="${y + 39}" text-anchor="middle" class="ka">${(a.kn && a.kn[code]) || a.n}</text>`}</g>`
        : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="key no"/>${cap && cap.length < 2 ? `<text x="${x + w / 2}" y="${y + 30}" text-anchor="middle" class="kn">${cap}</text>` : ''}`;
    };
    const row = (s, x, y) =>
      [...s]
        .map((c, i) => key(c === ',' ? 'Comma' : c === '.' ? 'Period' : 'Key' + c, c, x + i * 54, y))
        .join('');
    const ms = (code, d) => {
      const i = byKey(m, code),
        a = m.acts[i];
      return a
        ? `<g data-a="${i}" style="--c:${COL[a.c]}"><path d="${d}" class="key"/></g>`
        : `<path d="${d}" class="key no"/>`;
    };
    const mt = (code, cap, y) => {
      const i = byKey(m, code),
        a = m.acts[i];
      return a
        ? `<g data-a="${i}" style="--c:${COL[a.c]}"><text x="692" y="${y}" text-anchor="middle" class="ml"><tspan class="mk">${cap}</tspan> ${(a.kn && a.kn[code]) || a.n}</text></g>`
        : '';
    };
    return `<svg viewBox="0 0 768 270" role="img" aria-label="Keyboard and mouse. ${m.acts
      .filter((a) => a.k.length)
      .map((a) => a.n)
      .join(', ')}">
 ${key('Escape', 'Esc', 2, 2, 58, 26)}${[...Array(10)].map((_, i) => key('', '', 70 + i * 54, 2, 50, 26)).join('')}
 ${key('', '', 2, 34, 58)}${row('QWERTYUIOP', 66, 34)}
 ${key('', '', 2, 88, 72)}${row('ASDFGHJKL', 80, 88)}${key('', '', 566, 88, 40)}
 ${key('Shift', 'Shift', 2, 142, 100)}${row('ZXCVBNM,.', 108, 142)}
 ${key('', '', 2, 196, 100)}${key('Space', 'Space', 162, 196, 316)}${key('ArrowUp', '↑', 526, 196, 36, 23)}${key('ArrowLeft', '←', 486, 222, 36, 24)}${key('ArrowDown', '↓', 526, 222, 36, 24)}${key('ArrowRight', '→', 566, 222, 36, 24)}
 ${ms('Left', 'M690 34V104H644V80Q644 36 690 34Z')}${ms('Right', 'M694 34V104H740V80Q740 36 694 34Z')}${ms('Move', 'M644 108H740V136Q740 186 692 186 644 186 644 136Z')}
 <rect x="687" y="52" width="10" height="26" rx="5" fill="#0a101e" stroke="#6a7c9c"/>
 ${mt('Left', 'Left', 210)}${mt('Right', 'Right', 230)}${mt('Move', 'Move', 250)}</svg>`;
  }

  const KN = {
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Escape: 'Esc',
    Comma: ',',
    Period: '.',
    Left: 'Left click',
    Right: 'Right click',
    Move: 'Mouse',
  };
  const kbd = (k) => `<kbd>${KN[k] || k.replace('Key', '')}</kbd>`;

  function say(i) {
    const m = cur(),
      a = m.acts[i];
    panel.querySelectorAll('.lit').forEach((e) => e.classList.remove('lit'));
    if (!a) {
      $('#ctlR').innerHTML = '<span class="hint">Press a button or a key to see it light up on both.</span>';
      return;
    }
    panel.querySelectorAll(`[data-a="${i}"]`).forEach((e) => e.classList.add('lit'));
    $('#ctlR').innerHTML =
      `<span class="gs">${a.p.map(chip).join('')}${a.k.map(kbd).join('')}</span><b style="color:${COL[a.c]}">${a.n}</b><span>${a.d}</span>`;
  }

  function show(id) {
    mode = id;
    hold = '';
    const m = cur();
    panel.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === id));
    $('#ctlPad').innerHTML = pad(m);
    $('#ctlKey').innerHTML = keyb(m);
    $('#ctlT').innerHTML =
      `<b>${id === 'titan' || /fight/.test(id) ? 'Combinations' : 'Good to know'}</b>` +
      m.tips
        .map(
          ([n, ...s]) =>
            `<span class="tip"><i>${s.map((x) => (FACE[x] || /^([lr][tb]|[lr]s)$/.test(x) ? chip(x) : `<em>${x}</em>`)).join('')}</i>${n}</span>`,
        )
        .join('');
    say(-1);
  }
  const step = (d) =>
    show(MODES[(MODES.findIndex((m) => m.id === mode) + d + MODES.length) % MODES.length].id);
  const close = () => {
    how.open = false;
    how.querySelector('summary').focus();
  };

  panel.querySelector('.tabs').innerHTML =
    chip('lb') +
    MODES.map(
      (m) => `<button type="button" id="cm-${m.id}" data-m="${m.id}" aria-pressed="false">${m.t}</button>`,
    ).join('') +
    chip('rb');
  panel.addEventListener('click', (e) => {
    const t = e.target.closest('[data-m]'),
      a = e.target.closest('[data-a]');
    if (t) show(t.dataset.m);
    else if (e.target.closest('#ctlX')) close();
    else if (a) say(+a.dataset.a);
  });
  panel.addEventListener('pointerover', (e) => {
    const a = e.target.closest('[data-a]');
    if (a && e.pointerType === 'mouse') say(+a.dataset.a);
  });

  // While the panel is open the keyboard belongs to it, so trying a key does not reach the game behind
  addEventListener(
    'keydown',
    (e) => {
      if (
        !how.open ||
        !how.offsetParent ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.code === 'Tab' ||
        e.code === 'Enter'
      )
        return;
      e.stopImmediatePropagation();
      if (e.code === 'Escape') {
        e.preventDefault();
        close();
        return;
      }
      const k = /^Shift/.test(e.code)
          ? 'Shift'
          : byKey(cur(), e.code) >= 0
            ? e.code
            : { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' }[e.code] || e.code,
        i = byKey(cur(), k);
      if (i >= 0) {
        e.preventDefault();
        say(i);
      }
    },
    true,
  );
  addEventListener(
    'keyup',
    (e) => {
      if (how.open && how.offsetParent && e.code !== 'Tab' && e.code !== 'Enter') {
        e.stopImmediatePropagation();
        e.code === 'Space' && e.preventDefault();
      }
    },
    true,
  );

  const PADS = ['a', 'b', 'x', 'y', '', '', 'lt', 'rt', 'view', 'menu', 'l3', '', 'du', 'dd', 'dp', 'dp'];
  let was = [];
  function poll() {
    if (!how.open) return;
    let g = null;
    try {
      g = [...navigator.getGamepads()].find((p) => p && p.connected && p.buttons.length > 9);
    } catch {}
    if (g) {
      const on = g.buttons.map((b) => b.pressed || b.value > 0.4),
        hit = (i) => on[i] && !was[i];
      if (was.length) {
        if (hit(4)) step(-1);
        else if (hit(5)) step(1);
        let id =
          PADS.find((p, i) => p && on[i]) ||
          (Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > 0.5
            ? 'rs'
            : Math.hypot(g.axes[0] || 0, g.axes[1] || 0) > 0.5
              ? 'ls'
              : '');
        if (id !== hold) {
          hold = id;
          const i = id ? byPad(cur(), id) : -1;
          i >= 0 && say(i);
        }
      }
      was = on;
    }
    requestAnimationFrame(poll);
  }
  how.addEventListener('toggle', () => {
    if (how.open) {
      was = [];
      show(document.querySelector('.deck.titan') ? 'titan' : mode);
      requestAnimationFrame(poll);
    }
  });
  show(mode);

  // City pictures under the game pick that city on the start screen
  document.querySelectorAll('[data-city]').forEach((b) =>
    b.addEventListener('click', () => {
      const t = document.getElementById('ct-' + b.dataset.city);
      scrollTo({
        top: 0,
        behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
      });
      t && t.click();
    }),
  );
}
