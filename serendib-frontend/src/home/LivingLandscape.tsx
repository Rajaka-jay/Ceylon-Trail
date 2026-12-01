import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AdaptiveDpr } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { MathUtils, SRGBColorSpace, TextureLoader, type Texture, type ShaderMaterial, type Group } from 'three';
import type { Quality } from './graphics';

export type CameraInput = { x: number; y: number; scroll: number };

const vertex = `
  uniform sampler2D photo;
  uniform float time;
  uniform float climate;
  uniform vec2 crop;
  uniform float framing;
  varying vec2 screenUv;
  void main() {
    screenUv = uv;
    vec2 imageUv = (uv-.5)*crop+vec2(.5-framing,.5);
    vec3 p = position;
    vec3 rgb = texture2D(photo,imageUv).rgb;
    float forest = 1.-smoothstep(.25,.68,dot(rgb,vec3(.20,.70,.10)));
    float foreground = 1.-smoothstep(.03,.52,imageUv.y);
    p.z += .32*forest + .52*foreground;
    if(climate==0.||climate==3.||climate==4.){
      p.x+=sin(time*.75+imageUv.x*28.+imageUv.y*18.)*.035*forest*foreground;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
  }
`;

const fragment = `
  uniform sampler2D photo;
  uniform float time;
  uniform float climate;
  uniform float detail;
  uniform vec2 crop;
  uniform float framing;
  uniform vec2 pointer;
  varying vec2 screenUv;

  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
      mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  float mist(vec2 uv){
    vec2 q=uv*vec2(4.,19.)+vec2(time*.046,-time*.015);
    float n=noise(q)*.65+noise(q*2.1)*.24+detail*noise(q*4.)*.11;
    return smoothstep(.29,.86,n);
  }

  void main(){
    vec2 uv=screenUv;
    vec2 imageUv=(uv-.5)*crop+vec2(.5-framing,.5);
    float horizon=exp(-pow((uv.y-.48)*5.1,2.));
    bool coast=climate==2.;
    if(coast){
      float water=1.-smoothstep(.22,.57,uv.y);
      imageUv.x+=water*.002*sin(68.*uv.y+time*1.45);
      imageUv.y+=water*.0017*sin(25.*uv.x-time*1.1);
    }
    vec3 rgb=texture2D(photo,imageUv).rgb;
    vec3 light=mix(vec3(.78,.8,.69),vec3(.49,.61,.71),climate==1.||climate==4.?1.:0.);
    float cloud=mist(uv);
    float ray=pow(max(0.,1.-abs(uv.x-.81-pointer.x*.04+(uv.y-.67)*.7)*2.),3.);
    rgb=mix(rgb,light,cloud*horizon*(climate==1.||climate==4.?.30:.18));
    rgb+=light*cloud*ray*smoothstep(.28,1.,uv.y)*.074;
    float sky=1.-smoothstep(.04,.20,abs(uv.y-.80));
    rgb=mix(rgb,light,cloud*sky*.10);
    rgb*=1.-cloud*exp(-pow((uv.y-.33)*6.,2.))*.058;
    if(coast) rgb+=vec3(.06,.07,.07)*pow(max(0.,sin(58.*uv.y+time*1.45+3.*uv.x)),8.)*horizon*cloud;
    if(climate==4.){
      vec2 rain=uv*vec2(120.,9.)+vec2(uv.y*13.,time*3.8);
      float drop=step(.83,hash(floor(rain)))*step(.93,fract(rain.x))*smoothstep(.17,.77,fract(rain.y));
      rgb=rgb*.83+drop*.19;
    }
    if(climate==5.){
      float star=step(.991,hash(floor(uv*125.)))*(1.-smoothstep(0.,.22,length(fract(uv*125.)-.5)));
      float moon=exp(-20.*length(uv-vec2(.76,.81)));
      rgb=rgb*vec3(.50,.60,.83)+vec3(.29,.37,.55)*(star*smoothstep(.66,.98,uv.y)+moon*.64);
    }
    if(climate==3.) rgb*=vec3(1.08,.99,.84);
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
  }
`;

const particleVertex = `
  uniform float time;
  uniform float detail;
  varying float shine;
  void main() {
    vec3 p=position;
    p.x+=sin(time*.32+position.z*7.)*.12;
    p.y+=cos(time*.38+position.x*5.)*.10;
    shine=.32+.5*pow(.5+.5*sin(time*1.6+position.x*9.),2.);
    gl_PointSize=detail+1.25;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`;
const particleFragment = `
  varying float shine;
  void main(){
    float opacity=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));
    gl_FragColor=vec4(.99,.86,.57,opacity*shine*.58);
  }
`;

const climates = ['forest', 'hills', 'coast', 'wild', 'rain', 'night'];

function Scene({ image, texture, mood, input, quality }: {
  image: string; texture: Texture; mood: string; input: RefObject<CameraInput>; quality: Quality;
}) {
  const material = useRef<ShaderMaterial>(null);
  const dust = useRef<ShaderMaterial>(null);
  const birds = useRef<Group>(null);
  const { viewport, performance } = useThree();
  const detailed = quality === 'high';
  const time = useRef(0);
  const uniforms = useMemo(() => ({
    photo: { value: texture },
    time: { value: 0 },
    climate: { value: climates.indexOf(mood) },
    detail: { value: Number(detailed) },
    crop: { value: [1, 1] },
    framing: { value: 0 },
    pointer: { value: [0, 0] },
  }), [texture, mood, detailed]);
  const particleUniforms = useMemo(() => ({ time: { value: 0 }, detail: { value: Number(detailed) } }), [detailed]);
  const particles = useMemo(() => Float32Array.from({ length: detailed ? 330 : 90 }, (_, index) => {
    const n = Math.sin((index + 1) * 127.1) * 43758.5453;
    return (n - Math.floor(n) - .5) * (index % 3 === 0 ? 11 : index % 3 === 1 ? 6 : 1.5);
  }), [detailed]);
  const aspect = viewport.width / viewport.height;
  const source = texture.image as HTMLImageElement;
  const photoAspect = source.width / source.height;
  const wideSigiriya = aspect > 1.45 && image.endsWith('/sigiriya-landscape.webp');
  const crop = [Math.min(1, aspect / photoAspect) * (wideSigiriya ? .88 : 1), Math.min(1, photoAspect / aspect)];
  const scale = 1.12;
  const renderBudget = useRef(0);

  useFrame(({ camera }, delta) => {
    const direction = input.current;
    time.current += Math.min(.05, delta);
    if (material.current) {
      material.current.uniforms.time.value = time.current;
      material.current.uniforms.crop.value = crop;
      material.current.uniforms.framing.value = wideSigiriya ? .061 : 0;
      material.current.uniforms.pointer.value = [direction.x, direction.y];
    }
    if (dust.current) dust.current.uniforms.time.value = time.current;
    if (birds.current) {
      birds.current.position.x = ((time.current * .32 + 2) % 9) - 4.5;
      birds.current.position.y = .84 + Math.sin(time.current * .33) * .15;
      birds.current.children.forEach((bird, index) => {
        const flap = Math.sin(time.current * 5 + index) * .42;
        bird.children[0].rotation.x = flap;
        bird.children[1].rotation.x = -flap;
      });
    }
    camera.position.x = MathUtils.damp(camera.position.x, direction.x * .19, 2.8, delta);
    camera.position.y = MathUtils.damp(camera.position.y, direction.y * .11 + direction.scroll * .13, 2.8, delta);
    camera.position.z = MathUtils.damp(camera.position.z, 8 - direction.scroll * .58, 2.8, delta);
    camera.lookAt(camera.position.x * .24, camera.position.y * .15, 0);
    renderBudget.current = delta > .026 ? renderBudget.current + delta : Math.max(0, renderBudget.current - delta);
    if (renderBudget.current > .8) {
      performance.regress();
      renderBudget.current = 0;
    }
  });

  return <>
    <mesh>
      <planeGeometry args={[viewport.width * scale, viewport.height * scale, detailed ? 100 : 54, detailed ? 64 : 34]} />
      <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} />
    </mesh>
    <points position={[0, 0, 1.3]}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[particles, 3]} /></bufferGeometry>
      <shaderMaterial ref={dust} uniforms={particleUniforms} vertexShader={particleVertex} fragmentShader={particleFragment} transparent depthWrite={false} />
    </points>
    {mood !== 'rain' && mood !== 'night' && <group ref={birds} position={[0, .9, .88]}>
      {[0, 1, 2, 3].slice(0, detailed ? 4 : 2).map(index => <group key={index} position={[-index * .22, Math.sin(index * 2) * .1, 0]}>
        <mesh position={[-.033, 0, 0]} rotation={[0, 0, -.28]}><planeGeometry args={[.076, .013]} /><meshBasicMaterial color="#223135" side={2} /></mesh>
        <mesh position={[.033, 0, 0]} rotation={[0, 0, .28]}><planeGeometry args={[.076, .013]} /><meshBasicMaterial color="#223135" side={2} /></mesh>
      </group>)}
    </group>}
  </>;
}

function ContextWatch({ onLost, onReady }: { onLost: () => void; onReady: () => void }) {
  const { gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, [gl, onLost]);
  const announced = useRef(false);
  useFrame(() => {
    if (announced.current) return;
    announced.current = true;
    requestAnimationFrame(onReady);
  });
  return null;
}

export default function LivingLandscape({ image, mood, input, quality, playing, software }: {
  image: string; mood: string; input: RefObject<CameraInput>; quality: Quality; playing: boolean; software: boolean;
}) {
  const [status, setStatus] = useState('loading');
  const [texture, setTexture] = useState<Texture>();
  useEffect(() => {
    let active = true;
    const resource = new TextureLoader().load(image, loaded => {
      if (!active) return;
      loaded.colorSpace = SRGBColorSpace;
      setTexture(loaded);
    }, undefined, () => { if (active) setStatus('lost'); });
    return () => { active = false; resource.dispose(); };
  }, [image]);
  if (status === 'lost' || !texture) return null;
  return <div className={`living-canvas ${status}`} aria-hidden="true">
    <Canvas frameloop={playing ? 'always' : 'demand'} camera={{ position: [0, 0, 8], fov: 40 }}
      dpr={software ? .55 : quality === 'high' ? [.85, 1.55] : [.65, 1.05]} gl={{ alpha: false, antialias: false, powerPreference: 'low-power' }}>
      <Scene image={image} texture={texture} mood={mood} input={input} quality={quality} />
      <AdaptiveDpr />
      <ContextWatch onLost={() => setStatus('lost')} onReady={() => setStatus('ready')} />
    </Canvas>
  </div>;
}
