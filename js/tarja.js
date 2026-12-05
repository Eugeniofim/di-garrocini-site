// Logo da Tarja Verde em movimento: raízes que balançam, o nome que vai e volta desfocando, a boca que fala.
const VERT = `attribute vec2 p; varying vec2 vUv;
void main(){ vUv = vec2(p.x*.5+.5, 1.-(p.y*.5+.5)); gl_Position = vec4(p,0.,1.); }`;

const FRAG = `precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uT, uOpen, uWide, uSway, uBlurH, uBlur, uRes;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x), mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec2(7.1,3.7); a*=.5; } return s; }
// serigrafia: as cores saem levemente desalinhadas
vec3 tex(vec2 uv){
  vec2 o = vec2(0.0013, 0.0007) * (1.0 + 0.6*sin(uT*.7));
  uv = clamp(uv, 0.002, 0.998);
  return vec3(texture2D(uTex, uv+o).r, texture2D(uTex, uv).g, texture2D(uTex, uv-o).b);
}
void main(){
  vec2 uv = vUv;
  vec2 c = uv - 0.5;
  float r = length(c);
  vec2 fc = (uv - vec2(0.5,0.45)) / vec2(0.15,0.19);
  float face = 1.0 - smoothstep(0.85, 1.35, length(fc));
  float ring = 1.0 - smoothstep(0.405, 0.455, r);
  float tm = smoothstep(.07,.11,uv.x)*(1.-smoothstep(.89,.93,uv.x))*smoothstep(.585,.615,uv.y)*(1.-smoothstep(.80,.835,uv.y));
  float w = (1.0-face) * ring * (1.0 - 0.9*tm);

  // raízes e galhos balançando
  vec2 q = uv*vec2(3.0,3.5);
  float n1 = fbm(q + vec2(uT*.22, uT*.10));
  float n2 = fbm(q*1.7 + vec2(-uT*.18, 3.1 + uT*.14));
  vec2 d = vec2(n1-.5, n2-.5) * 0.022;
  d.x += sin(uT*.9 + uv.y*7.0 + n1*4.0) * 0.0045;
  d.y += cos(uT*.7 + uv.x*6.0) * 0.0030;
  uv += d * w;

  // o nome vai para os lados
  uv.x -= uSway * tm;

  // boca
  vec2 mc = vec2(0.498, 0.482);
  vec2 m = (uv - mc) / vec2(0.060*uWide, 0.026);
  float mm = 1.0 - smoothstep(0.7, 1.35, length(m));
  float g = uOpen * 0.030;
  float top = mc.y - g*0.35*mm, bot = mc.y + g*0.65*mm;
  float inGap = 0.0;
  if (uv.y < top) uv.y += g*0.35*mm;
  else if (uv.y > bot) uv.y -= g*0.65*mm;
  else inGap = 1.0;

  // amostra, com desfoque só no nome
  float br = uBlur*tm, bh = uBlurH*tm;
  vec3 col;
  if (br + bh > 0.0004) {
    vec3 acc = tex(uv)*2.0; float tot = 2.0;
    for (int i=0;i<9;i++){ float f = float(i)/8.0 - 0.5; acc += tex(uv + vec2(f*bh*2.0, 0.0)); tot += 1.0; }
    for (int k=0;k<8;k++){ float a = float(k)*0.785398; acc += tex(uv + vec2(cos(a), sin(a))*br); tot += 1.0; }
    col = acc/tot;
  } else col = tex(uv);

  // dentro da boca
  float inside = inGap * smoothstep(0.02, 0.5, mm) * smoothstep(0.02, 0.3, uOpen);
  float yy = clamp((uv.y - top) / max(bot - top, 0.0001), 0.0, 1.0);
  vec3 interior = mix(vec3(0.07,0.02,0.015), vec3(0.34,0.07,0.06), smoothstep(0.35, 1.0, yy));
  col = mix(col, interior, inside);

  // lua que respira e brilho que passeia pelas raízes
  vec2 mp = (uv - vec2(0.5,0.14)) / 0.11;
  col += vec3(1.0,.62,.15) * exp(-dot(mp,mp)*.9) * (0.10 + 0.08*sin(uT*.8));
  float lum = dot(col, vec3(.3,.59,.11));
  float sh = smoothstep(.45,.78, lum) * (0.5+0.5*sin(uT*1.4 + fbm(uv*5.0)*8.0));
  col += vec3(1.,.55,.18) * sh * 0.22 * w;
  col += (h21(floor(vUv*uRes*.55) + floor(uT*14.0)) - .5) * 0.07;
  gl_FragColor = vec4(col, 1.0);
}`;

// sílabas de "Di Garrocini e Tarja Verde": forma da boca (abertura, largura) e a palavra a que pertencem
const SIL = [
  ['i', .38, 1.25, 0], ['a', .90, 1.0, 1], ['o', .62, .62, 1], ['i', .32, 1.3, 1], ['i', .30, 1.3, 1],
  ['e', .52, 1.1, 2], ['a', .90, 1.0, 3], ['a', .62, 1.0, 3], ['e', .58, 1.1, 4], ['e', .46, 1.15, 4],
];
const SIL_D = 0.27;
function linhaDoTempo() {
  const out = []; let t = 0;
  SIL.forEach((s, i) => { out.push({ t0: t, d: SIL_D, open: s[1], wide: s[2], w: s[3] }); const prox = SIL[i + 1]; t += SIL_D + (prox && prox[3] !== s[3] ? 0.14 : 0.02); });
  return { sil: out, fim: t };
}

export function iniciarTarja(raiz, { reduzir = false } = {}) {
  const cv = raiz.querySelector('canvas'), img = raiz.querySelector('img'), palavras = [...raiz.querySelectorAll('[data-w]')];
  const gl = !reduzir && cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { raiz.classList.add('sem-gl'); return; }
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let prog;
  try { prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); }
  catch (e) { console.warn('Tarja: shader falhou', e); raiz.classList.add('sem-gl'); return; }
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['uTex', 'uT', 'uOpen', 'uWide', 'uSway', 'uBlurH', 'uBlur', 'uRes'].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));

  const tex = gl.createTexture();
  let pronta = false;
  const carrega = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    pronta = true; raiz.classList.add('gl-ok');
  };
  img.decode ? img.decode().then(carrega).catch(carrega) : (img.complete ? carrega() : (img.onload = carrega));

  const fala = linhaDoTempo();
  const FIXO = new URLSearchParams(location.search).has('tarja') ? +new URLSearchParams(location.search).get('tarja') : null;   // teste: congela o logo num instante do ciclo
  const CICLO = 14, T_FALA = 1.2;
  let manual = -1, aberta = 0, larga = 1, t0 = performance.now() / 1000, ativo = false, raf = 0, ultPalavra = -2, ultPalavraT = 0;

  const dimensiona = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.min(1254, Math.round(cv.clientWidth * dpr));
    if (w > 0 && cv.width !== w) { cv.width = cv.height = w; gl.viewport(0, 0, w, w); }
  };

  function quadro(agora) {
    raf = requestAnimationFrame(quadro);
    if (!pronta) return;
    dimensiona();
    const t = FIXO !== null ? FIXO : agora / 1000 - t0, c = t % CICLO;
    // boca
    let ts = manual >= 0 ? t - manual : c - T_FALA;
    if (manual >= 0 && ts > fala.fim + 0.3) manual = -1;
    let alvoAb = 0, alvoLg = 1, palavra = -1;
    if (ts >= 0 && ts <= fala.fim) for (const s of fala.sil) {
      if (ts >= s.t0 && ts < s.t0 + s.d) { const x = (ts - s.t0) / s.d; alvoAb = Math.pow(Math.sin(Math.PI * x), 0.7) * s.open; alvoLg = s.wide; palavra = s.w; }
      else if (ts >= s.t0 && ts - s.t0 < s.d + 0.12) palavra = s.w;
    }
    const k = 1 - Math.exp(-22 * 0.016);
    aberta += (alvoAb - aberta) * k; larga += (alvoLg - larga) * k;
    if (palavra !== ultPalavra) { palavras.forEach((p, i) => p.classList.toggle('on', i === palavra)); ultPalavra = palavra; }
    // o nome: esquerda, direita, desfoca, volta
    let sway = 0, blurH = 0, blur = 0;
    if (c >= 7.2 && c < 9.8) {
      const u = (c - 7.2) / 2.6, env = Math.pow(Math.sin(Math.PI * u), 0.6);
      sway = Math.sin(u * 2 * Math.PI) * 0.06 * env;
      blurH = Math.min(0.02, Math.abs(Math.cos(u * 2 * Math.PI) * 2 * Math.PI * 0.05 / 2.6 * env) * 0.085);
    } else if (c >= 9.8 && c < 11.8) {
      blur = Math.pow(Math.sin(Math.PI * (c - 9.8) / 2), 1.3) * 0.022;
    }
    gl.uniform1i(U.uTex, 0); gl.uniform1f(U.uT, t); gl.uniform1f(U.uOpen, aberta); gl.uniform1f(U.uWide, larga);
    gl.uniform1f(U.uSway, sway); gl.uniform1f(U.uBlurH, blurH); gl.uniform1f(U.uBlur, blur); gl.uniform1f(U.uRes, cv.width);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !ativo) { ativo = true; raf = requestAnimationFrame(quadro); }
    else if (!e.isIntersecting && ativo) { ativo = false; cancelAnimationFrame(raf); }
  }, { rootMargin: '120px' }).observe(raiz);
  raiz.addEventListener('click', () => { manual = performance.now() / 1000 - t0; });
  raiz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); manual = performance.now() / 1000 - t0; } });
}
