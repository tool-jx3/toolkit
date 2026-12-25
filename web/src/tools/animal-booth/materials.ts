/** 布娃娃的材質：短毛、布、針織、皮、金屬…；花紋與記號在著色器裡畫，換顏色不用重做形狀。 */
import {
  Color,
  MeshStandardMaterial,
  type Texture,
  Vector2,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import type { Mat } from './kit';

export const PRINT_LABEL = {
  plain: '素色',
  stripe: '橫條',
  pin: '直條',
  gingham: '小方格',
  tartan: '蘇格蘭格',
  checker: '棋盤格',
  argyle: '菱格',
  zigzag: '鋸齒',
  dots: '圓點',
  hearts: '愛心',
  stars: '星星',
  flowers: '小花',
  snow: '雪花',
  camo: '迷彩',
  leopard: '豹紋',
  clouds: '染色',
} as const;
export type Print = keyof typeof PRINT_LABEL;
export const PRINTS = Object.keys(PRINT_LABEL) as Print[];

const NOISE = /* glsl */ `
varying vec3 vAt;
varying vec3 vExtra;
uniform vec3 uA, uB, uM1, uM2;
uniform float uPrint, uWrap, uRim;
uniform vec2 uPrintSize;
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float edge(float d){ float w=max(fwidth(d)*.8,1e-4); return 1.-smoothstep(-w,w,d); }
float heart(vec2 p){ p.y+=.32; p.x=abs(p.x);
  if(p.y+p.x>1.) return length(p-vec2(.25,.75))-.35355;
  return sqrt(min(dot(p-vec2(0,1),p-vec2(0,1)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y); }
float star5(vec2 p,float r){ float a=atan(p.x,p.y),s=6.2831853/5.; a=mod(a+s*.5,s)-s*.5; vec2 q=length(p)*vec2(cos(a),abs(sin(a)));
  vec2 e=vec2(r,0.),b=vec2(cos(s*.5),sin(s*.5))*r*.5; vec2 g=b-e; return dot(q-e,normalize(vec2(g.y,-g.x))); }
/* x：換成第二色多少、y：半色（格子交疊、葉子）多少 */
vec2 printAt(vec3 p, float up){
  float around=atan(p.x,p.z)*uWrap;
  vec2 q=vec2(around,p.y);
  if(up>.75) q=p.xz;
  q=q/uPrintSize.x;
  int k=int(uPrint+.5);
  if(k==1) return vec2(edge(abs(fract(q.y*.72)-.5)-.24),0.);
  if(k==2) return vec2(edge(abs(fract(q.x*1.05)-.5)-.17),0.);
  if(k==3){ float a=edge(abs(fract(q.x*.95)-.5)-.25),b=edge(abs(fract(q.y*.95)-.5)-.25); return vec2(a*b,a+b-2.*a*b); }
  if(k==4){ vec2 f=fract(q*.42); float a=edge(abs(f.x-.5)-.2),b=edge(abs(f.y-.5)-.2);
    float t=max(edge(abs(f.x-.08)-.022),edge(abs(f.y-.08)-.022)); return vec2(max(a*b,t),a+b-2.*a*b); }
  if(k==5){ vec2 f=fract(q*.55)-.5; return vec2(edge(-f.x*f.y*9.),0.); }
  if(k==6){ vec2 f=q*vec2(.55,.4); vec2 g=abs(fract(f)-.5); float d=g.x+g.y-.5; vec2 i=floor(vec2(f.x+f.y,f.x-f.y));
    float l=min(abs(fract(f.x+f.y+.5)-.5),abs(fract(f.x-f.y+.5)-.5)); return vec2(edge(d*2.),edge(l-.035)*.8); }
  if(k==7){ float z=abs(fract(q.x*.8)-.5); return vec2(edge(abs(fract(q.y*.62+z*.75)-.5)-.2),0.); }
  float row=floor(q.y*.78); vec2 c=vec2(q.x*.78+mod(row,2.)*.5,q.y*.78); vec2 f=fract(c)-.5;
  if(k==8) return vec2(edge(length(f)-.23),0.);
  if(k==9) return vec2(edge(heart(f*2.3)),0.);
  if(k==10) return vec2(edge(star5(f,.36)),0.);
  if(k==11){ float a=atan(f.y,f.x); float d=length(f)-.27-.075*cos(a*5.); return vec2(edge(d)-edge(length(f)-.085),0.); }
  if(k==12){ float a=mod(atan(f.y,f.x)+.5236,1.0472)-.5236; vec2 s=length(f)*vec2(cos(a),abs(sin(a)));
    float d=max(s.y-.032,s.x-.37); d=min(d,abs(s.y-(s.x-.18)*.9)-.03+step(s.x,.18)+step(.31,s.x)); return vec2(edge(d),0.); }
  if(k==13){ float a=n3(p*.75/uPrintSize.x+3.),b=n3(p*.8/uPrintSize.x+19.); return vec2(edge(.56-a),edge(.58-b)); }
  if(k==14){ vec2 g=c*1.35; vec2 i=floor(g),r=fract(g)-.5; float s=h31(vec3(i,3.)); r+=vec2(s-.5,fract(s*7.)-.5)*.35;
    float a=atan(r.y,r.x)+s*6.; float l=length(r*vec2(1.,1.2)); return vec2(edge(abs(l-.27)-.085+step(.72,sin(a*1.5))*.2),edge(l-.2)*.6); }
  if(k==15) return vec2(smoothstep(.3,.72,n3(p*.5/uPrintSize.x)*.65+n3(p*1.1/uPrintSize.x+7.)*.35),0.);
  return vec2(0.);
}
`;
const GRAIN: Partial<Record<Mat, string>> = {
  /* 短毛：順著往下的細紋 */
  fur: 'n3(p*vec3(4.2,2.4,4.2))*.4+n3(p*vec3(11.,6.,11.))*.6',
  cloth: 'n3(p*8.)*.5+n3(p*17.)*.5',
  denim:
    '.4+.3*sin((p.x+p.y+p.z)*20.)*(1.-smoothstep(.5,1.7,fwidth((p.x+p.y+p.z)*20.)))+n3(p*9.)*.4',
  leather: 'n3(p*3.4)*.6+n3(p*8.)*.4',
  paper: 'n3(p*9.)',
};
const BUMP: Partial<Record<Mat, number>> = { fur: 0.055, cloth: 0.02, denim: 0.03, leather: 0.05 };
const SURFACE: Record<Mat, { rough: number; metal: number; rim: number; env: number }> = {
  fur: { rough: 0.95, metal: 0, rim: 0.34, env: 0.25 },
  cloth: { rough: 0.9, metal: 0, rim: 0.2, env: 0.25 },
  knit: { rough: 0.95, metal: 0, rim: 0.28, env: 0.2 },
  denim: { rough: 0.9, metal: 0, rim: 0.14, env: 0.2 },
  leather: { rough: 0.42, metal: 0, rim: 0.06, env: 0.6 },
  satin: { rough: 0.36, metal: 0.05, rim: 0.3, env: 0.7 },
  metal: { rough: 0.24, metal: 0.85, rim: 0, env: 1.5 },
  plastic: { rough: 0.22, metal: 0, rim: 0.05, env: 0.8 },
  glass: { rough: 0.06, metal: 0, rim: 0.25, env: 1.4 },
  film: { rough: 0.3, metal: 0, rim: 0.5, env: 0.8 },
  glow: { rough: 0.6, metal: 0, rim: 0.3, env: 0.2 },
  paper: { rough: 0.95, metal: 0, rim: 0.04, env: 0.2 },
};

export interface Paint {
  a: string;
  /** 花樣的顏色 */
  b: string;
  m1: string;
  m2: string;
  print: Print;
  printSize: number;
}
export class PlushMaterial extends MeshStandardMaterial {
  readonly own: Record<string, { value: unknown }>;
  constructor(
    readonly kind: Mat,
    face: Texture | null,
    wrap: number,
    /** 臉（頭的座標）或告示牌（自己的座標）的範圍 */
    area: readonly [number, number, number, number] = [0, 0, 1, 1],
  ) {
    const s = SURFACE[kind];
    super({ roughness: s.rough, metalness: s.metal, envMapIntensity: s.env });
    if (kind === 'glass' || kind === 'film') {
      this.transparent = true;
      this.opacity = 0.45;
      this.depthWrite = false;
    }
    this.own = {
      uA: { value: new Color('#fff') },
      uB: { value: new Color('#fff') },
      uM1: { value: new Color('#fff') },
      uM2: { value: new Color('#fff') },
      uPrint: { value: 0 },
      uPrintSize: { value: new Vector2(1, 1) },
      uWrap: { value: wrap },
      uRim: { value: s.rim },
      uFace: { value: face },
      uArea: { value: [...area] },
    };
    const grain = GRAIN[kind];
    const bump = BUMP[kind] ?? 0;
    this.customProgramCacheKey = () => `plush-${kind}-${face ? 1 : 0}`;
    this.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms) => {
      Object.assign(sh.uniforms, this.own);
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute vec3 extra;\nvarying vec3 vAt;\nvarying vec3 vExtra;\nvarying vec3 vUp;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvAt=position; vExtra=extra; vUp=normal;',
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\n${NOISE}\nvarying vec3 vUp;\n${
            face ? 'uniform sampler2D uFace; uniform vec4 uArea;' : ''
          }\nfloat grain(vec3 p){ return ${grain ?? '.5'}; }
float knit(vec3 p){ float a=atan(p.x,p.z)*uWrap*2.1; vec2 q=vec2(a,p.y*1.9); vec2 f=fract(q)-.5; return 1.-smoothstep(.12,.5,abs(f.y+abs(f.x)*.9-.2)); }`,
        )
        .replace(
          '#include <color_fragment>',
          `
  float g0 = grain(vAt);
  vec3 plush = uA;
  if (uPrint > .5) { vec2 pr = printAt(vAt, abs(normalize(vUp).y)); plush = mix(mix(uA, mix(uA,uB,.5), clamp(pr.y,0.,1.)), uB, clamp(pr.x,0.,1.)); }
  float soft = ${kind === 'fur' ? '(g0-.5)*.24' : '0.'};
  plush = mix(plush, uM1, edge(vExtra.x + soft));
  plush = mix(plush, uM2, edge(vExtra.y + soft));
  ${kind === 'fur' ? 'plush *= .93 + .14*g0;' : ''}
  ${kind === 'cloth' || kind === 'denim' || kind === 'paper' ? 'plush *= .95 + .1*g0;' : ''}
  ${kind === 'knit' ? 'float kn=knit(vAt); plush *= .8 + .24*kn;' : ''}
  plush *= mix(.55, 1., vExtra.z);
  diffuseColor.rgb = plush;
  ${
    face
      ? 'vec2 fu=(vAt.xy-uArea.xy)/uArea.zw; vec4 fc=texture2D(uFace,fu); fc.a*=smoothstep(.02,.3,vUp.z)*step(0.,fu.x)*step(fu.x,1.)*step(0.,fu.y)*step(fu.y,1.); diffuseColor.rgb=mix(diffuseColor.rgb,fc.rgb,fc.a);'
      : ''
  }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
  ${
    bump || kind === 'knit'
      ? `{ float hh = ${kind === 'knit' ? 'kn*.16' : `g0*${bump.toFixed(3)}`};
    ${face ? 'hh *= 1.-fc.a;' : ''}
    vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1);
    vec3 gr=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2); float far=clamp(abs(dt)*60.,0.,1.);
    normal=normalize(abs(dt)*normal-gr*1.); }`
      : ''
  }`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
  { float ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    ${
      kind === 'glow'
        ? 'outgoingLight=diffuseColor.rgb*(.82+.38*ndv);'
        : kind === 'metal'
          ? 'outgoingLight+=diffuseColor.rgb*.3;'
          : 'outgoingLight+=diffuseColor.rgb*pow(1.-ndv,2.6)*uRim;'
    }
    ${kind === 'glass' ? 'diffuseColor.a=mix(.85,.2,ndv);' : kind === 'film' ? 'diffuseColor.a=mix(.95,.6,ndv);' : ''} }
#include <opaque_fragment>`,
        );
    };
  }
  paint(p: Paint): void {
    const of = <T>(name: string): { value: T } => this.own[name] as { value: T };
    of<Color>('uA').value.set(p.a);
    of<Color>('uB').value.set(p.b);
    of<Color>('uM1').value.set(p.m1);
    of<Color>('uM2').value.set(p.m2);
    of<number>('uPrint').value = PRINTS.indexOf(p.print);
    of<Vector2>('uPrintSize').value.set(p.printSize, 1);
  }
}
