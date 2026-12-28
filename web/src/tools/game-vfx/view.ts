/**
 * 把一次演出畫成圖。
 *
 * 特效的光是「加亮」、煙是一般的半透明，有的還會自己再疊一層光暈，而且一律畫成不透明的整張圖。
 * 要存成透明的動圖時：黑底畫一次、白底再畫一次，兩張的差就是透明度。
 */
import {
  AmbientLight,
  Color,
  DirectionalLight,
  FramebufferTexture,
  GLSL3,
  Mesh,
  NoBlending,
  NoToneMapping,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  RawShaderMaterial,
  Scene,
  SRGBColorSpace,
  type Texture,
  Vector2,
  WebGLRenderer,
} from 'three';
import type { Performance } from './fx';

export interface View {
  yaw: number;
  pitch: number;
  zoom: number;
  x: number;
  y: number;
}
export interface Fit {
  /** 框住的一半寬、一半高 */
  wide: number;
  tall: number;
  /** 框的中心：畫面上往右多少、離地多高 */
  side: number;
  focus: number;
}
export interface Frame {
  width: number;
  height: number;
  view: View;
  /** 在 zoom 1 時剛好框住什麼（特效的單位） */
  fit: Fit;
  /** 底：透明、一個顏色、一張圖 */
  back: string | Texture | null;
  tone: Tone;
  /** 邊緣淡掉的寬度（0～0.5） */
  fade: number;
}
export interface Tone {
  /** 轉色相（度） */
  hue: number;
  saturation: number;
  bright: number;
}
const FOV = 42;

const vertexShader = `in vec3 position; out vec2 uv;
void main(){ uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
/* 顏色照 YIQ 轉色相；輸出乘過透明度的顏色 */
const fragmentShader = `precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D shot,ground; uniform bool see; uniform vec3 tone; uniform vec2 size; uniform float fade;
void main(){
  vec3 b=texture(shot,uv).rgb,g=texture(ground,uv).rgb;
  float a=1.,own=1.;
  if(see){
    vec3 d=clamp(g-b,0.,1.);
    a=max(1.-(d.r+d.g+d.b)/3.,max(b.r,max(b.g,b.b)));
    if(a<.006)a=0.;
  }else{
    /* 有底的時候只改特效的顏色，不改到底 */
    vec3 d=abs(g-b);
    own=smoothstep(0.,.12,max(d.r,max(d.g,d.b)));
  }
  if(a>0.&&(tone.x!=0.||tone.y!=1.||tone.z!=1.)){
    vec3 c=b/a;
    vec3 y=vec3(dot(c,vec3(.299,.587,.114)),dot(c,vec3(.596,-.274,-.322)),dot(c,vec3(.211,-.523,.312)));
    float s=sin(tone.x),k=cos(tone.x);
    y.yz=mat2(k,s,-s,k)*y.yz*tone.y;
    c=vec3(y.x+.956*y.y+.621*y.z,y.x-.272*y.y-.647*y.z,y.x-1.106*y.y+1.703*y.z)*tone.z;
    b=mix(b,clamp(c,0.,1.)*a,own);
  }
  if(see&&fade>0.){
    vec2 q=min(uv,1.-uv)*size/min(size.x,size.y);
    float f=smoothstep(0.,fade,min(q.x,q.y));
    a*=f; b*=f;
  }
  color=vec4(b,a);
}`;

export class Theatre {
  readonly renderer: WebGLRenderer;
  private readonly camera = new PerspectiveCamera(FOV, 1, 0.1, 4000);
  private readonly flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private shots: [FramebufferTexture, FramebufferTexture] | null = null;
  private readonly sheet = new Scene();
  private readonly mix: RawShaderMaterial;
  private readonly corner = new Vector2();

  constructor() {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.setPixelRatio(1);
    this.mix = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      uniforms: {
        shot: { value: null },
        ground: { value: null },
        see: { value: true },
        tone: { value: [0, 1, 1] },
        size: { value: new Vector2() },
        fade: { value: 0 },
      },
    });
    const quad = new Mesh(new PlaneGeometry(2, 2), this.mix);
    quad.frustumCulled = false;
    this.sheet.add(quad);
  }
  private aim(f: Frame) {
    const { camera } = this;
    const { fit, view } = f;
    const tan = Math.tan((FOV * Math.PI) / 360);
    const aspect = f.width / f.height;
    const half = Math.max(fit.tall, fit.wide / aspect) / view.zoom;
    const far = half / tan;
    const { yaw, pitch } = view;
    camera.aspect = aspect;
    camera.near = Math.max(0.02, far / 400);
    camera.far = far * 40 + 2000;
    camera.updateProjectionMatrix();
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * far,
      fit.focus + Math.sin(pitch) * far,
      Math.cos(yaw) * Math.cos(pitch) * far,
    );
    camera.lookAt(0, fit.focus, 0);
    camera.translateX(fit.side - view.x * half * aspect);
    camera.translateY(-view.y * half);
    camera.updateMatrixWorld(true);
  }
  private shotsAt(w: number, h: number) {
    if (this.shots?.[0].image.width !== w || this.shots[0].image.height !== h) {
      for (const s of this.shots ?? []) s.dispose();
      this.shots = [new FramebufferTexture(w, h), new FramebufferTexture(w, h)];
    }
    return this.shots;
  }
  /** 先編好這個特效的著色程式 */
  async warm(show: Performance): Promise<void> {
    show.seek(0, this.camera);
    await this.renderer.compileAsync(sceneOf(show), this.camera);
  }
  /** 畫好的畫布；下一次畫就換掉，要馬上用 */
  draw(show: Performance, time: number, f: Frame): HTMLCanvasElement {
    const { renderer: gl, camera } = this;
    const size = gl.getSize(new Vector2());
    if (size.x !== f.width || size.y !== f.height) gl.setSize(f.width, f.height, false);
    this.aim(f);
    show.seek(time, camera);
    const scene = sceneOf(show);
    const shots = this.shotsAt(f.width, f.height);
    const clear = f.back === null;
    const u = this.mix.uniforms;
    /* 透明：黑底、白底各一張；有底：連底一起畫一張，再單獨畫一張底 */
    const passes = clear ? [BLACK, WHITE] : [f.back, f.back];
    for (const [i, back] of passes.entries()) {
      scene.background = typeof back === 'string' ? new Color(back) : back;
      gl.setRenderTarget(null);
      gl.setClearColor(0x000000, 1);
      gl.clear();
      if (i && !clear) {
        show.stage.visible = false;
        gl.render(scene, camera);
        show.stage.visible = true;
      } else show.draw(gl, scene, camera);
      gl.setRenderTarget(null);
      /* three 以為這張圖已經綁好就不換格子，會抄到另一張去：先換回第 0 格 */
      gl.state.activeTexture(gl.getContext().TEXTURE0);
      gl.copyFramebufferToTexture(shots[i]!, this.corner);
    }
    u.shot!.value = shots[0];
    u.ground!.value = shots[1];
    u.see!.value = clear;
    u.tone!.value = [(f.tone.hue * Math.PI) / 180, f.tone.saturation, f.tone.bright];
    u.size!.value.set(f.width, f.height);
    u.fade!.value = f.fade;
    gl.setClearColor(0x000000, 0);
    gl.clear();
    gl.render(this.sheet, this.flat);
    return gl.domElement;
  }
}
const BLACK = '#000000';
const WHITE = '#ffffff';
const SCENES = new WeakMap<Performance, Scene>();
/** 每一次演出有自己的場景（特效的光暈是照場景記的） */
function sceneOf(show: Performance): Scene {
  let scene = SCENES.get(show);
  if (!scene) {
    scene = new Scene();
    const sun = new DirectionalLight(0xffffff, 0.9);
    sun.position.set(8, 16, 10);
    scene.add(new AmbientLight(0x8899bb, 0.6), sun, show.stage);
    SCENES.set(show, scene);
  }
  return scene;
}
