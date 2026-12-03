/** Volumetric flashlight beam (raymarched, clipped by the terrain). */
import * as THREE from 'three';
import { OX, OZ, SB, SITES, SL } from '../world/terrain.js';
import { PI, V3 } from '../core/util.js';
import { cam } from './renderer.js';
import { flash } from './lights.js';
// ---------- flashlight beam: a cone that raymarches in-scattered light and stops at the terrain
const BEAM_L = 16,
  beamGeo = new THREE.ConeGeometry(Math.tan(0.36) * BEAM_L, BEAM_L, 24, 1, true)
    .translate(0, -BEAM_L / 2, 0)
    .rotateX(PI / 2);
export const beamMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uApex: { value: new V3() },
    uAxis: { value: new V3(0, 0, -1) },
    uI: { value: 1 },
    uT: { value: 0 },
    uN: { value: 8 },
    uS: { value: SITES.map(([x, z, r], i) => new THREE.Vector4(x, z, r, SB[i])) },
    uOff: { value: new THREE.Vector2(OX, OZ) },
  },
  vertexShader:
    'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform vec3 uApex,uAxis;uniform float uI,uT,uN;uniform vec4 uS[${SITES.length}];uniform vec2 uOff;varying vec3 vW;
  float H0(vec2 p){float r=-p.y*${SL.toFixed(4)};p+=uOff;return r+sin(p.x*.045)*cos(p.y*.038)*1.6+sin(p.x*.11+p.y*.07)*.5+cos(p.y*.17-p.x*.05)*.3;}
  float Hs(vec2 p){float h=H0(p);for(int i=0;i<${SITES.length};i++){float b=uS[i].w,k=clamp((length(p-uS[i].xy)-uS[i].z)/14.,0.,1.);h=b+(h-b)*k;}return h;}
  void main(){vec3 rd=normalize(vW-cameraPosition);float st=16./uN,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*st,acc=0.;
    for(int i=0;i<8;i++){if(float(i)>=uN)break;vec3 p=vW+rd*(j+float(i)*st);if(p.y<Hs(p.xz))break;vec3 a=p-uApex;float d=length(a);
      float n=.65+.35*sin(p.x*1.7+uT*.6)*sin(p.y*2.1-uT*.4)*sin(p.z*1.9+uT*.5);
      acc+=smoothstep(.94,.993,dot(a/d,uAxis))*n*smoothstep(.3,2.5,d)/(1.+d*d*.025)*exp(-distance(p,cameraPosition)*.034);}
    gl_FragColor=vec4(vec3(1.,.93,.8)*acc*st*uI*.05,1.);}`,
});
export const beam = new THREE.Mesh(beamGeo, beamMat);
beam.position.copy(flash.position);
beam.frustumCulled = false;
cam.add(beam);
export const beamDir = new V3();
