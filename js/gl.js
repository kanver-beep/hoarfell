'use strict';
// WebGL2 renderer: vector shapes with 4x MSAA into an HDR buffer, then bloom, sun shafts and grading.

// Geo collects triangles. It is used both for baked scenery and for everything redrawn each frame.
class Geo {
  constructor(cap = 4096) {
    this.a = new Float32Array(cap * 8); this.n = 0;
    this.tint = null; this.al = 1;
    this.sb = 0; this.sh = 1; this.sa = 0; // sway: base y, height, amount
    this.at();
  }
  at(x = 0, y = 0, sx = 1, sy = sx, rot = 0) {
    this.tx = x; this.ty = y; this.sx = sx; this.sy = sy; this.cr = Math.cos(rot); this.sr = Math.sin(rot); return this;
  }
  sway(base, h, amt) { this.sb = base; this.sh = h; this.sa = amt; return this; }
  v(x, y, c, sw) {
    let i = this.n * 8;
    if (i + 8 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
    const a = this.a, X = x * this.sx, Y = y * this.sy, t = this.tint || c;
    const py = X * this.sr + Y * this.cr + this.ty;
    a[i] = X * this.cr - Y * this.sr + this.tx; a[i + 1] = py;
    a[i + 2] = t[0]; a[i + 3] = t[1]; a[i + 4] = t[2];
    a[i + 5] = (c[3] ?? 1) * this.al; a[i + 6] = this.tint ? t[4] : c[4] || 0;
    a[i + 7] = sw !== undefined ? sw : this.sa ? Math.max(0, (this.sb - py) / this.sh) ** 1.6 * this.sa : 0;
    this.n++;
  }
  tri(x0, y0, x1, y1, x2, y2, c, c1 = c, c2 = c) { this.v(x0, y0, c); this.v(x1, y1, c1); this.v(x2, y2, c2); }
  quad(x0, y0, x1, y1, x2, y2, x3, y3, c, c1 = c, c2 = c, c3 = c) {
    this.v(x0, y0, c); this.v(x1, y1, c1); this.v(x2, y2, c2);
    this.v(x0, y0, c); this.v(x2, y2, c2); this.v(x3, y3, c3);
  }
  rect(x, y, w, h, c, c2 = c) { this.quad(x, y, x + w, y, x + w, y + h, x, y + h, c, c, c2, c2); }
  fan(p, c, c2 = c) {
    let cx = 0, cy = 0; const n = p.length / 2;
    for (let i = 0; i < n; i++) { cx += p[i * 2]; cy += p[i * 2 + 1]; }
    cx /= n; cy /= n;
    for (let i = 0; i < n; i++) { const k = (i + 1) % n; this.tri(cx, cy, p[i * 2], p[i * 2 + 1], p[k * 2], p[k * 2 + 1], c, c2, c2); }
  }
  // Closed smooth shape through the given points.
  blob(p, c, seg = 4, c2 = c) {
    const n = p.length / 2, o = [];
    for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n * 2, b = i * 2, d = (i + 1) % n * 2, e = (i + 2) % n * 2;
      for (let k = 0; k < seg; k++) {
        const t = k / seg, t2 = t * t, t3 = t2 * t;
        const q0 = -.5 * t3 + t2 - .5 * t, q1 = 1.5 * t3 - 2.5 * t2 + 1, q2 = -1.5 * t3 + 2 * t2 + .5 * t, q3 = .5 * t3 - .5 * t2;
        o.push(p[a] * q0 + p[b] * q1 + p[d] * q2 + p[e] * q3, p[a + 1] * q0 + p[b + 1] * q1 + p[d + 1] * q2 + p[e + 1] * q3);
      }
    }
    this.fan(o, c, c2);
  }
  disc(x, y, r, c, ry = r, c2 = c) {
    const n = clamp(8 + r * .7 | 0, 10, 40);
    let px = x + r, py = y;
    for (let i = 1; i <= n; i++) {
      const a = i / n * TAU, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * ry;
      this.tri(x, y, px, py, nx, ny, c, c2, c2); px = nx; py = ny;
    }
  }
  // Ellipse given by two half-axis vectors.
  oval(x, y, ax, ay, bx, by, c, n = 20) {
    let px = x + ax, py = y + ay;
    for (let i = 1; i <= n; i++) {
      const t = i / n * TAU, k = Math.cos(t), s = Math.sin(t), nx = x + ax * k + bx * s, ny = y + ay * k + by * s;
      this.tri(x, y, px, py, nx, ny, c); px = nx; py = ny;
    }
  }
  ring(x, y, r0, r1, c0, c1 = c0, sq = 1, n = clamp(r1 * .5 | 0, 36, 128)) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, b = (i + 1) / n * TAU, ca = Math.cos(a), sa = Math.sin(a) * sq, cb = Math.cos(b), sb = Math.sin(b) * sq;
      this.quad(x + ca * r0, y + sa * r0, x + cb * r0, y + sb * r0, x + cb * r1, y + sb * r1, x + ca * r1, y + sa * r1, c0, c0, c1, c1);
    }
  }
  // Tapered limb with round ends.
  limb(x0, y0, x1, y1, w0, w1, c, c1 = c) {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1e-4, nx = -dy / d, ny = dx / d;
    this.quad(x0 + nx * w0, y0 + ny * w0, x1 + nx * w1, y1 + ny * w1, x1 - nx * w1, y1 - ny * w1, x0 - nx * w0, y0 - ny * w0, c, c1, c1, c);
    const a = Math.atan2(ny, nx);
    for (let k = 0; k < 2; k++) {
      const x = k ? x1 : x0, y = k ? y1 : y0, w = k ? w1 : w0, cc = k ? c1 : c, s = k ? a - Math.PI : a;
      let px = x + Math.cos(s) * w, py = y + Math.sin(s) * w;
      for (let i = 1; i <= 6; i++) {
        const t = s + i / 6 * Math.PI, qx = x + Math.cos(t) * w, qy = y + Math.sin(t) * w;
        this.tri(x, y, px, py, qx, qy, cc); px = qx; py = qy;
      }
    }
  }
  line(x0, y0, x1, y1, w, c, c1 = c, w1 = w) {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1e-4, nx = -dy / d, ny = dx / d;
    this.quad(x0 + nx * w, y0 + ny * w, x1 + nx * w1, y1 + ny * w1, x1 - nx * w1, y1 - ny * w1, x0 - nx * w, y0 - ny * w, c, c1, c1, c);
  }
  // Strip along points [x,y,...] with a width and a colour for every node.
  ribbon(p, wf, cf) {
    const n = p.length / 2; let ox, oy, ox2, oy2, oc;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 2, b = Math.min(n - 1, i + 1) * 2;
      let dx = p[b] - p[a], dy = p[b + 1] - p[a + 1]; const d = Math.hypot(dx, dy) || 1e-4; dx /= d; dy /= d;
      const w = wf(i / (n - 1), i), c = cf(i / (n - 1), dx, dy, i), x = p[i * 2], y = p[i * 2 + 1];
      const ax = x - dy * w, ay = y + dx * w, bx = x + dy * w, by = y - dx * w;
      if (i) this.quad(ox, oy, ax, ay, bx, by, ox2, oy2, oc, c, c, oc);
      ox = ax; oy = ay; ox2 = bx; oy2 = by; oc = c;
    }
  }
}

const R = (() => {
  const cv = $('gl');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  const FMT = hdr ? gl.RGBA16F : gl.RGBA8, TYPE = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  let samples = 0;
  try { const s = gl.getInternalformatParameter(gl.RENDERBUFFER, FMT, gl.SAMPLES); samples = s && s.length ? Math.min(4, s[0]) : 0; } catch (e) { samples = 0; }

  const HEAD = `#version 300 es
precision highp float; precision highp int;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ih(vec2 p){uvec2 q=uvec2(ivec2(p));uint h=q.x*374761393u+q.y*668265263u;h=(h^(h>>13u))*1274126177u;h^=h>>16u;return float(h&0xffffffu)/16777215.;}
float vn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(ih(i),ih(i+vec2(1,0)),u.x),mix(ih(i+vec2(0,1)),ih(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
  const SCENE = `
uniform vec2 uRes; uniform float uT; uniform vec3 uHaze,uHazeS; uniform vec4 uSunP; uniform vec4 uFog;
uniform int uLN; uniform vec4 uL[8]; uniform vec3 uLC[8];
vec3 lights(vec2 w){vec3 s=vec3(0);for(int i=0;i<8;i++){if(i>=uLN)break;float f=max(0.,1.-distance(w,uL[i].xy)/uL[i].z);s+=uLC[i]*uL[i].w*f*f;}return s;}
vec3 haze(){vec2 d=(gl_FragCoord.xy-uSunP.xy)/uRes.y;return mix(uHaze,uHazeS,uSunP.z*exp(-dot(d,d)*15.));}
float fogAt(float y){return mix(uFog.x,uFog.w,smoothstep(uFog.y,uFog.z,y));}
`;
  const QUAD = `#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;

  const SRC = {
    sky: [QUAD, HEAD + `
in vec2 uv; out vec4 o; uniform vec2 uRes; uniform float uT,uHz,uStars,uAur,uCloud; uniform vec3 uTop,uMid,uLow,uHor,uSunC,uMoonC;
uniform vec4 uSun,uMoon; uniform vec2 uPan;
vec3 aurora(vec2 p){vec3 s=vec3(0);
 for(int i=0;i<3;i++){float k=float(i);
  float b=.70+.075*k+.045*sin(p.x*1.7+uT*.06+k*2.)+.09*(vn(vec2(p.x*1.4+k*7.,uT*.05))-.5);
  float y=p.y-b;
  float ray=.4+.6*vn(vec2(p.x*26.+k*31.+2.5*sin(p.x*3.+uT*.12),uT*.22));
  float band=smoothstep(-.012,.02,y)*exp(-max(y,0.)*(6.5+k*2.));
  float env=smoothstep(.25,.8,vn(vec2(p.x*1.1-uT*.03+k*4.,k)));
  s+=mix(vec3(.16,.92,.66),vec3(.46,.34,.98),clamp(y*5.5,0.,1.))*band*ray*env;}
 return s;}
void main(){
 float asp=uRes.x/uRes.y; vec2 p=vec2(uv.x*asp,uv.y); float h=(uv.y-uHz)/(1.-uHz);
 vec3 c=mix(uHor,uLow,smoothstep(.0,.30,h)); c=mix(c,uMid,smoothstep(.18,.62,h)); c=mix(c,uTop,smoothstep(.5,1.12,h));
 if(uStars>.01){
  for(int i=0;i<2;i++){float k=float(i); vec2 q=(p+uPan*.02)*(34.+k*26.); vec2 id=floor(q); float r=h21(id+k*17.);
   vec2 off=vec2(h21(id+3.1),h21(id+9.7))*.7+.15; float d=length(fract(q)-off);
   float sz=mix(.028,.085,pow(h21(id+5.5),8.))*(1.+k*.5);
   float tw=.65+.35*sin(uT*(1.+r*3.)+r*50.);
   c+=step(.72,r)*smoothstep(sz,sz*.2,d)*tw*uStars*smoothstep(.05,.5,h)*mix(vec3(1.,.86,.72),vec3(.8,.9,1.),h21(id+1.3))*(.45+.8*pow(h21(id+5.5),4.));}
 }
 if(uAur>.01)c+=aurora(vec2(p.x+uPan.x*.05,uv.y))*uAur;
 vec2 sp=vec2(uSun.x*asp,uSun.y); float d=length(p-sp);
 vec2 cq=vec2(p.x*1.1+uPan.x*.06+uT*.004,uv.y*7.); float cl=fbm(cq+fbm(cq*.7+3.)*1.3); cl=smoothstep(.50,.86,cl)*smoothstep(.12,.45,h)*(1.-smoothstep(.8,1.2,h));
 c=mix(c,mix(uLow,uSunC,.35*exp(-d*2.2)*uSun.w+.1),cl*uCloud);
 c+=uSunC*uSun.w*(.17*exp(-d*3.2)+.26*exp(-d*9.));
 c=mix(c,uSunC*1.22,smoothstep(uSun.z,uSun.z-.0035,d)*clamp(uSun.w,0.,1.));
 vec2 mp=vec2(uMoon.x*asp,uMoon.y); float m=length(p-mp);
 c+=uMoonC*uMoon.w*(.16*exp(-m*4.5)+.20*exp(-m*15.));
 float md=smoothstep(uMoon.z,uMoon.z-.003,m); float mar=.86+.22*fbm((p-mp)*38.+4.);
 c=mix(c,uMoonC*1.12*mar,md*uMoon.w);
 c+=(h21(gl_FragCoord.xy+fract(uT))-.5)/160.;
 o=vec4(c,1);
}`],
    mesh: [`#version 300 es
precision highp float;
layout(location=0) in vec2 p; layout(location=1) in vec4 c; layout(location=2) in vec2 k;
uniform vec4 uView; uniform float uT,uWind; out vec4 vC; out float vE; out vec2 vW;
void main(){vec2 q=p; q.x+=k.y*uWind*(sin(uT*1.15+p.x*.011)+.45*sin(uT*2.7+p.x*.043)+.35); vC=c; vE=k.x; vW=q; gl_Position=vec4((q+uView.xy)*uView.zw,0,1);}`,
    HEAD + SCENE + `
in vec4 vC; in float vE; in vec2 vW; out vec4 o; uniform vec3 uAmb;
void main(){
 if(vE>1.5){o=vec4(vC.rgb*vC.a,0.);return;}
 vec3 c=mix(vC.rgb*(uAmb+lights(vW)),vC.rgb,vE);
 float f=fogAt(vW.y)*(1.-vE*.55);
 c=mix(c,haze(),f); o=vec4(c*vC.a,vC.a);
}`],
    snow: [`#version 300 es
precision highp float;
layout(location=0) in vec2 p; layout(location=1) in vec2 k; uniform vec4 uView; out vec2 vW; out float vD,vS;
void main(){vW=p;vD=k.x;vS=k.y;gl_Position=vec4((p+uView.xy)*uView.zw,0,1);}`,
    HEAD + SCENE + `
in vec2 vW; in float vD,vS; out vec4 o; uniform vec3 uLit,uMidC,uDeep,uKey; uniform vec2 uKeyD; uniform float uSpark,uSeed;
void main(){
 float d=max(vD,0.); vec2 n=vec2(vS,-1.)/sqrt(1.+vS*vS);
 float nl=clamp(dot(n,uKeyD)*.75+.35,0.,1.);
 float wob=(vn(vec2(vW.x*.012+uSeed,1.7))-.5)*26.;
 vec3 c=mix(uLit,uMidC,smoothstep(-6.,74.,d+wob)*(1.-.25*nl)); c=mix(c,uDeep,smoothstep(50.,430.,d+wob));
 for(int i=0;i<5;i++){float k=float(i);
  float L=26.+k*62.+(vn(vec2(vW.x*(.0042-.0004*k)+k*13.7+uSeed,k))*2.-1.)*(30.+k*14.);
  float q=d-L, w=smoothstep(0.,1.4,q), s=smoothstep(.34,.62,vn(vec2(vW.x*.0026+k*5.3+uSeed,3.1)));
  c=mix(c,mix(c*.80,uDeep,.22),w*exp(-max(q,0.)/(30.+k*20.))*.62*s);
  c+=uLit*.13*s*(1.-w)*exp(-abs(min(q,0.))/8.)*exp(-d/260.);}
 float st=vn(vec2(vW.x*.02+d*.05,d*.22+vW.x*.012)); c*=.975+.05*st;
 c+=uKey*(.06+.34*nl)*exp(-d/3.2); c+=uKey*.05*nl*exp(-d/22.);
 vec2 g=vW*.42; vec2 id=floor(g); float r=ih(id); float tw=pow(.5+.5*sin(uT*1.7+r*90.+vW.x*.02),6.);
 c+=uKey*step(.988,r)*smoothstep(.42,.1,length(fract(g)-.5))*tw*exp(-d/150.)*uSpark;
 c+=(c*.40+.03)*lights(vW)*exp(-d/150.);
 c=mix(c,haze(),fogAt(vW.y)); o=vec4(c,1);
}`],
    spr: [`#version 300 es
precision highp float;
layout(location=0) in vec2 p; layout(location=1) in vec4 c; layout(location=2) in vec2 k; uniform vec4 uView; out vec4 vC; out vec2 u;
void main(){vC=c;u=k;gl_Position=vec4((p+uView.xy)*uView.zw,0,1);}`,
    HEAD + `in vec4 vC; in vec2 u; out vec4 o;
void main(){float d=dot(u,u);if(d>1.)discard;float f=(1.-d);f*=f;float a=abs(vC.a)*f;o=vC.a<0.?vec4(vC.rgb*a,0.):vec4(vC.rgb*a,a);}`],
    down: [QUAD, HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uS; uniform vec2 uPx; uniform float uTh;
void main(){vec3 c=(texture(uS,uv+uPx*vec2(-1,-1)).rgb+texture(uS,uv+uPx*vec2(1,-1)).rgb+texture(uS,uv+uPx*vec2(-1,1)).rgb+texture(uS,uv+uPx).rgb)*.25;
 c=min(c,vec3(6.)); if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh+.45,l);} o=vec4(c,1);}`],
    up: [QUAD, HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uS; uniform vec2 uPx;
void main(){vec3 c=texture(uS,uv).rgb*4.;
 c+=(texture(uS,uv+uPx*vec2(1,0)).rgb+texture(uS,uv-uPx*vec2(1,0)).rgb+texture(uS,uv+uPx*vec2(0,1)).rgb+texture(uS,uv-uPx*vec2(0,1)).rgb)*2.;
 c+=texture(uS,uv+uPx).rgb+texture(uS,uv-uPx).rgb+texture(uS,uv+uPx*vec2(1,-1)).rgb+texture(uS,uv+uPx*vec2(-1,1)).rgb; o=vec4(c/16.*.86,1);}`],
    rays: [QUAD, HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uS; uniform vec2 uC;
void main(){vec2 d=(uC-uv)/34.*.92; vec2 p=uv+d*h21(gl_FragCoord.xy)*1.; vec3 s=vec3(0); float w=1.;
 for(int i=0;i<34;i++){s+=min(texture(uS,p).rgb,vec3(1.4))*w; w*=.962; p+=d;} o=vec4(s/20.,1);}`],
    post: [QUAD, HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uS,uB,uY; uniform vec2 uRes,uFoc; uniform float uT,uBl,uRy,uRad,uDes,uFrost; uniform vec4 uFl;
void main(){vec3 s;
 if(uRad>.001){s=vec3(0);float j=h21(gl_FragCoord.xy);for(int i=0;i<9;i++)s+=texture(uS,uFoc+(uv-uFoc)*(1.-uRad*(float(i)+j)/9.)).rgb;s/=9.;}else s=texture(uS,uv).rgb;
 s+=texture(uB,uv).rgb*uBl+texture(uY,uv).rgb*uRy;
 vec3 x=max(s-.78,0.); s=min(s,vec3(.78))+.22*(1.-exp(-x/.30));
 float l=dot(s,vec3(.3,.59,.11)); s=mix(s,vec3(l)*vec3(.86,.95,1.1),uDes);
 s=mix(s,s*s*(3.-2.*s),.16);
 vec2 c=(uv-.5)*vec2(1.,.9); float v=dot(c,c); s*=1.-.62*smoothstep(.12,.62,v);
 if(uFrost>.01){float e=smoothstep(.62-.34*uFrost,.86,length((uv-.5)*vec2(1.25,1.35))+.16*(fbm(uv*vec2(uRes.x/uRes.y,1.)*9.)-.5)+.10*(fbm(uv*34.)-.5)); s=mix(s,vec3(.80,.91,1.),e*.62*uFrost);}
 s=mix(s,uFl.rgb,uFl.a);
 s+=(h21(gl_FragCoord.xy+fract(uT*7.))-.5)*.013; o=vec4(s,1);}`]
  };

  const prog = {};
  for (const k in SRC) {
    const p = gl.createProgram();
    SRC[k].forEach((src, i) => {
      const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(k, i ? 'frag' : 'vert', gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(k, gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, nm); }
    prog[k] = { p, u };
  }
  let cur = null;
  const use = k => { cur = prog[k]; gl.useProgram(cur.p); return cur.u; };
  const set = (u, ...v) => { const l = cur.u[u]; if (l !== undefined) gl['uniform' + v.length + 'f'](l, ...v); };

  // ---- targets
  let W = 0, H = 0, ms = null, msr = null, scene, bl = [], ray, scale = 1;
  const tex = (w, h) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, FMT, w, h, 0, gl.RGBA, TYPE, null);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  };
  const drop = o => { if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); } };
  function resize(force) {
    const dpr = Math.min(devicePixelRatio || 1, 2), cw = cv.clientWidth || 2, ch = cv.clientHeight || 2;
    let k = dpr * scale; if (ch * k > 1440) k = 1440 / ch;
    const w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k));
    if (w === W && h === H && !force) return;
    W = cv.width = w; H = cv.height = h; api.W = W; api.H = H;
    drop(scene); bl.forEach(drop); drop(ray);
    if (ms) { gl.deleteFramebuffer(ms); gl.deleteRenderbuffer(msr); ms = null; }
    scene = tex(W, H); bl = [];
    for (let i = 0, a = W, b = H; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); bl.push(tex(a, b)); }
    ray = tex(Math.max(2, W >> 2), Math.max(2, H >> 2));
    if (samples > 1) {
      msr = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, msr);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, FMT, W, H);
      ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msr);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteFramebuffer(ms); gl.deleteRenderbuffer(msr); ms = null; samples = 0; }
    }
  }

  // ---- buffers
  const vaoFor = (buf, lay, stride) => {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    lay.forEach(([size, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, off); });
    gl.bindVertexArray(null); return v;
  };
  const LAY = [[2, 0], [4, 8], [2, 24]];
  const empty = gl.createVertexArray();
  const bake = g => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, g.a.subarray(0, g.n * 8), gl.STATIC_DRAW); return { vao: vaoFor(b, LAY, 32), n: g.n }; };
  const bakeStrip = arr => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return { vao: vaoFor(b, [[2, 0], [2, 8]], 16), n: arr.length / 4 }; };
  const dbuf = gl.createBuffer(), dvao = vaoFor(dbuf, LAY, 32), sbuf = gl.createBuffer(), svao = vaoFor(sbuf, LAY, 32);
  const D = new Geo(32768), P = new Geo(16384);
  // Soft round sprite. add = true makes it a light.
  const spr = (x, y, r, c, a, add, ry = r, rot = 0) => {
    const k = Math.cos(rot), s = Math.sin(rot), ax = k * r, ay = s * r, bx = -s * ry, by = k * ry, q = [c[0], c[1], c[2], add ? -a : a];
    const put = (X, Y, u, v) => { P.v(X, Y, q, v); P.a[(P.n - 1) * 8 + 6] = u; };
    put(x - ax - bx, y - ay - by, -1, -1); put(x + ax - bx, y + ay - by, 1, -1); put(x + ax + bx, y + ay + by, 1, 1);
    put(x - ax - bx, y - ay - by, -1, -1); put(x + ax + bx, y + ay + by, 1, 1); put(x - ax + bx, y - ay + by, -1, 1);
  };

  let pal = null, view = [0, 0, 1, 1], fog = [0, 0, 1, 0], time = 0, wind = 1, lit = [];
  const setView = v => { view = [-v.x + v.ax / v.s - W / (2 * v.s), -v.y + v.ay / v.s - H / (2 * v.s), 2 * v.s / W, -2 * v.s / H]; };
  function common(ls) {
    set('uView', ...view); set('uRes', W, H); set('uT', time); set('uWind', wind); set('uFog', ...fog);
    set('uHaze', ...pal.hor); set('uHazeS', ...pal.hazeSun); set('uSunP', pal.sun[0] * W, pal.sun[1] * H, pal.glow, 0); set('uAmb', ...pal.amb);
    const n = ls ? Math.min(8, lit.length) : 0; if (cur.u.uLN) gl.uniform1i(cur.u.uLN, n);
    if (n && cur.u.uL) {
      const a = new Float32Array(32), b = new Float32Array(24);
      for (let i = 0; i < n; i++) { const l = lit[i]; a.set([l.x, l.y, l.r, l.i], i * 4); b.set(l.c, i * 3); }
      gl.uniform4fv(cur.u.uL, a); gl.uniform3fv(cur.u.uLC, b);
    }
  }
  const api = {
    gl, W, H, D, P, spr, bake, bakeStrip, resize, setView,
    get scale() { return scale; }, setScale(s) { scale = s; resize(true); },
    fog(...f) { fog = f; },
    begin(p, t, w, l) {
      pal = p; time = t; wind = w; lit = l;
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms || scene.f); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
      use('sky'); set('uRes', W, H); set('uT', t); set('uHz', p.hz); set('uStars', p.stars); set('uAur', p.aur); set('uCloud', p.cloud);
      set('uTop', ...p.top); set('uMid', ...p.mid); set('uLow', ...p.low); set('uHor', ...p.hor); set('uSunC', ...p.sunC); set('uMoonC', ...p.moonC);
      set('uSun', ...p.sun); set('uMoon', ...p.moon); set('uPan', p.pan, 0);
      gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    },
    mesh(m, lights) { use('mesh'); common(lights); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); },
    snow(m, a, n, spark, seed) {
      use('snow'); common(true); set('uLit', ...pal.lit); set('uMidC', ...pal.snow); set('uDeep', ...pal.deep); set('uKey', ...pal.key); set('uKeyD', ...pal.keyD); set('uSpark', spark); set('uSeed', seed);
      gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLE_STRIP, a, n);
    },
    flush() {
      if (D.n) {
        use('mesh'); common(true); gl.bindBuffer(gl.ARRAY_BUFFER, dbuf); gl.bufferData(gl.ARRAY_BUFFER, D.a.subarray(0, D.n * 8), gl.STREAM_DRAW);
        gl.bindVertexArray(dvao); gl.drawArrays(gl.TRIANGLES, 0, D.n); D.n = 0;
      }
      if (P.n) {
        use('spr'); set('uView', ...view); gl.bindBuffer(gl.ARRAY_BUFFER, sbuf); gl.bufferData(gl.ARRAY_BUFFER, P.a.subarray(0, P.n * 8), gl.STREAM_DRAW);
        gl.bindVertexArray(svao); gl.drawArrays(gl.TRIANGLES, 0, P.n); P.n = 0;
      }
    },
    end(o) {
      gl.disable(gl.BLEND);
      if (ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
      gl.bindVertexArray(empty); gl.activeTexture(gl.TEXTURE0);
      const pass = (to, src) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : W, to ? to.h : H); gl.bindTexture(gl.TEXTURE_2D, src.t); };
      use('down');
      for (let i = 0; i < bl.length; i++) { const s = i ? bl[i - 1] : scene; pass(bl[i], s); set('uPx', .5 / s.w, .5 / s.h); set('uTh', i ? 0 : .86); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      use('rays'); pass(ray, bl[1]); set('uC', pal.ray[0], pal.ray[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
      use('up'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = bl.length - 1; i > 0; i--) { pass(bl[i - 1], bl[i]); set('uPx', 1 / bl[i].w, 1 / bl[i].h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.disable(gl.BLEND);
      use('post'); pass(null, scene); gl.uniform1i(cur.u.uS, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bl[0].t); gl.uniform1i(cur.u.uB, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, ray.t); gl.uniform1i(cur.u.uY, 2);
      set('uRes', W, H); set('uT', time); set('uBl', .30); set('uRy', pal.rayI); set('uFoc', ...o.foc); set('uRad', o.rad); set('uDes', o.des); set('uFrost', o.frost); set('uFl', ...o.flash);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
    }
  };
  return api;
})();
