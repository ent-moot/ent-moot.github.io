const canvas = document.querySelector('#scene');
const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
const vertex = `attribute vec2 position;
varying vec2 uv;
void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
const fragment = `precision highp float;
varying vec2 uv;
uniform sampler2D artwork, fire;
uniform vec2 resolution, pointer;
uniform float time;
const float intensity=1., smoke=1., heat=1., burst=0.;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+7.1;a*=.5;}return v;}
float voronoi(vec2 p){
  vec2 cell=floor(p), local=fract(p);
  float nearest=8.;
  for(int y=-1;y<=1;y++){
    for(int x=-1;x<=1;x++){
      vec2 neighbor=vec2(float(x),float(y));
      vec2 seed=cell+neighbor;
      vec2 phase=6.28318*vec2(hash(seed),hash(seed+19.7));
      vec2 point=.5+.38*sin(phase+time*.85);
      vec2 delta=neighbor+point-local;
      nearest=min(nearest,dot(delta,delta));
    }
  }
  return 1.-smoothstep(.02,.8,sqrt(nearest));
}
void main(){
  float aspect=resolution.x/resolution.y;
  vec2 scale=vec2(min(1.,aspect/(1672./941.)),min(1.,(1672./941.)/aspect));
  vec2 p=(uv-.5)*scale+.5;
  // Portrait framing keeps the dragon's head visible. All effects share image coordinates.
  p.x+=(1.-scale.x)*.29;
  vec2 img=vec2(p.x,1.-p.y);
  float lava=smoothstep(.36,.82,img.y)*(1.-smoothstep(.77,.94,img.y));
  float heatZone=smoothstep(.08,.25,img.y)*(1.-smoothstep(.48,.72,img.y));
  float distortion=(fbm(img*13.+vec2(0.,time*-.6))-.5)*.007*heatZone*heat*intensity;
  vec2 sampleUV=img+vec2(distortion,distortion*.35);
  vec3 color=texture2D(artwork,sampleUV).rgb;
  vec2 metric=vec2(1.,941./1672.);
  // Straight-alpha additive light; use the same distorted UVs as the artwork.
  vec4 flame=texture2D(fire,sampleUV);
  vec2 firePosition=sampleUV*metric*24.+vec2(0.,time*.4);
  float fireNoise=voronoi(firePosition);
  float fireIntensity=.12+1.15*fireNoise*fireNoise;
  color+=flame.rgb*flame.a*fireIntensity;
  float pulse=1.+.17*sin(time*3.1)+.10*sin(time*7.3)+burst*2.;
  for(int eye=0;eye<2;eye++){
    vec2 origin=eye==0?vec2(.689,.284):vec2(.651,.300);
    float d=length((img-origin)*metric);
    color+=vec3(1.,.19,.015)*exp(-d*d/0.00011)*.65*pulse*intensity;
    color+=vec3(1.,.68,.2)*exp(-d*d/0.000004)*pulse*intensity;
    for(int j=0;j<15;j++){
      float seed=float(j)+float(eye)*23.;
      float life=fract(time*(.25+hash(vec2(seed,2.))*.4)+seed*.618);
      vec2 spark=origin+vec2(sin(seed*8.+life*5.)*.008*life,-life*.045);
      float sd=length((img-spark)*metric);
      color+=vec3(1.,.33,.04)*exp(-sd*sd/.00000065)*sin(life*3.14159)*intensity*pulse;
    }
  }
  float mist=fbm(vec2(img.x*6.,img.y*5.+time*.07)+fbm(img*9.-time*.025));
  float veil=smoothstep(.42,.8,mist)*smoothstep(.15,.7,img.y)*(1.-smoothstep(.8,1.,img.y));
  color=mix(color,vec3(.25,.22,.24),veil*.48*smoke);
  for(int i=0;i<65;i++){
    float id=float(i);float speed=.012+hash(vec2(id,4.))*.022;
    float life=fract(time*speed+hash(vec2(id,9.)));
    vec2 pos=vec2(hash(vec2(id,1.)),1.-life*.95);
    pos.x+=sin(time*.25+id*2.+life*7.)*.018;
    vec2 delta=pos-pointer;
    pos+=delta*exp(-dot(delta,delta)*65.)*.15;
    vec2 diff=(img-pos)*metric;
    // Keep embers wider than a pixel so moving cores do not shimmer between samples.
    float radius=max(.0012+hash(vec2(id,5.))*.001,1.5*scale.x/resolution.x);
    float distanceSquared=dot(diff,diff);
    float spark=.55*exp(-distanceSquared/(radius*radius))
               +.12*exp(-distanceSquared/(radius*radius*6.));
    float fade=smoothstep(0.,.15,life)*(1.-smoothstep(.65,1.,life));
    color+=vec3(1.,.28,.035)*spark*fade*intensity*(1.+burst);
  }
  color+=vec3(.12,.025,.0)*lava*burst;
  gl_FragColor=vec4(color,1.);
}`;

function shader(type, source) {
  const result = gl.createShader(type);
  gl.shaderSource(result, source);
  gl.compileShader(result);
  if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result));
  return result;
}

function startScene() {
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniforms = Object.fromEntries(['artwork','fire','resolution','pointer','time'].map(name => [name, gl.getUniformLocation(program, name)]));
  async function loadTexture(name, path, unit) {
    const image = new Image();
    image.src = path;
    await image.decode();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.uniform1i(uniforms[name], unit);
  }
  Promise.all([
    loadTexture('artwork', 'assets/onyxia.png', 0),
    loadTexture('fire', 'assets/onyxia-fire-blurred3.png', 1),
  ]).then(() => requestAnimationFrame(render));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reducedMotion.matches;
  let elapsed = 0, previous = 0;
  let pointer = [.5, .5];
  let pointerTarget = [.5, .5];
  reducedMotion.addEventListener('change', event => { paused = event.matches; });
  window.addEventListener('pointermove', event => {
    const rect = canvas.getBoundingClientRect();
    const aspect = rect.width / rect.height;
    const sx = Math.min(1, aspect / (1672/941));
    const sy = Math.min(1, (1672/941) / aspect);
    pointerTarget = [((event.clientX-rect.left)/rect.width-.5)*sx+.5+(1-sx)*.29,((event.clientY-rect.top)/rect.height-.5)*sy+.5];
  });
  function render(now) {
    const dt = Math.min((now-previous)/1000,.05);
    previous = now;
    if (!paused && !document.hidden) {
      elapsed += dt;
      const easing = 1-Math.exp(-dt*5);
      pointer = pointer.map((value,axis) => value+(pointerTarget[axis]-value)*easing);
    }
    const ratio = Math.min(devicePixelRatio, 1.5);
    const width = Math.round(canvas.clientWidth*ratio), height = Math.round(canvas.clientHeight*ratio);
    if (canvas.width !== width || canvas.height !== height) { canvas.width=width; canvas.height=height; gl.viewport(0,0,width,height); }
    gl.uniform2f(uniforms.resolution,width,height);
    gl.uniform2f(uniforms.pointer,...pointer);
    gl.uniform1f(uniforms.time,elapsed);
    gl.drawArrays(gl.TRIANGLES,0,6);
    requestAnimationFrame(render);
  }
}

if (gl) startScene();
