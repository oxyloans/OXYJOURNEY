// Raw WebGL (no 3D library): small gold coins fall, pile up, rest, then glide into the bottom corners.
// World units are CSS pixels at z = 0, origin at the centre of the canvas.
import { useEffect, useRef } from "react";

const VERTEX = `
attribute vec3 position; attribute vec3 normal;
uniform mat4 model; uniform vec2 halfSize;
varying vec3 vNormal; varying vec3 vPosition;
void main() {
  vec4 p = model * vec4(position, 1.0);
  vNormal = mat3(model) * normal; vPosition = p.xyz;
  gl_Position = vec4(p.x / halfSize.x * 1400.0, p.y / halfSize.y * 1400.0, -p.z, 1400.0 - p.z);
}`;
const FRAGMENT = `
precision mediump float;
uniform float fade;
varying vec3 vNormal; varying vec3 vPosition;
void main() {
  vec3 n = normalize(vNormal);
  vec3 view = normalize(vec3(0.0, 0.0, 1400.0) - vPosition);
  vec3 r = reflect(-view, n);
  vec3 lamp = normalize(vec3(-0.4, 0.8, 0.6));
  vec3 light = mix(vec3(0.45, 0.26, 0.14), vec3(1.05, 0.95, 0.72), smoothstep(-0.7, 0.8, r.y));
  light += pow(max(dot(r, lamp), 0.0), 20.0) * 0.9;
  float rim = pow(1.0 - abs(dot(n, view)), 3.0);
  gl_FragColor = vec4((vec3(1.0, 0.74, 0.28) * light + rim * 0.25) * fade, fade);
}`;

type Point = [number, number]; // [radius, height]

// Spins a side profile around the vertical axis. A repeated point makes a crisp edge.
function lathe(profile: Point[], segments = 56, scallop = 0) {
  const normals = profile.map((p, i) => {
    let nr = 0, ny = 0;
    for (const [a, b] of [[profile[i - 1], p], [p, profile[i + 1]]]) {
      if (!a || !b) continue;
      const dr = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dr, dy);
      if (length) { nr -= dy / length; ny += dr / length; }
    }
    const length = Math.hypot(nr, ny) || 1;
    return [nr / length, ny / length];
  });
  const data: number[] = [], indices: number[] = [], row = profile.length;
  for (let s = 0; s <= segments; s++) {
    const a = (s / segments) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a);
    const wave = 1 + scallop * Math.abs(Math.sin(a * 12));
    profile.forEach(([r, y], i) => data.push(r * wave * c, y, r * wave * d, normals[i][0] * c, normals[i][1], normals[i][0] * d));
  }
  for (let s = 0; s < segments; s++) {
    for (let i = 0; i < row - 1; i++) {
      const a = s * row + i, b = a + row;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { data: new Float32Array(data), indices: new Uint16Array(indices) };
}

// A coin with a raised rim. A repeated point makes a crisp edge.
const COIN: Point[] = [[0, 0.09], [0.66, 0.09], [0.66, 0.09], [0.72, 0.16], [0.94, 0.16], [1, 0.1], [1, -0.1], [0.94, -0.16], [0.72, -0.16], [0.66, -0.09], [0.66, -0.09], [0, -0.09]];

// Timeline of one round, in seconds.
const COINS = 130;
const DROP_WINDOW = 7;  // coins start falling during this time
const SWEEP_AT = 12;    // the pile rests until here
const SWEEP_TIME = 3.5; // how long one coin takes to reach its corner
const ROUND = 17.5;     // then it starts again

// Column-major 4x4 helpers.
type M = number[];
const multiply = (a: M, b: M): M => a.map((_, i) => {
  const col = Math.floor(i / 4), row = i % 4;
  return a[row] * b[col * 4] + a[row + 4] * b[col * 4 + 1] + a[row + 8] * b[col * 4 + 2] + a[row + 12] * b[col * 4 + 3];
});
const chain = (...matrices: M[]) => matrices.reduce(multiply);
const move = (x: number, y: number, z = 0): M => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
const size = (s: number): M => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
const turnX = (a: number): M => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1];
const turnY = (a: number): M => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
const turnZ = (a: number): M => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

// Stable pseudo-random numbers so coins keep their place between frames.
const random = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };

type Coin = { x: number; floor: number; radius: number; start: number; fall: number; spin: number; delay: number };

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (t: number) => t * t * (3 - 2 * t);

// Decides where every coin lands, so that later coins rest on top of earlier ones.
function planPile(width: number, height: number): Coin[] {
  const gutter = Math.max(0, (width - 760) / 2);
  const coins = Array.from({ length: COINS }, (_, i) => {
    const radius = 7 + random(i + 13) * 4;
    // Most coins fall beside the writing column, so the text stays easy to read.
    const beside = gutter > 60 && i % 4 !== 0;
    const x = beside
      ? (i % 2 ? 1 : -1) * (width / 2 - 20 - random(i + 7) * gutter)
      : (random(i + 7) - 0.5) * (width - 60);
    const fromCorner = 1 - Math.abs(x) / (width / 2); // 0 at a side edge, 1 in the middle
    return { x, radius, floor: 0, start: random(i + 19) * DROP_WINDOW, fall: 1.7 + random(i + 11) * 0.9, spin: random(i + 5) * 6, delay: fromCorner * 1.6 };
  }).sort((a, b) => a.start + a.fall - (b.start + b.fall));

  coins.forEach((coin, i) => {
    let top = -height / 2 + coin.radius * 0.7;
    for (const below of coins.slice(0, i)) {
      if (Math.abs(below.x - coin.x) < coin.radius * 1.5) top = Math.max(top, below.floor + coin.radius * 0.36);
    }
    coin.floor = top;
  });
  return coins;
}

export default function GoldScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { antialias: true, alpha: true });
    if (!canvas || !gl) return; // the page works without the decoration

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const vertex = compile(gl.VERTEX_SHADER, VERTEX), fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram()!;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("Gold scene disabled:", gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment));
      return;
    }
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);

    const { data, indices } = lathe(COIN, 32);
    const vbo = gl.createBuffer(), ibo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position"), normal = gl.getAttribLocation(program, "normal");
    gl.enableVertexAttribArray(position);
    gl.enableVertexAttribArray(normal);
    gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);
    const uModel = gl.getUniformLocation(program, "model"), uHalf = gl.getUniformLocation(program, "halfSize"), uFade = gl.getUniformLocation(program, "fade");

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const born = performance.now();
    let coins: Coin[] = [], planned = "", frame = 0;

    const render = (time: number) => {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      if (planned !== `${width}x${height}`) { coins = planPile(width, height); planned = `${width}x${height}`; }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(uHalf, width / 2 || 1, height / 2 || 1);

      // With reduced motion, show the resting pile and nothing else.
      const now = still ? SWEEP_AT - 1 : (Math.max(0, time - born) / 1000) % ROUND;

      coins.forEach((coin, i) => {
        const age = now - coin.start;
        if (age < 0) return;
        const fallen = clamp(age / coin.fall);
        const airborne = 1 - fallen;
        const bounce = fallen === 1 ? Math.abs(Math.sin((age - coin.fall) * 11)) * 14 * Math.max(0, 1 - (age - coin.fall) * 2.2) : 0;
        const sweep = ease(clamp((now - SWEEP_AT - coin.delay) / SWEEP_TIME));
        if (sweep === 1) return; // it has disappeared into its corner

        const cornerX = Math.sign(coin.x || 1) * (width / 2 - 26), cornerY = -height / 2 + 14;
        const x = coin.x + (cornerX - coin.x) * sweep;
        const y = coin.floor + (height / 2 + 30 - coin.floor) * (1 - fallen * fallen) + bounce
          + (cornerY - coin.floor) * sweep + Math.sin(sweep * Math.PI) * 26; // a gentle arc on the way
        const tumble = airborne * (6 + coin.spin) + sweep * 5;
        const scale = coin.radius * (1 - sweep * sweep * 0.85);

        const model = chain(
          move(x, y, (i % 7) * 3),
          turnZ((random(i + 2) - 0.5) * 0.35 + tumble * 0.4),
          turnX(0.6 + tumble),          // lies flat, tipped so the face catches the light
          turnY(coin.spin + tumble),
          size(scale),
        );
        gl.uniformMatrix4fv(uModel, false, model);
        gl.uniform1f(uFade, 1 - clamp((sweep - 0.75) * 4));
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      });
      if (!still) frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);

    const observer = new ResizeObserver(() => { if (still) frame = requestAnimationFrame(render); });
    observer.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      gl.deleteBuffer(vbo);
      gl.deleteBuffer(ibo);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, []);

  return <canvas ref={canvasRef} className="ga-scene" aria-hidden="true" />;
}