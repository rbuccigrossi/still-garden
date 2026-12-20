import {
  CanvasTexture, Mesh, OrthographicCamera, Scene, ShaderMaterial,
  TextureLoader, Vector2, WebGLRenderer
} from './vendor/three/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/three/RoundedBoxGeometry.js';

const vertexShader = `
  varying vec3 local, worldNormal;
  void main() {
    local = position;
    worldNormal = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

// The maps and pigment palette are in display space. The orthographic camera
// keeps each print fragment aligned with its button, even on high-DPI phones.
const fragmentShader = `
  varying vec3 local, worldNormal;
  uniform sampler2D stone, printMap, letters;
  uniform vec2 origin, grain;
  uniform float number, jade, painted, highlighted, peer, dim, mistake, over;

  void main() {
    vec3 N = normalize(worldNormal);
    bool back = local.z < 0.;
    vec2 p = vec2(back ? -local.x : local.x, local.y) + .5;
    float green = back ? 0. : jade;
    float ink = back ? painted : 0.;
    float digit = back || jade == 2. || mistake > 0. ? number : (green > 0. ? 10. : 0.);
    vec3 mineral = texture2D(stone, grain + p * .285).rgb;
    float vein = dot(mineral, vec3(.32,.55,.13)) - .33;
    // A slight convex crown and uneven glaze break up the rim reflection.
    N = normalize(N + vec3(local.xy * .074 + vein * .047,0.));
    float edge = max(abs(local.x), abs(local.y));
    float directional = dot(p-.5, vec2(-.62,.78));
    vec3 ivory = vec3(.934,.912,.893) + .023 * directional + .042 * vein + .014 * (grain.x-.35);
    vec3 nephrite = vec3(.345,.443,.318) + vein * vec3(.97,.95,.89)
                  + .105 * directional + .06 * smoothstep(.36,.49,edge);
    vec3 color = green > 0. ? nephrite : ivory;
    vec3 paint = texture2D(printMap, (origin+p)/9.).rgb;
    color = mix(color, paint, ink * .87);
    color = mix(color, vec3(.52,.63,.50), peer * .24);
    color = mix(color, green > 0. ? vec3(.66,.77,.46) : vec3(.59,.78,.67), highlighted * .34);
    color += over * .04;
    if (digit > 0.) {
      // Atlas RGB carries a warm paper halo, the incision and its lit lip.
      vec2 uv = (vec2(mod(digit,4.),3.-floor(digit/4.))+p)/4.;
      vec3 glyph = texture2D(letters,uv).rgb;
      vec3 pigment = green > 0. ? vec3(1.,.946,.79) : vec3(.145,.084,.048);
      if (mistake > 0.) pigment = vec3(.69,.21,.12);
      float strength = mistake > 0. ? mistake : 1.-dim*.64;
      vec3 surround = green > 0. ? vec3(.1,.155,.08) : vec3(1.,.96,.86);
      color = mix(color,surround,glyph.r * strength * .89);
      color += glyph.b * .25 * strength;
      color = mix(color,pigment,glyph.g * strength);
    }
    // A broad skylight on the glaze, a narrower reflection on the rounded
    // shoulder and a warm bounce from the sand under the lower edge.
    vec3 L = normalize(vec3(-.56,.72,.86));
    vec3 H = normalize(L+vec3(0.,0.,1.));
    float diffuse = max(0.,dot(N,L));
    float glint = pow(max(0.,dot(N,H)),42.);
    float rim = pow(1.-max(N.z,0.),3.);
    float window = smoothstep(.24,.54,directional+vein*.13+grain.y*.065);
    color *= .64 + .52 * diffuse;
    color += vec3(1.,.978,.915) * (glint*.50 + rim*.09 + window*(green > 0. ? .14 : .068));
    color += vec3(.104,.077,.043) * max(0.,-N.y);
    color = mix(color,vec3(.71,.70,.59),dim*.32);
    if(highlighted > 0. && edge > .413 && edge < .452)
      color = mix(color,green>0. ? vec3(1.,.87,.56) : vec3(.12,.36,.26),.92);
    gl_FragColor = vec4(color,1.);
  }
`;

// Rasterize once at high resolution. A five-petal plum blossom identifies
// unopened jade clues without exposing their numbers.
function glyphAtlas(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='black';
  ctx.fillRect(0,0,1024,1024);
  for(let n=1;n<=10;n++){
    ctx.save();
    ctx.translate(n%4*256+128,Math.floor(n/4)*256+128);
    ctx.font='182px "Times New Roman", Times, serif';
    const m=ctx.measureText(n);
    function imprint(color,dy){
      ctx.fillStyle=ctx.strokeStyle=color;
      if(n<10){
        const x=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2;
        const y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2+dy;
        ctx.fillText(n,x,y);
        ctx.lineWidth=1.7;
        ctx.strokeText(n,x,y);
      }else{
        ctx.save();ctx.translate(0,dy);ctx.lineWidth=5;
        for(let i=0;i<5;i++){
          ctx.rotate(2*Math.PI/5);
          ctx.beginPath();
          ctx.moveTo(0,-13);
          ctx.bezierCurveTo(-53,-52, -10,-90, 0,-65);
          ctx.bezierCurveTo(10,-90, 53,-52, 0,-13);
          ctx.stroke();
        }
        ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalCompositeOperation='lighter';
    ctx.shadowColor='#ff0000';ctx.shadowBlur=14;
    imprint('#f00',0);imprint('#f00',0);
    ctx.shadowBlur=0;
    imprint('#00f',4);imprint('#0f0',0);
    ctx.restore();
  }
  return new CanvasTexture(canvas);
}

export function createTiles(wrap,buttons){
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!context)return null;
  const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true});
  canvas.setAttribute('aria-hidden','true');
  canvas.className='tiles';
  wrap.append(canvas);
  const scene=new Scene(), camera=new OrthographicCamera(0,1,1,0,.1,5000);
  camera.position.z=2500;
  const geometry=new RoundedBoxGeometry(1,1,.22,4,.096);
  const loader=new TextureLoader();
  const letters=glyphAtlas(), stone=loader.load('./art/jade.webp',requestDraw);
  const shared={stone:{value:stone},letters:{value:letters},printMap:{value:null}};
  const pieces=buttons.map((button,i)=>{
    const uniforms={...shared,
      origin:{value:new Vector2(i%9,8-Math.floor(i/9))},
      grain:{value:new Vector2((i*37%89)/126,(i*73%91)/127)}
    };
    for(const name of ['number','jade','painted','highlighted','peer','dim','mistake','over'])
      uniforms[name]={value:0};
    const mesh=new Mesh(geometry,new ShaderMaterial({vertexShader,fragmentShader,uniforms}));
    scene.add(mesh);
    button.addEventListener('pointerenter',e=>{
      if(e.pointerType==='mouse'){uniforms.over.value=1;requestDraw();}
    });
    button.addEventListener('pointerleave',()=>{uniforms.over.value=0;requestDraw();});
    return {button,mesh,uniforms,start:null,wrong:null};
  });
  let frame=0,lost=false,currentURL,revision=0;
  renderer.debug.onShaderError=(gl,program)=>{
    lost=true;
    wrap.classList.remove('is-3d');
    console.error('3D material unavailable',gl.getProgramInfoLog(program));
  };
  function requestDraw(){
    if(!frame&&!lost)frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    for(const piece of pieces){
      const {uniforms,mesh,start,wrong}=piece;
      if(start!==null){
        const t=Math.max(0,Math.min(1,(now-start)/590));
        const ease=t*t*(3-2*t), lift=Math.sin(Math.PI*ease);
        mesh.rotation.y=Math.PI*ease;
        mesh.position.z=mesh.scale.x*.60*lift;
        mesh.rotation.x=-.12*lift;
        mesh.scale.y=mesh.scale.x*(1+.06*lift);
        if(t<1)requestDraw();
        else piece.start=null;
      }
      if(wrong!==null){
        uniforms.mistake.value=Math.max(0,1-(now-wrong)/370);
        if(uniforms.mistake.value>0)requestDraw();
        else piece.wrong=null;
      }
    }
    renderer.render(scene,camera);
    if(!lost&&stone.image&&shared.printMap.value)wrap.classList.add('is-3d');
  }
  function layout(){
    const rect=wrap.getBoundingClientRect();
    const dpr=Math.min(devicePixelRatio,3,2880/Math.max(rect.width,rect.height));
    renderer.setPixelRatio(dpr);
    renderer.setSize(rect.width,rect.height,false);
    camera.right=rect.width;camera.top=rect.height;camera.updateProjectionMatrix();
    for(const {mesh,button} of pieces){
      const box=button.getBoundingClientRect();
      mesh.position.x=box.left-rect.left+box.width/2;
      mesh.position.y=rect.bottom-box.bottom+box.height/2;
      mesh.scale.set(box.width,box.height,box.width);
    }
    requestDraw();
  }
  new ResizeObserver(layout).observe(wrap);
  window.addEventListener('resize',layout);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true;wrap.classList.remove('is-3d');
  });
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;layout();});
  layout();
  return function update(url,flip){
    const changed=url!==currentURL;
    if(changed){
      currentURL=url;
      const id=++revision;
      shared.printMap.value?.dispose();
      shared.printMap.value=null;
      wrap.classList.remove('is-3d');
      loader.load(url,texture=>{
        if(revision!==id){texture.dispose();return;}
        shared.printMap.value=texture;requestDraw();
      });
    }
    pieces.forEach((piece,i)=>{
      const {mesh,button,uniforms:u}=piece, c=button.classList;
      const pad=i>=81, wrong=c.contains('wrong'), filled=c.contains('filled');
      const turning=flip?.index===i;
      // The filled state determines the resting face, even when no animation
      // was requested. Leave other tiles' in-progress rotations uninterrupted.
      if(piece.start===null||changed||turning||!filled){
        piece.start=turning?performance.now()+(flip.delay||0):null;
        mesh.rotation.set(0,filled&&!turning?Math.PI:0,0);
        mesh.scale.y=mesh.scale.x;
        mesh.position.z=0;
      }
      if(wrong&&piece.wrong===null)piece.wrong=performance.now();
      if(!wrong){piece.wrong=null;u.mistake.value=0;}
      u.number.value=Number(button.textContent)||0;
      const jadeClue=c.contains('gateway')||(turning&&flip.jade);
      if(piece.start===null||turning)u.jade.value=pad?2:jadeClue?1:0;
      u.painted.value=filled?1:0;
      u.highlighted.value=+(button.getAttribute('aria-pressed')==='true');
      u.peer.value=+(!filled&&c.contains('peer'));
      u.dim.value=+c.contains('number-complete');
    });
    requestDraw();
  };
}
