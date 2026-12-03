/** Post-processing: bloom, grain, chromatic split and static tearing. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { R, cam, prFor, scene } from './renderer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
// ---------- post-processing: bloom, then grain, chromatic split and tearing driven by "static"
const rt = new THREE.WebGLRenderTarget(innerWidth * prFor(), innerHeight * prFor(), {
  type: THREE.HalfFloatType,
  samples: 4,
});
export const comp = new EffectComposer(R, rt);
comp.setPixelRatio(prFor());
comp.setSize(innerWidth, innerHeight);
comp.addPass(new RenderPass(scene, cam));
comp.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.45, 2));
comp.addPass(new OutputPass());
export const post = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    stat: { value: 0 },
    hurt: { value: 0 },
    low: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float time,stat,hurt,low;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 uv=vUv;float row=floor(uv.y*120.);float tear=step(1.-stat*stat*.25,h(vec2(row,floor(time*24.))));uv.x+=tear*(h(vec2(row,time))-.5)*.05*stat;
  float ca=.001+stat*.004;vec3 c=vec3(texture2D(tDiffuse,uv+vec2(ca,0.)).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-vec2(ca,0.)).b);
  float g=h(gl_FragCoord.xy+fract(time*13.)*91.);c+=(g-.5)*(.05+stat*.14);c=mix(c,vec3(g*.8),stat*stat*.1);
  float v=smoothstep(.85,.25,length(uv-.5));c*=mix(.25,1.,v);c=mix(c,vec3(.35,0.,0.),hurt*(1.-v)*.85);
  c=mix(c,vec3(dot(c,vec3(.299,.587,.114))),low*.75);c=mix(c,vec3(.3,0.,0.),low*(1.-v)*(.3+.25*sin(time*6.6)));
  c*=1.-stat*.14*step(.5,fract(gl_FragCoord.y*.5));
  gl_FragColor=vec4(c,1.);}`,
});
comp.addPass(post);
