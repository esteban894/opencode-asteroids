'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.points = POINTS[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estrella fugaz ────────────────────────────────────────────────────────────
const STAR_INTERVAL   = 10;    // segundos base entre apariciones
const STAR_DISPERSION = 0.2;   // variación del intervalo que se sortea por nivel: ±20 %
const STAR_WARNING    = 2;     // segundos de aviso antes de que aparezca
const STAR_RGB        = '255,221,51';  // dorado (componentes RGB)
const STAR_BLINK      = 2;     // segundos de vida restantes durante los que parpadea

// Por tamaño: pequeña, grande
const STAR_RADII     = [9, 16];
const STAR_SPEEDS    = [270, 240];   // velocidad base (±30)
const STAR_LIFETIMES = [4, 6];       // segundos antes de desaparecer sola
const STAR_POINTS    = [150, 300];   // puntos al destruirla
const STAR_TRAILS    = [26, 45];     // distancia del centro a la punta de la gota

class ShootingStar extends Asteroid {
  constructor(x, y, angle, small = false) {
    super(x, y, 1);
    this.small = small;
    const tier  = small ? 0 : 1;
    this.radius = STAR_RADII[tier];
    this.ttl    = STAR_LIFETIMES[tier];
    this.points = STAR_POINTS[tier];

    const speed = STAR_SPEEDS[tier] + rand(-30, 30);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;

    // Forma de gota: arco delantero irregular (como el de un asteroide) que se cierra en punta atrás
    const trail = STAR_TRAILS[tier];
    const span  = Math.acos(-this.radius / trail);   // abertura del arco para que los lados salgan tangentes
    const n     = randInt(7, 10);
    this.verts  = [];
    for (let i = 0; i < n; i++) {
      const a = -span + (2 * span) * i / (n - 1);
      const r = this.radius * rand(0.8, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    this.verts.push([-trail, 0]);
  }

  update(dt) {
    super.update(dt);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  split() {
    if (this.small) return [];
    // Las piezas siguen hacia delante y se abren en abanico, una a cada lado
    const heading = Math.atan2(this.vy, this.vx);
    const toRad   = deg => deg * Math.PI / 180;
    return [
      new ShootingStar(this.x, this.y, heading - toRad(rand(25, 45)), true),
      new ShootingStar(this.x, this.y, heading + toRad(rand(25, 45)), true),
    ];
  }

  draw() {
    // Parpadea cuando está por desaparecer
    if (this.ttl < STAR_BLINK && Math.floor(this.ttl * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.atan2(this.vy, this.vx));   // la gota apunta hacia el movimiento
    ctx.strokeStyle = `rgb(${STAR_RGB})`;       // solo el borde, como los asteroides
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Skins ─────────────────────────────────────────────────────────────────────
// Solo cambian la apariencia: la nave se comporta igual con todas.
// verts: polígono en coordenadas locales con la nariz hacia +x (mismo casco que la nave clásica)
// tail:  x donde nace la llama del propulsor
const SKINS = [
  { id: 'clasica',  name: 'CLÁSICA',  color: '#fff', tail: -8,
    verts: [[20, 0], [-12, -9], [-7, 0], [-12, 9]] },                       // triángulo con muesca
  { id: 'caza',     name: 'CAZA',     color: '#f45', tail: -12,
    verts: [[20, 0], [6, -4], [-2, -12], [-10, -12], [-6, -3], [-12, -3],
            [-12, 3], [-6, 3], [-10, 12], [-2, 12], [6, 4]] },              // alas barridas y cola doble
  { id: 'delta',    name: 'DELTA',    color: '#4f6', tail: -10,
    verts: [[20, 0], [-6, -13], [-10, -4], [-10, 4], [-6, 13]] },           // ala delta ancha
  { id: 'dardo',    name: 'DARDO',    color: '#58f', tail: -8,
    verts: [[20, 0], [-4, -4], [-12, -9], [-8, 0], [-12, 9], [-4, 4]] },    // aguja fina con aletas
  { id: 'estrella', name: 'ESTRELLA', color: '#f6f', tail: -7,
    verts: starVerts(16, 6.5) },                                            // 5 puntas, una hacia delante
];
const SKIN_KEY   = 'asteroids-skin';   // clave en localStorage
const SKIN_TOAST = 1.5;                 // segundos que se muestra el nombre al cambiar de skin
let skinIndex    = loadSkinIndex();     // skin elegida (índice en SKINS)

// Estrella de 5 puntas con una punta hacia delante
function starVerts(outer, inner) {
  const verts = [];
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const r = i % 2 === 0 ? outer : inner;
    verts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return verts;
}

// Traza un polígono (sin pintarlo); `scale` permite dibujar versiones reducidas
function tracePoly(verts, scale = 1) {
  ctx.beginPath();
  ctx.moveTo(verts[0][0] * scale, verts[0][1] * scale);
  for (let i = 1; i < verts.length; i++)
    ctx.lineTo(verts[i][0] * scale, verts[i][1] * scale);
  ctx.closePath();
}

function loadSkinIndex() {
  try {
    const i = SKINS.findIndex(s => s.id === localStorage.getItem(SKIN_KEY));
    if (i >= 0) return i;
  } catch (e) {
    // Sin almacenamiento disponible (p. ej. file:// en algunos navegadores): se usa la primera
  }
  return 0;
}

function saveSkin() {
  try {
    localStorage.setItem(SKIN_KEY, SKINS[skinIndex].id);
  } catch (e) {
    // Si no se puede guardar, la elección solo dura esta sesión
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() {
    // Los timers de power-ups no van en reset(): el efecto se conserva al pasar de nivel
    this.speedTimer  = 0;
    this.tripleTimer = 0;
    this.shieldTimer = 0;
    this.reset();
  }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedTimer    > 0) this.speedTimer    -= dt;
    if (this.tripleTimer   > 0) this.tripleTimer   -= dt;
    if (this.shieldTimer   > 0) this.shieldTimer   -= dt;

    const ROT   = 3.5;   // rad/s
    const THRUST = 260 * (this.speedTimer > 0 ? SPEED_MULT : 1);  // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    // Disparo triple: abanico de tres balas centrado en la nariz
    if (this.tripleTimer > 0)
      return [-1, 0, 1].map(i => new Bullet(ox, oy, this.angle + i * TRIPLE_ANGLE));

    return [new Bullet(ox, oy, this.angle)];
  }

  applySpeed() {
    this.speedTimer = SPEED_DURATION;
  }

  applyTripleShot() {
    this.tripleTimer = TRIPLE_DURATION;
  }

  applyShield() {
    this.shieldTimer = SHIELD_DURATION;
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = SKINS[skinIndex];
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = this.speedTimer  > 0 ? SPEED_COLOR
                    : this.tripleTimer > 0 ? TRIPLE_COLOR
                    : skin.color;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    // Silueta de la skin elegida
    tracePoly(skin.verts);
    ctx.stroke();

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(skin.tail, -4);
      ctx.lineTo(skin.tail - rand(6, 14), 0);
      ctx.lineTo(skin.tail,  4);
      ctx.strokeStyle = 'rgba(255, 130, 0, 0.85)';
      ctx.stroke();
    }

    // Burbuja del escudo
    if (this.shieldTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, SHIELD_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle   = SHIELD_COLOR;
      ctx.globalAlpha = 0.1;
      ctx.fill();
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = SHIELD_COLOR;
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── PowerUps (Velocidad, Disparo triple) ──────────────────────────────────────
const SPEED_DURATION  = 5;     // segundos que dura el efecto
const SPEED_MULT      = 2;     // multiplicador del empuje
const SPEED_COLOR     = '#3cf'; // color del power-up y de la nave acelerada
const TRIPLE_DURATION = 5;     // segundos que dura el efecto
const TRIPLE_ANGLE    = 12 * Math.PI / 180;  // desvío de cada bala exterior respecto a la nariz
const TRIPLE_COLOR    = '#f6f'; // color del power-up y de la nave con disparo triple
const DROP_CHANCE     = 0.1;   // probabilidad de que un asteroide suelte un power-up

class PowerUp {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(20, 40);
    this.vx     = Math.cos(angle) * speed;
    this.vy     = Math.sin(angle) * speed;
    this.radius = 12;
    this.color  = SPEED_COLOR;
    this.ttl    = 10;     // segundos antes de desaparecer si no se recoge
    this.dead   = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Parpadea cuando está por desaparecer
    if (this.ttl < 3 && Math.floor(this.ttl * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.strokeStyle = this.color;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    this.drawIcon();
    ctx.restore();
  }

  // Figura del power-up, dibujada con el origen en su centro
  drawIcon() {
    // Rayo
    ctx.beginPath();
    ctx.moveTo(  4, -11);
    ctx.lineTo( -6,   1);
    ctx.lineTo( -1,   1);
    ctx.lineTo( -4,  11);
    ctx.lineTo(  6,  -1);
    ctx.lineTo(  1,  -1);
    ctx.closePath();
    ctx.stroke();
  }
}

// Power-up que activa el disparo triple
class TriplePowerUp extends PowerUp {
  constructor(x, y) {
    super(x, y);
    this.color = TRIPLE_COLOR;
  }

  drawIcon() {
    // Abanico de tres líneas (más abierto que el disparo real, para que se lea)
    const SPREAD = 25 * Math.PI / 180;
    for (const i of [-1, 0, 1]) {
      const a = -Math.PI / 2 + i * SPREAD;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(Math.cos(a) * 18, 10 + Math.sin(a) * 18);
      ctx.stroke();
    }
  }
}

// ── Escudo ────────────────────────────────────────────────────────────────────
const SHIELD_DURATION = 6;      // segundos que dura el efecto
const SHIELD_COLOR    = '#3f6'; // color del power-up y de la burbuja
const SHIELD_RADIUS   = 28;     // radio de la burbuja: destruye lo que llega a tocarla

// Power-up que activa el escudo
class ShieldPowerUp extends PowerUp {
  constructor(x, y) {
    super(x, y);
    this.color = SHIELD_COLOR;
  }

  drawIcon() {
    // Blasón: parte superior recta que se cierra en punta abajo
    ctx.beginPath();
    ctx.moveTo(-9, -11);
    ctx.lineTo( 9, -11);
    ctx.lineTo( 9,  -1);
    ctx.lineTo( 0,  11);
    ctx.lineTo(-9,  -1);
    ctx.closePath();
    ctx.stroke();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerups;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let starTimer;     // segundos hasta la próxima estrella fugaz
let starInterval;  // intervalo sorteado para el nivel actual
let pendingStar;   // aviso previo: { x, y, angle } de entrada de la próxima estrella
let skinToast = 0; // segundos restantes del aviso con el nombre de la skin recién elegida

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function resetStarTimer() {
  // El intervalo se sortea una vez por nivel: base ± dispersión
  starInterval = STAR_INTERVAL * rand(1 - STAR_DISPERSION, 1 + STAR_DISPERSION);
  starTimer    = starInterval;
  pendingStar  = null;
}

function warnShootingStar() {
  // Entra por un borde al azar, dirigida hacia dentro de la pantalla (±45°)
  const edge  = randInt(0, 3);   // 0: arriba · 1: derecha · 2: abajo · 3: izquierda
  const angle = (edge + 1) * Math.PI / 2 + rand(-Math.PI / 4, Math.PI / 4);
  const along = rand(0, edge % 2 === 0 ? W : H);   // posición a lo largo del borde
  pendingStar = {
    x: edge === 1 ? W : edge === 3 ? 0 : along,
    y: edge === 0 ? 0 : edge === 2 ? H : along,
    angle,
  };
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerups  = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  spawnAsteroids(4);
  resetStarTimer();
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  ship.reset();
  spawnAsteroids(3 + level);
  resetStarTimer();
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

// Destruye un asteroide o estrella fugaz: puntos, explosión, fragmentos y posible power-up
function destroyAsteroid(a, fragments) {
  a.dead = true;
  score += a.points;
  explode(a.x, a.y, a.size * 5);
  fragments.push(...a.split());
  // Como mucho uno de cada tipo en pantalla: se sortea entre los que faltan
  const missing = [PowerUp, TriplePowerUp, ShieldPowerUp]
    .filter(Kind => !powerups.some(p => p.constructor === Kind));
  if (missing.length > 0 && Math.random() < DROP_CHANCE) {
    const Kind = missing[randInt(0, missing.length - 1)];
    powerups.push(new Kind(a.x, a.y));
  }
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  ship.speedTimer  = 0;  // Al morir se cancelan los efectos de los power-ups
  ship.tripleTimer = 0;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  // Cambiar de skin: disponible en cualquier estado
  if (skinToast > 0) skinToast -= dt;
  if (pressed('KeyC')) {
    skinIndex = (skinIndex + 1) % SKINS.length;
    skinToast = SKIN_TOAST;
    saveSkin();
  }

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    asteroids = asteroids.filter(a => !a.dead);
    powerups.forEach(p => p.update(dt));
    powerups = powerups.filter(p => !p.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerups.forEach(p => p.update(dt));

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  powerups  = powerups.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        destroyAsteroid(a, newAsteroids);
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Nave vs asteroide: el escudo destruye lo que toca la burbuja; sin escudo, la nave explota
  const reach     = ship.shieldTimer > 0 ? SHIELD_RADIUS : ship.radius;
  const fragments = [];
  for (const a of asteroids) {
    if (dist(ship, a) < reach + a.radius * 0.82) {
      if (ship.shieldTimer > 0) destroyAsteroid(a, fragments);
      else if (ship.invincible <= 0) killShip();
      break;
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(fragments);

  // Nave vs power-up
  for (const p of powerups) {
    if (dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p instanceof ShieldPowerUp)      ship.applyShield();
      else if (p instanceof TriplePowerUp) ship.applyTripleShot();
      else                                 ship.applySpeed();
    }
  }
  powerups = powerups.filter(p => !p.dead);

  // Estrella fugaz: aviso previo y aparición periódica
  starTimer -= dt;
  if (starTimer <= STAR_WARNING && !pendingStar) warnShootingStar();
  if (starTimer <= 0) {
    asteroids.push(new ShootingStar(pendingStar.x, pendingStar.y, pendingStar.angle));
    pendingStar = null;
    starTimer   = starInterval;
  }

  // Nivel completado (las estrellas fugaces no lo bloquean)
  if (asteroids.every(a => a instanceof ShootingStar)) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const skin = SKINS[skinIndex];   // misma silueta que la nave, a media escala
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = skin.color;
  ctx.lineWidth   = 1.2;
  ctx.lineJoin    = 'round';
  tracePoly(skin.verts, 0.5);
  ctx.stroke();
  ctx.restore();
}

// Barra de tiempo restante de un power-up; row indica la fila (0, 1, ...) para apilar varios
function drawEffectBar(label, color, timer, duration, row) {
  const BW = 80, BH = 4;
  const bx = W / 2 - BW / 2, by = 50 + row * 28;

  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.font      = '12px monospace';
  ctx.fillText(label, W / 2, 45 + row * 28);

  // Pista tenue + parte que queda
  ctx.globalAlpha = 0.25;
  ctx.fillRect(bx, by, BW, BH);
  ctx.globalAlpha = 1;
  ctx.fillRect(bx, by, BW * timer / duration, BH);
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  // Tiempo restante de los power-ups activos (se apilan hacia abajo)
  let row = 0;
  if (ship.speedTimer  > 0) drawEffectBar('VELOCIDAD',      SPEED_COLOR,  ship.speedTimer,  SPEED_DURATION,  row++);
  if (ship.tripleTimer > 0) drawEffectBar('DISPARO TRIPLE', TRIPLE_COLOR, ship.tripleTimer, TRIPLE_DURATION, row++);
  if (ship.shieldTimer > 0) drawEffectBar('ESCUDO',         SHIELD_COLOR, ship.shieldTimer, SHIELD_DURATION, row++);
}

function drawStarWarning() {
  // Parpadea para llamar la atención
  if (Math.floor(starTimer * 8) % 2 === 0) return;

  // Flecha en el punto de entrada, apuntando hacia dentro
  const { x, y, angle } = pendingStar;
  ctx.save();
  ctx.translate(x + Math.cos(angle) * 22, y + Math.sin(angle) * 22);
  ctx.rotate(angle);
  ctx.strokeStyle = `rgb(${STAR_RGB})`;
  ctx.lineWidth   = 2;
  ctx.lineJoin    = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -9);
  ctx.lineTo( 5,  0);
  ctx.lineTo(-6,  9);
  ctx.stroke();
  ctx.restore();

  // Texto bajo el HUD
  ctx.save();
  ctx.fillStyle = `rgb(${STAR_RGB})`;
  ctx.font      = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('¡ESTRELLA FUGAZ!', W / 2, 132);
  ctx.restore();
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  powerups.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  // Aviso previo de la estrella fugaz
  if (state === 'playing' && pendingStar) drawStarWarning();

  drawHUD();

  // Nombre de la skin recién elegida (se desvanece al final)
  if (skinToast > 0) {
    const skin = SKINS[skinIndex];
    ctx.save();
    ctx.globalAlpha = Math.min(1, skinToast / 0.5);
    ctx.fillStyle   = skin.color;
    ctx.font        = 'bold 14px monospace';
    ctx.textAlign   = 'center';
    ctx.fillText(`NAVE: ${skin.name}`, W / 2, H - 16);
    ctx.restore();
  }

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR   —   C: CAMBIAR NAVE`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
