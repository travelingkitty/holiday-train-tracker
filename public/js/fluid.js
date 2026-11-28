// GPU Navier–Stokes (stable fluids): semi-Lagrangian advection, vorticity confinement,
// Jacobi pressure solve, and projection, all on half-float textures. Dye is injected with
// splat() in UV space (0..1, y up) and drawn with premultiplied alpha so it layers over anything.
const VERT = `#version 300 es
precision highp float;
in vec2 aPosition; out vec2 vUv, vL, vR, vT, vB; uniform vec2 texelSize;
void main(){ vUv=aPosition*.5+.5; vL=vUv-vec2(texelSize.x,0.); vR=vUv+vec2(texelSize.x,0.); vT=vUv+vec2(0.,texelSize.y); vB=vUv-vec2(0.,texelSize.y); gl_Position=vec4(aPosition,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vUv, vL, vR, vT, vB; out vec4 o;`;
const FRAG = {
  splat: `uniform sampler2D uTarget; uniform float aspectRatio, radius; uniform vec3 color; uniform vec2 point;
    void main(){ vec2 p=vUv-point; p.x*=aspectRatio; o=vec4(texture(uTarget,vUv).xyz+exp(-dot(p,p)/radius)*color,1.); }`,
  advection: `uniform sampler2D uVelocity, uSource; uniform vec2 texelSize; uniform float dt, dissipation, edge;
    void main(){ vec2 c=vUv-dt*texture(uVelocity,vUv).xy*texelSize; float e=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));
      o=texture(uSource,c)/(1.+dissipation*dt)*mix(1.,smoothstep(0.,.05,e),edge); }`,
  divergence: `uniform sampler2D uVelocity;
    void main(){ float L=texture(uVelocity,vL).x, R=texture(uVelocity,vR).x, T=texture(uVelocity,vT).y, B=texture(uVelocity,vB).y; vec2 C=texture(uVelocity,vUv).xy;
      if(vL.x<0.)L=-C.x; if(vR.x>1.)R=-C.x; if(vT.y>1.)T=-C.y; if(vB.y<0.)B=-C.y; o=vec4(.5*(R-L+T-B),0.,0.,1.); }`,
  curl: `uniform sampler2D uVelocity;
    void main(){ float L=texture(uVelocity,vL).y, R=texture(uVelocity,vR).y, T=texture(uVelocity,vT).x, B=texture(uVelocity,vB).x; o=vec4(.5*(R-L-T+B),0.,0.,1.); }`,
  vorticity: `uniform sampler2D uVelocity, uCurl; uniform float curl, dt;
    void main(){ float L=texture(uCurl,vL).x, R=texture(uCurl,vR).x, T=texture(uCurl,vT).x, B=texture(uCurl,vB).x, C=texture(uCurl,vUv).x;
      vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L)); f/=length(f)+.0001; f*=curl*C; f.y*=-1.;
      vec2 v=texture(uVelocity,vUv).xy+f*dt; o=vec4(clamp(v,-1000.,1000.),0.,1.); }`,
  pressure: `uniform sampler2D uPressure, uDivergence;
    void main(){ float L=texture(uPressure,vL).x, R=texture(uPressure,vR).x, T=texture(uPressure,vT).x, B=texture(uPressure,vB).x;
      o=vec4((L+R+B+T-texture(uDivergence,vUv).x)*.25,0.,0.,1.); }`,
  gradient: `uniform sampler2D uPressure, uVelocity;
    void main(){ float L=texture(uPressure,vL).x, R=texture(uPressure,vR).x, T=texture(uPressure,vT).x, B=texture(uPressure,vB).x;
      o=vec4(texture(uVelocity,vUv).xy-vec2(R-L,T-B),0.,1.); }`,
  clear: `uniform sampler2D uTexture; uniform float value; void main(){ o=value*texture(uTexture,vUv); }`,
  display: `uniform sampler2D uTexture; uniform vec2 texelSize; uniform float gain, cut;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 c=texture(uTexture,vUv).rgb; float m=max(c.r,max(c.g,c.b));
      float dx=length(texture(uTexture,vR).rgb)-length(texture(uTexture,vL).rgb), dy=length(texture(uTexture,vT).rgb)-length(texture(uTexture,vB).rgb);
      vec3 n=normalize(vec3(dx,dy,length(texelSize)*22.));
      float diff=clamp(dot(n,normalize(vec3(.35,.5,1.)))+.72,.8,1.3);
      float spec=pow(max(dot(reflect(vec3(0.,0.,-1.),n),normalize(vec3(.3,.6,1.))),0.),28.);
      // tone-map on brightness so saturated dye keeps its hue instead of burning to white; faint haze is cut entirely
      float t=(1.-exp(-m*gain))*smoothstep(cut,cut+.12,m);
      vec3 col=m>0.?c/m*t*diff:vec3(0.); col+=spec*.4*t; col+=(hash(gl_FragCoord.xy)-.5)/255.;
      col=clamp(col,0.,1.); o=vec4(col,max(col.r,max(col.g,col.b))); }`,
};

export class FluidSim {
  constructor(canvas, opt = {}) {
    this.canvas = canvas;
    this.o = { simRes: 144, dyeRes: 640, curl: 26, pressureIters: 18, velDiss: 0.35, dyeDiss: 0.9, gain: 1.15, cut: 0.06, ...opt };
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    this.ok = !!gl && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    if (!this.ok) return;
    const vs = this._sh(gl.VERTEX_SHADER, VERT); this.P = {};
    for (const k of Object.keys(FRAG)) this.P[k] = this._prog(vs, this._sh(gl.FRAGMENT_SHADER, HEAD + FRAG[k]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(0);
    this.queue = []; this.resize();
  }
  _sh(type, src) { const gl = this.gl, s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; }
  _prog(vs, fs) {
    const gl = this.gl, p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.bindAttribLocation(p, 0, 'aPosition'); gl.linkProgram(p);
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }
  _fbo(w, h, internal, format, filter) {
    const gl = this.gl, tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, gl.HALF_FLOAT, null);
    const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fbo, w, h, tx: 1 / w, ty: 1 / h };
  }
  _double(w, h, i, f, filter) { let a = this._fbo(w, h, i, f, filter), b = this._fbo(w, h, i, f, filter); return { get read() { return a; }, get write() { return b; }, swap() { const t = a; a = b; b = t; }, w, h, tx: 1 / w, ty: 1 / h }; }
  resize() {
    if (!this.ok) return;
    const c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const W = Math.max(2, Math.floor(c.clientWidth * dpr)), H = Math.max(2, Math.floor(c.clientHeight * dpr));
    if (c.width === W && c.height === H && this.vel) return;
    c.width = W; c.height = H; this.aspect = W / H;
    const res = r => this.aspect > 1 ? [Math.round(r * this.aspect), r] : [r, Math.round(r / this.aspect)];
    const gl = this.gl, [sw, sh] = res(this.o.simRes), [dw, dh] = res(this.o.dyeRes);
    this.vel = this._double(sw, sh, gl.RG16F, gl.RG, gl.LINEAR);
    this.dye = this._double(dw, dh, gl.RGBA16F, gl.RGBA, gl.LINEAR);
    this.prs = this._double(sw, sh, gl.R16F, gl.RED, gl.NEAREST);
    this.div = this._fbo(sw, sh, gl.R16F, gl.RED, gl.NEAREST);
    this.crl = this._fbo(sw, sh, gl.R16F, gl.RED, gl.NEAREST);
  }
  _use(name, target, tx, ty) {
    const gl = this.gl, P = this.P[name]; gl.useProgram(P.p);
    if (P.u.texelSize) gl.uniform2f(P.u.texelSize, tx, ty);
    this._t = target; this._u = P.u; this._unit = 0; return P.u;
  }
  _tex(loc, fbo) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + this._unit); gl.bindTexture(gl.TEXTURE_2D, fbo.tex); gl.uniform1i(this._u[loc], this._unit++); }
  _draw() { const gl = this.gl, t = this._t; if (t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.viewport(0, 0, t.w, t.h); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); } gl.drawArrays(gl.TRIANGLE_FAN, 0, 4); }

  // u,v position (0..1, y up); du,dv velocity in screen-widths per second; rgb dye; radius ~0.0002..0.01
  splat(u, v, du, dv, rgb, radius = 0.0012) { if (this.ok && this.queue.length < 90) this.queue.push([u, v, du, dv, rgb, radius]); }

  step(dt) {
    if (!this.ok) return;
    const gl = this.gl, o = this.o, { vel, dye, prs, div, crl } = this; dt = Math.min(dt, 1 / 30);
    gl.disable(gl.BLEND);
    for (const [x, y, du, dv, rgb, r] of this.queue) {
      let u = this._use('splat', vel.write, vel.tx, vel.ty); this._tex('uTarget', vel.read);
      gl.uniform1f(u.aspectRatio, this.aspect); gl.uniform2f(u.point, x, y); gl.uniform1f(u.radius, r);
      gl.uniform3f(u.color, du * vel.w, dv * vel.h, 0); this._draw(); vel.swap();
      u = this._use('splat', dye.write, dye.tx, dye.ty); this._tex('uTarget', dye.read);
      gl.uniform1f(u.aspectRatio, this.aspect); gl.uniform2f(u.point, x, y); gl.uniform1f(u.radius, r);
      gl.uniform3f(u.color, rgb[0], rgb[1], rgb[2]); this._draw(); dye.swap();
    }
    this.queue.length = 0;
    let u = this._use('curl', crl, vel.tx, vel.ty); this._tex('uVelocity', vel.read); this._draw();
    u = this._use('vorticity', vel.write, vel.tx, vel.ty); this._tex('uVelocity', vel.read); this._tex('uCurl', crl); gl.uniform1f(u.curl, o.curl); gl.uniform1f(u.dt, dt); this._draw(); vel.swap();
    u = this._use('divergence', div, vel.tx, vel.ty); this._tex('uVelocity', vel.read); this._draw();
    u = this._use('clear', prs.write, vel.tx, vel.ty); this._tex('uTexture', prs.read); gl.uniform1f(u.value, 0.8); this._draw(); prs.swap();
    for (let i = 0; i < o.pressureIters; i++) { u = this._use('pressure', prs.write, vel.tx, vel.ty); this._tex('uPressure', prs.read); this._tex('uDivergence', div); this._draw(); prs.swap(); }
    u = this._use('gradient', vel.write, vel.tx, vel.ty); this._tex('uPressure', prs.read); this._tex('uVelocity', vel.read); this._draw(); vel.swap();
    u = this._use('advection', vel.write, vel.tx, vel.ty); this._tex('uVelocity', vel.read); this._tex('uSource', vel.read); gl.uniform1f(u.dt, dt); gl.uniform1f(u.dissipation, o.velDiss); gl.uniform1f(u.edge, 0); this._draw(); vel.swap();
    u = this._use('advection', dye.write, vel.tx, vel.ty); this._tex('uVelocity', vel.read); this._tex('uSource', dye.read); gl.uniform1f(u.dt, dt); gl.uniform1f(u.dissipation, o.dyeDiss); gl.uniform1f(u.edge, 1); this._draw(); dye.swap();
  }
  render() {
    if (!this.ok) return;
    const gl = this.gl, u = this._use('display', null, this.dye.tx, this.dye.ty); this._tex('uTexture', this.dye.read); gl.uniform1f(u.gain, this.o.gain); gl.uniform1f(u.cut, this.o.cut);
    gl.clearColor(0, 0, 0, 0); this._draw();
  }
}

// Xmas dye palette (linear-ish, deliberately hot so the tone-mapper has something to chew on)
export const XMAS = [[1.0, 0.05, 0.08], [0.05, 0.95, 0.2], [1.0, 0.72, 0.1], [0.95, 0.95, 1.0], [1.0, 0.1, 0.55], [0.1, 0.75, 1.0]];
