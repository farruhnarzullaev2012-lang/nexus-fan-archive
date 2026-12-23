export const NOISE = /* glsl */ `
vec3 hash3(vec3 p){
  p = vec3(dot(p,vec3(127.1,311.7,74.7)), dot(p,vec3(269.5,183.3,246.1)), dot(p,vec3(113.5,271.9,124.6)));
  return -1.0 + 2.0*fract(sin(p)*43758.5453123);
}
float noise(vec3 p){
  vec3 i=floor(p), f=fract(p), u=f*f*(3.0-2.0*f);
  return mix(mix(mix(dot(hash3(i),f), dot(hash3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),
                 mix(dot(hash3(i+vec3(0,1,0)),f-vec3(0,1,0)), dot(hash3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
             mix(mix(dot(hash3(i+vec3(0,0,1)),f-vec3(0,0,1)), dot(hash3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),
                 mix(dot(hash3(i+vec3(0,1,1)),f-vec3(0,1,1)), dot(hash3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);
}
float fbm(vec3 p){ float a=0.5,s=0.0; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.03; a*=0.5; } return s; }
`;

export const ENERGY_VERT = /* glsl */ `
uniform float uTime; uniform float uAmp;
varying vec3 vN; varying vec3 vV; varying vec3 vP;
${NOISE}
void main(){
  float n = fbm(position*1.6 + uTime*0.35);
  vec3 p = position + normal*n*uAmp;
  vec4 mv = modelViewMatrix*vec4(p,1.0);
  vP = position; vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix*mv;
}`;

export const ENERGY_FRAG = /* glsl */ `
uniform float uTime; uniform vec3 uColor; uniform vec3 uHot; uniform float uPower;
varying vec3 vN; varying vec3 vV; varying vec3 vP;
${NOISE}
void main(){
  float facing = clamp(dot(normalize(vN),normalize(vV)),0.0,1.0);
  float n = fbm(vP*2.4 + vec3(0.0,uTime*0.5,uTime*0.2));
  float veins = pow(1.0-abs(n)*2.2, 7.0);
  float rim = pow(1.0-facing, 2.2);
  vec3 c = uColor*(0.18+rim*1.3) + uHot*max(veins,0.0)*(0.5+facing)*1.5;
  gl_FragColor = vec4(c*uPower, 1.0);
}`;

/** Instanced light inserts along the timeline with travelling pulses. */
export const PULSE_VERT = /* glsl */ `
attribute float aAlong; varying float vAlong;
void main(){ vAlong=aAlong; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }`;

export const PULSE_FRAG = /* glsl */ `
uniform float uTime; uniform vec3 uColor; varying float vAlong;
void main(){
  float p = pow(0.5+0.5*sin(vAlong*0.22-uTime*1.8), 14.0);
  gl_FragColor = vec4(uColor*(0.45+p*3.2), 1.0);
}`;
