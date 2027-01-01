import{s as e}from"./three.module-SHafY_Uf.js";var t=(function(e,t){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var n=Object.create,r=Object.defineProperty,i=Object.getOwnPropertyDescriptor,a=Object.getOwnPropertyNames,o=Object.getPrototypeOf,s=Object.prototype.hasOwnProperty,c=(e,t,n,o)=>{if(t&&typeof t==`object`||typeof t==`function`)for(var c=a(t),l=0,u=c.length,d;l<u;l++)d=c[l],!s.call(e,d)&&d!==n&&r(e,d,{get:(e=>t[e]).bind(null,d),enumerable:!(o=i(t,d))||o.enumerable});return e};t=((e,t,i)=>(i=e==null?{}:n(o(e)),c(r(i,`default`,{value:e,enumerable:!0}),e)))(t,1);function l(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}function u(e,t){return typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e)?e:t}let d=11/30,f=20/30,p=Object.freeze({start:.1,end:2/30});function m(e={}){return{color:u(e.color,`#ffffff`),secondaryColor:u(e.secondaryColor,`#000000`),size:l(e.size,.5,1.6,1),speed:l(e.speed,.25,2,1),detail:l(e.detail,.25,2,1),density:l(e.density,.125,1,1),starPower:l(e.starPower,0,1,1),sceneContrast:l(e.sceneContrast,.25,2,1),dragLength:l(e.dragLength,0,2,1),backgroundInk:l(e.backgroundInk,0,1,.68),strength:l(e.strength,0,1,1)}}function h(e){let n=2048,r=new Uint8Array(n*32*4),i=[1,8,64,1];for(let t=0;t<32;t++)for(let a=0;a<4;a++){let o=i[a],s=n*t*4+a;if(o===1){for(let t=0;t<n;t++,s+=4)r[s]=255*e()+.5|0;continue}let c=e(),l=c;for(let t=0;t<n;t+=o){let i=t+o===n?c:e();for(let e=0;e<o;e++,s+=4){let t=e/o,n=t*t*(3-2*t);r[s]=255*(l*(1-n)+i*n)+.5|0}l=i}}let a=new t.DataTexture(r,n,32);return a.wrapS=a.wrapT=t.RepeatWrapping,a.generateMipmaps=!0,a.minFilter=t.LinearMipmapLinearFilter,a.magFilter=t.LinearFilter,a.needsUpdate=!0,a}function g(e){let n=new t.InstancedBufferGeometry;n.setIndex([0,1,2,0,2,3]),n.setAttribute(`position`,new t.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));let r=[],i=[];for(let t=0;t<192;t++)r.push(e()*Math.PI*2,e(),e(),e()),i.push(e(),e(),e(),t%2);return n.setAttribute(`scatter`,new t.InstancedBufferAttribute(new Float32Array(r),4)),n.setAttribute(`motion`,new t.InstancedBufferAttribute(new Float32Array(i),4)),n}return e.createImpactTwoEffect=function(e,n={}){let r=m(n),i=new t.Group;i.name=`Impact Frame 2`,i.renderOrder=1e4;let a=203171,o=()=>((a=Math.imul(1664525,a)+0x3c6ef35f|0)>>>0)/4294967296,s=h(o),c=new t.Scene,l=new t.Vector2(1,1),u={subjectDepth:{value:null},useSubject:{value:0},dragLength:{value:1},backgroundInk:{value:.68},viewColor:{value:null},viewDepth:{value:null},lens:{value:new t.Vector4},sceneContrast:{value:1},starPower:{value:1},anchorDepth:{value:0},texel:{value:new t.Vector2},frame:{value:0},extent:{value:l},pixels:{value:1},center:{value:new t.Vector2(.5,.5)},pigmentMap:{value:s},paper:{value:new t.Color},ink:{value:new t.Color},weight:{value:1},scaleArt:{value:1},strength:{value:1},releaseCenter:{value:new t.Vector2(.5,.5)},releaseDepth:{value:0},ribbonTint:{value:new t.Color(`#50bbff`)}},_=new t.BufferGeometry;_.setAttribute(`position`,new t.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));let v=g(o);function y(e,n,r,a){let o=new t.ShaderMaterial({uniforms:u,vertexShader:n,fragmentShader:r,transparent:!0,depthTest:!1,depthWrite:!1,toneMapped:a===0}),s=new t.Mesh(e,o);return s.renderOrder=i.renderOrder+a,s.frustumCulled=!1,c.add(s),s}let b=y(_,`
    uniform vec2 extent,center;
    varying vec2 pos,viewUV;
    void main(){
      viewUV=position.xy*.5+.5;
      pos=((position.xy+1.)*.5-center)*extent;
      gl_Position=vec4(position.xy,0.,1.);
    }`,`
uniform vec2 extent,center;
uniform float frame,scaleArt,weight,strength,pixels;
uniform vec3 paper,ink;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp2(-x*x);}
float darkField(){return (frame<3.||(frame>=5.&&frame<7.)||frame>=9.)?1.:0.;}
vec3 palette(float l){
  return mix(ink,paper,sq(sat(l)));
}

uniform sampler2D pigmentMap;
varying vec2 pos;
const float TAU=6.28318530718;
vec4 brush(float angle,float dist){
  // Avoid a mip seam where atan wraps. Only the angular footprint varies rapidly.
  return textureLod(pigmentMap,vec2(angle,dist),max(0.,log2(800./pixels)));
}

// Read the live view in linear light. A sky without geometry has no depth,
// while emissive / transparent layers can still contribute through color.
uniform sampler2D viewColor,viewDepth;
uniform vec2 texel;
uniform float sceneContrast,starPower,anchorDepth;
uniform vec4 lens;
varying vec2 viewUV;
float luma(vec3 c){
  return sqrt(max(0.,dot(c,vec3(.245,.65,.105))));
}
uniform sampler2D subjectDepth;
uniform float useSubject,dragLength,backgroundInk;
float depthSample(vec2 uv){return textureLod(viewDepth,clamp(uv,0.,1.),0.).r;}
float distanceOf(float z){
  if(lens.z>.5)z=1.-z;
  if(lens.w>.5)return max(lens.x,exp2(z*log2(lens.y+1.))-1.);
  if(lens.w<-.5)return mix(lens.x,lens.y,z);
  return lens.x/max(1.e-8,1.-z*(1.-lens.x/lens.y));
}
float lightAt(vec2 uv){return luma(textureLod(viewColor,clamp(uv,0.,1.),0.).rgb);}
float widthPx(){return 1./max(1.,pixels*scaleArt);}
float plate(float d,float aa){return 1.-smoothstep(-aa,aa,d);}
float masked(float z,vec2 uv){
  if(useSubject<.5)return 0.;
  float m=textureLod(subjectDepth,uv,0.).r;
  return step(1.e-7,abs(m-(1.-lens.z)))*step(abs(m-z),.00000036);
}

bool offScreen(vec2 p){
  return any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.)));
}
// Preserve the scalar cut, taper and dry-nib math at each original tap.
const float minInkDelta=.044;
float dragCut(vec2 pt,float i,float lum,float delta,float prevZ,float zTap,
              float dist,vec4 rake,bool track,inout float draggedLight){
  float d=distanceOf(zTap);
  float jump=abs(prevZ-d)/max(.01,max(prevZ,d));
  float cut=max(smoothstep(.09,.27,delta),smoothstep(.12,.4,jump)*smoothstep(minInkDelta,.091,delta));
  float taper=1.-.042*i;
  float outside=step(min(prevZ,d),dist*1.015);
  float cutout=step(.13,fract(rake.a*4.8+i*(.34+.42*rake.r)));
  float mark=cut*taper*mix(.11,1.,outside)*(.37+.63*cutout);
  if(track){
    float branch=max(masked(zTap,pt),smoothstep(.54,.91,lum)*step(.18,delta));
    draggedLight=max(draggedLight,branch*taper);
  }
  return mark;
}

float printScene(vec2 uv,float z,float y,vec2 pull,float pose,float lane){
  float dist=distanceOf(z);
  #ifdef CLEAR_INK_DEPTH
  float ref=anchorDepth>0.?anchorDepth:dist;
  #else
  float ref=anchorDepth>0.?anchorDepth:distanceOf(depthSample(center));
  #endif
  float nearHit=1.-smoothstep(1.24,2.6,dist/max(.0001,ref));
  float geometry=1.-step(lens.y*.997,dist);
  float level=.52/sceneContrast;
  vec2 px=texel*clamp(pixels/245.,1.45,5.);
  vec2 dx=vec2(px.x,0.),dy=vec2(0.,px.y);
  vec4 taps=vec4(lightAt(uv-dx),lightAt(uv+dx),lightAt(uv-dy),lightAt(uv+dy));
  float gradient=length(taps.xz-taps.yw);
  float outline=0.,outer=0.;
  #ifndef CLEAR_INK_DEPTH
    vec4 dd=vec4(distanceOf(depthSample(uv-dx)),distanceOf(depthSample(uv+dx)),
                 distanceOf(depthSample(uv-dy)),distanceOf(depthSample(uv+dy)));
    vec4 slope=clamp(dd/dist-1.,-.32,.32);
    vec2 curvature=abs(slope.xz+slope.yw);
    // A grid line can have an enormous depth discontinuity on either side
    // but no broad surface. Only keep that jump on a supported boundary.
    float support=dot(1.-smoothstep(vec4(.03),vec4(.16),abs(slope)),vec4(1.));
    float solid=step(2.5,support);
    outline=smoothstep(.035,.19,max(curvature.x,curvature.y))*geometry*solid;
    outer=(1.-solid)*smoothstep(.075,.19,gradient)*step(min(min(dd.x,dd.y),min(dd.z,dd.w)),dist*.93);
  #endif
  float colorEdge=smoothstep(.082,.22,gradient/(.55+y));
  float radius=length(pos);
  float focus=1.-smoothstep(.14,.4,radius);
  // Small luminous branches can have no depth at all. Detect their
  // high-frequency energy before suppressing more distant architecture.
  float spark=smoothstep(.37,.66,y*sceneContrast)*max(1.-geometry,smoothstep(.16,.43,length(taps-y)));
  spark*=focus*smoothstep(.09,.34,length(taps-y)+max(0.,y-.72));
  float edge=max(max(outline,outer),colorEdge*.87);
  // Preserve luminous surfaces and transparent VFX even when there is no
  // depth write. Suppress broad, featureless backgrounds on white paper.
  float bright=smoothstep(level-.055,level+.055,y);
  float peak=smoothstep(.9,1.14,y);
  float surface=bright*geometry*nearHit;
  float relief=bright*step(.13,length(taps-y));
  float body=max(peak,max(surface,relief));
  float exposure=1.-smoothstep(.1,.55,abs(y-.44));
  vec4 rake=brush(lane+.107*pose,.34+.061*pose);
  float q=length(pull);
  vec2 toward=pull/max(.0001,q);
  float tear=pose<1.?.088:pose<2.?.153:pose<3.?.313:pose<5.?.172:pose<6.?.21:pose<9.?.235:.26;
  float lengthInk=tear*dragLength*min(1.,1.85*q)*(.10+.60*rake.g+.77*rake.r);
  float streak=0.;
  float draggedLight=0.;
  // Transport edge fragments towards a different focal point on each beat.
  // The neighbouring color and actual surface depth must disagree first.
  float nib=smoothstep(.11,.47,.33*rake.g+.74*rake.a);
  if(lengthInk>.001&&nib>.05&&backgroundInk>0.){
    vec2 stepUV=toward/extent*(lengthInk/14.);
    vec2 skew=vec2(-toward.y,toward.x)*px*(rake.b-.5);
    float prev=y;
    #ifndef CLEAR_INK_DEPTH
    // A subject mask can seed a branch even if both color cuts are zero.
    bool track=useSubject>.5&&pose<5.&&focus>0.;
    vec2 last=uv;
    #endif
    for(int i=1;i<=14;i+=2){
      vec2 at=vec2(float(i),float(i+1));
      vec2 a=uv+stepUV*at.x+skew*(.55+.048*at.x);
      vec2 b=uv+stepUV*at.y+skew*(.55+.048*at.y);
      if(offScreen(a))break;
      vec2 lum=vec2(lightAt(a),lightAt(b));
      vec2 delta=abs(lum-vec2(prev,lum.x));
      #ifdef CLEAR_INK_DEPTH
      // Equal depths imply zero jump and an outside factor of one.
      // Keep both original luminance differences, taper and off-screen stops.
      vec2 cut=smoothstep(vec2(.09),vec2(.27),delta);
      vec2 cutout=step(vec2(.13),fract(rake.a*4.8+at*(.34+.42*rake.r)));
      vec2 mark=cut*(1.-.042*at)*(.37+.63*cutout);
      streak=max(streak,mark.x);
      if(offScreen(b))break;
      streak=max(streak,mark.y);
      #else
      if(track||max(delta.x,delta.y)>minInkDelta){
        float az=depthSample(a);
        streak=max(streak,dragCut(a,at.x,lum.x,delta.x,distanceOf(depthSample(last)),az,dist,rake,track,draggedLight));
        if(!offScreen(b))streak=max(streak,dragCut(b,at.y,lum.y,delta.y,distanceOf(az),depthSample(b),dist,rake,track,draggedLight));
      }
      if(offScreen(b))break;
      last=b;
      #endif
      prev=lum.y;
    }
  }
  float scratch=smoothstep(.24,.53,streak*nib*(.65+.72*rake.a)*weight);
  float loose=(.21+.79*nearHit)*(.86+.14*exposure);
  float fray=smoothstep(.08,.39,rake.a+.27*rake.g);
  float shell=edge*(.14+.86*fray)*loose;
  float split=smoothstep(.29,.65,rake.a*.67+rake.g*.44);
  float eroded=max(shell,scratch*(.33+.64*split)*(.62+.38*loose));
  float backdrop=sat(backgroundInk*1.34)*eroded;
  float contact=max(spark,focus*smoothstep(.43,.86,draggedLight*nib*weight)*.82);
  // Without a named target, light and range isolate nearby surfaces, even
  // if their materials don't write depth. Keep the contours on both papers.
  #ifndef CLEAR_INK_DEPTH
  if(useSubject<.5)
  #endif
  {
    float base=geometry*(.22+.47*nearHit)*(.72+.54*bright);
    float luminous=(1.-geometry)*smoothstep(.68,.89,y);
    float fill=max(base,luminous);
    return max(max(edge*.98,backdrop),fill*(.74+.26*backgroundInk));
  }
  #ifndef CLEAR_INK_DEPTH
  // Use negative space to punctuate the two white-out drawings.
  if(pose>=3.&&pose<5.){
    float air=pose<4.?.35:.78;
    return max(contact*(pose<4.?.47:.84),max(body*.13*air,backdrop*air));
  }
  if(pose>=9.){
    // Close broad fields, leave isolated lit fragments and broken trails.
    vec2 t=texel*pixels*.018;
    vec4 wide=vec4(lightAt(uv+t),lightAt(uv-t),lightAt(uv+vec2(t.x,-t.y)),lightAt(uv+vec2(-t.x,t.y)));
    float mass=smoothstep(.28,.84,dot(smoothstep(vec4(.39),vec4(.87),wide),vec4(.25)));
    float chips=bright*(1.-mass)*(1.-peak)*max(geometry,.44*colorEdge);
    return max(.78*chips,max(.42*backdrop,.47*backgroundInk*scratch*nearHit*(1.-mass)));
  }
  if(pose==5.)return backdrop*(.47+.26*exp(-abs(pos.y+.09)*9.));
  if(pose>=7.){
    // Find objects in front of their surroundings, including fast-moving
    // fragments silhouetted against a brilliant sky or a bright emitter.
    vec2 span=texel*pixels*.024;
    vec2 diag=vec2(span.x,-span.y);
    vec4 farZ=vec4(distanceOf(depthSample(uv+span)),distanceOf(depthSample(uv-span)),
                   distanceOf(depthSample(uv+diag)),distanceOf(depthSample(uv-diag)));
    float open=dot(smoothstep(vec4(.025),vec4(.083),farZ/dist-1.),vec4(.25));
    float flakes=geometry*nearHit*smoothstep(.26,.74,open)*smoothstep(.17,.55,y);
    return max(max(.68*flakes,peak*.52),backdrop*.45);
  }
  return max(contact,max(body*(.13+.21*peak)*backgroundInk,backdrop));
  #endif
}

// Each arm has a blackletter-cut centre, a combed fringe and an independent
// taper. The hairlines are stationary on a held drawing, not temporal noise.
float arm(vec2 p,float span,float pressure,float seed,float shake){
  float x=abs(p.x)/span;
  if(x>=1.08)return 0.;
  float aa=widthPx()*.82;
  float ripple=sin(46.*x+seed)*span*.011*shake*smoothstep(.045,.22,x)*(1.-smoothstep(.58,1.,x));
  float y=abs(p.y-ripple);
  float taper=pow(max(0.,1.-x*x),1.52)*smoothstep(0.,.21,1.-x);
  float heel=span*pressure*(.024+.032*exp(-16.*x))*taper;
  if(y>heel+span*.15*pressure+aa)return 0.;
  vec4 hair=brush(p.x*.119+seed,.22+seed);
  float fringe=span*pressure*taper*(.012+.069*hair.r)*(.52+.68*hair.g);
  float nib=1.-smoothstep(.6*heel-aa,heel+aa,y);
  float tooth=(.68+.32*hair.r)*(1.-smoothstep(heel*.48-aa,heel+fringe+aa,y));
  return max(nib,tooth*sat(weight))*plate(abs(p.x)-span,aa);
}
float star(vec2 p,vec2 halfSize,float pressure,float seed,float shake){
  return max(arm(p,halfSize.x,pressure,seed,shake),arm(p.yx,halfSize.y,pressure,seed+.286,0.));
}
float daub(vec2 p,float radius,float seed){
  float r=length(p);
  vec4 n=brush(atan(p.y,p.x+.000001)/TAU+seed,.21+seed);
  float d=r/radius-.76-.42*n.b-.18*n.g;
  return max(plate(d-.42*n.r,.07),.48*plate(d-.87*n.r,.16));
}

// A bundle is several ink cuts travelling together, not an evenly spaced
// wheel of rays. The openings, side scratches and tails vary independently.
float wedge(vec2 p,vec2 dir,float breadth,float reach,float seed,float burst){
  float x=dot(p,dir);
  if(x<=.026||x>reach)return 0.;
  float y=dot(p,vec2(-dir.y,dir.x));
  float t=x/reach;
  float w=breadth*(.046+x*(.93+.2*burst))*(1.-smoothstep(.54,1.,t)*.96);
  float c=y/max(.016,w);
  if(abs(c)>1.72)return 0.;
  vec4 bristle=brush(y/(x+.15)*.91+seed,t*.045+.58+seed);
  float aa=widthPx()*.85;
  float edge=w*(.92+weight*(.19*(bristle.g-.5)+.22*(bristle.r-.5)));
  float mark=plate(abs(y)-edge,aa);
  float dry=plate(abs(c-.59)-.038,.006+aa/(w+.001))*.92*smoothstep(.12,.61,x);
  float vein=plate(abs(c+1.19)-.042,aa/(w+.001))*step(.22,bristle.b);
  float chip=smoothstep(.63,.82,bristle.r+.14*bristle.g)*plate(abs(c)-1.51,.05);
  return max(mark*(1.-dry),max(vein,chip*sat(weight)))*plate(x-reach,.024);
}
float blast(vec2 p,float power,float seed){
  float r=length(p);
  float u=atan(p.y,p.x+.000001)/TAU;
  vec4 n=brush(u+seed,.445+seed);
  vec4 f=brush(2.*u-seed,.67+seed);
  float core=(.18+power*.134)*(1.+.14*sin(u*TAU*3.+.3)+.18*sin(u*TAU+1.));
  float ridge=core*(.65+.32*n.b+.24*n.g)+weight*(.21*sq(n.r)+.106*sq(f.r));
  float crown=plate(r-ridge,widthPx());
  float gap=smoothstep(.14,.39,r)*step(.61,f.g)*step(.43,n.r);
  float comb=plate(r-ridge-.23*sq(f.g),widthPx())*step(.62,n.r);
  float rays=0.;
  float span=.072+.55*power;
  rays=max(rays,wedge(p,vec2(-.988,.154),.122*span,1.86,.063,power));
  rays=max(rays,wedge(p,vec2(-.833,-.553),.063*span,1.37,.111,power));
  rays=max(rays,wedge(p,vec2(-.36,.933),.197*span,.94,.222,power));
  rays=max(rays,wedge(p,vec2(.182,-.983),.169*span,1.15,.333,power));
  rays=max(rays,wedge(p,vec2(.59,.807),.087*span,1.17,.455,power));
  rays=max(rays,wedge(p,vec2(.957,.289),.205*span,1.89,.522,power));
  rays=max(rays,wedge(p,vec2(.891,-.454),.099*span,1.44,.663,power));
  rays=max(rays,wedge(p,vec2(-.977,-.213),.028*span,1.84,.875,power));
  rays=max(rays,wedge(p,vec2(.062,.998),.073*span,1.07,.76,power));
  float spray=step(.67,n.a)*smoothstep(.25,.5,r)*plate(r-.29-.65*sq(f.g),.04);
  float hatch=plate(r-.345-.52*sq(n.r),.061)*smoothstep(.17,.41,r)*smoothstep(.26,.88,n.a);
  float fan=max(crown*(1.-gap),max(comb,hatch));
  float cuts=step(.54,f.r)*step(.61,n.g)*smoothstep(.103,.29,r);
  return max(max(fan,spray*weight*.92),rays)*(1.-.9*cuts);
}
// The flare bunches against the scene, implodes for one drawing, then
// reverses direction. Radial fibres stay anchored to the live hit point.
float corona(vec2 p,float radius,float seed){
  float u=atan(p.y,p.x+.000001)/TAU;
  vec4 a=brush(u+seed,.37+seed);
  vec4 b=brush(u*2.-seed,.18+seed);
  float r=length(p)/radius;
  float tooth=.36*a.g+.37*a.r+.25*b.a;
  float outside=.65+tooth+.28*a.b;
  float inside=.68+.16*b.g-.18*a.a;
  float rays=plate(r-outside,widthPx()/radius+.095)*(1.-plate(r-inside,.06));
  float fade=bell((r-.78)*2.8);
  return rays*(.49+.51*a.a)+.16*fade;
}
vec2 starAnchor(vec2 anchor,float margin){
  vec2 room=extent/scaleArt;
  return clamp(anchor,-center*room+margin,(1.-center)*room-margin);
}
void main(){
  vec2 p=pos/scaleArt;
  float pose=floor(frame);
  vec4 source=texture2D(viewColor,viewUV);
  float z=depthSample(viewUV);
  #ifdef CLEAR_INK_DEPTH
  float body=0.;
  #else
  float body=masked(z,viewUV);
  #endif
  // Preserve foreground silhouettes even if they only cover one side.
  float vis=anchorDepth>0.?smoothstep(.69,.91,distanceOf(z)/anchorDepth):1.;
  float rim=0.;
  #ifndef CLEAR_INK_DEPTH
  vec2 stepX=vec2(texel.x,0.)*clamp(pixels/620.,1.,2.);
  vec2 stepY=vec2(0.,texel.y)*clamp(pixels/620.,1.,2.);
  if(useSubject>.5&&body==0.){
    vec2 a=viewUV-stepX,b=viewUV+stepX,c=viewUV-stepY,d=viewUV+stepY;
    rim=max(max(masked(depthSample(a),a),masked(depthSample(b),b)),
            max(masked(depthSample(c),c),masked(depthSample(d),d)));
  }
  #endif
  vec2 pivot=pose<2.?vec2(-.247,.018):pose==2.?vec2(-.223,-.029):pose==3.?vec2(.365,.15):pose==4.?vec2(-.362,.226):vec2(0.);
  vec2 toOrigin=pos-pivot*scaleArt;
  // A short, stepped lens kick transports the real environment. Keep the
  // subject registered to its true silhouette and leave occluders intact.
  float radius=length(p);
  float kick=pose==6.?.129:pose==7.?.089:pose==8.?.057:pose==9.?.03:pose==5.?-.032:0.;
  vec2 ray=pose<5.?toOrigin:pos;
  float lane=atan(ray.y,ray.x+.000001)/TAU;
  vec4 fibre=brush(lane+.11*pose,.21+.043*pose);
  vec2 pull=ray/max(.001,length(ray));
  float ruffle=(.011*(fibre.g-.5)+.028*sq(fibre.r))*(pose==5.?0.:1.);
  vec2 uv=clamp(viewUV+(pull*ruffle-pos*kick)*dragLength*vis*smoothstep(.094,.31,radius)/extent,0.,1.);
  #ifdef CLEAR_INK_DEPTH
  float realInk=printScene(uv,z,lightAt(uv),ray,pose,lane);
  #else
  float realInk=printScene(uv,depthSample(uv),lightAt(uv),ray,pose,lane);
  #endif
  float l=realInk;
  float reverse=0.;
  if(pose<3.){
    vec2 ring=p*vec2(.91,1.);
    ring.x-=.17*ring.y+.19*abs(ring.y);
    float shell=corona(ring,.19,.333);
    shell=max(shell,.76*corona((p-pivot)*vec2(.97,1.15),.109,.541));
    float bolt=smoothstep(.36,.73,luma(source.rgb))*smoothstep(.1,.26,radius);
    // A bright branch remains white in the dark centre and cuts through
    // the lit corona as a negative, without expanding the whole emitter.
    float branch=bolt*smoothstep(.16,.42,abs(lightAt(viewUV+texel*2.)-lightAt(viewUV-texel*2.)));
    l=max(l*(.30+.70*smoothstep(.08,.24,radius)),shell);
    l=max(l,smoothstep(.46,.85,luma(source.rgb))*(1.-smoothstep(.11,.19,radius)));
    l=mix(l,0.,branch*smoothstep(.52,.91,shell));
    l=max(l,star(p-pivot,vec2(.26,.21),1.23,.062,0.));
    reverse=.93*star(p-pivot,vec2(.126,.146),1.42,.19,.37);
    if(pose==2.){
      vec2 at=p-vec2(.068,.092);
      reverse=max(reverse,star(at,vec2(.26,.225),1.62,.42,.39));
      l=max(l,.48*star(at,vec2(.28,.23),1.72,.42,0.));
    }
  }else if(pose<5.){
    if(pose==3.){
      l=max(l,star(p-vec2(-.179,-.092),vec2(.27,.236),1.34,.09,0.));
      l=max(l,star(p-vec2(.355,.113),vec2(.211,.165),1.38,.17,0.));
      l=max(l,star(p-vec2(.439,.202),vec2(.119,.105),1.75,.37,0.));
    }else{
      vec2 at=p-pivot;
      l=max(l,star(at,vec2(.84,.706),1.85,.226,1.12));
      vec2 notch=p-starAnchor(vec2(.483,.227),.15);
      l=max(l,daub(notch,.128,.28));
      reverse=star(notch,vec2(.244,.211),1.33,.37,0.);
    }
  }else if(pose==5.){
    l=max(l,corona(p,.092,.22)*.78);
    l=max(l,star(p,vec2(.192,.175),1.03,.39,0.));
  }else if(pose<9.){
    if(pose==6.){
      float mark=blast(p,.296,.17*pose);
      l=max(realInk*.8,mark);
      vec2 cut=p+vec2(.149,-.048);
      l*=1.-.93*star(cut,vec2(.23,.181),1.38,.528,.44);
      l*=1.-.56*corona(p,.112,.65);
    }else{
      // In one exposure, release the dense dark-field burst to open paper.
      vec2 crossAt=p+vec2(.266,-.042);
      float halo=smoothstep(.134,.372,radius);
      float dash=smoothstep(.51,.87,fibre.r)*smoothstep(.54,.81,fibre.g);
      float pressure=smoothstep(.26,.91,radius)*(pose==7.?.45:.24);
      l=max(realInk*halo,pressure*dash);
      float hollow=corona(p,.158,.12);
      l=max(l,hollow*(pose==7.?.72:.49));
      l=max(l,star(crossAt,vec2(.41,.359),1.67,.07,.72));
      l=max(l,star(p-vec2(.082,-.068),vec2(.145,.22),1.61,.62,0.));
    }
  }
  l=mix(realInk,l*(1.-reverse),starPower*vis);
  float subjectInk=pose<3.||pose==6.||pose==5.||pose>=9.?0.:1.;
  if(pose==5.){
    l=max(l,.67*rim);
    l=mix(l,.11,body*.74);
  }else{
    l=mix(l,1.-subjectInk,rim*.95);
    if(pose==10.)subjectInk=star(p,vec2(.15,.148),1.33,.19,0.)*starPower;
    l=mix(l,subjectInk,body);
  }
  float value=mix(1.-l,l,darkField());
  vec3 original=source.rgb;
  #ifdef TONE_MAPPING
    original=toneMapping(original);
  #endif
  // Carry scene depth into the destination so near geometry can occlude
  // the last stroke before and after live color resumes.
  gl_FragDepth=z;
  gl_FragColor=vec4(mix(original,palette(value),strength),mix(source.a,1.,strength));
  #include <colorspace_fragment>
}

`,0);b.material.blending=t.NoBlending,b.material.depthTest=b.material.depthWrite=!0,b.material.depthFunc=t.AlwaysDepth;let x=b.material,S=new t.ShaderMaterial({uniforms:u,vertexShader:x.vertexShader,fragmentShader:x.fragmentShader,defines:{CLEAR_INK_DEPTH:1},transparent:!0,blending:t.NoBlending,depthFunc:t.AlwaysDepth}),C=y(v,`
uniform vec2 extent,center;
uniform float frame,scaleArt,weight,strength,pixels;
uniform vec3 paper,ink;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp2(-x*x);}
float darkField(){return (frame<3.||(frame>=5.&&frame<7.)||frame>=9.)?1.:0.;}
vec3 palette(float l){
  return mix(ink,paper,sq(sat(l)));
}

attribute vec4 scatter;
attribute vec4 motion;
varying vec2 local;
varying vec3 style;
void main(){
  vec2 dir=vec2(cos(scatter.x),sin(scatter.x));
  float t=sat((frame-6.)*.2);
  bool dust=motion.w<.5;
  float trail=dust?.35:4.+motion.y*23.;
  float w=dust?.0009+.004*pow(scatter.z,3.):.0009+.0018*scatter.z;
  float radial=dust?mix(.029,.88,scatter.y*scatter.y)*(.48+.15*t):.07+(.25+.93*scatter.y)*(.27+t*1.7);
  float alpha=dust?(1.-smoothstep(7.,9.,frame))*(.25+.48*motion.z):step(6.,frame)*(.33+.63*motion.z)*(1.-smoothstep(9.,11.,frame));
  if(!dust)dir.y*=.62;
  local=vec2(position.x*(1.85+trail)-trail,position.y*1.85);
  vec2 d=normalize(dir);
  vec2 offset=mat2(d.x,d.y,-d.y,d.x)*local*w;
  style=vec3(motion.w,trail,alpha);
  vec2 clip=2.*(center-.5)+2.*scaleArt*(dir*radial+vec2(0.,-.044)+offset)/extent;
  gl_Position=vec4(clip,0.,1.);
}
`,`
uniform vec2 extent,center;
uniform float frame,scaleArt,weight,strength,pixels;
uniform vec3 paper,ink;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp2(-x*x);}
float darkField(){return (frame<3.||(frame>=5.&&frame<7.)||frame>=9.)?1.:0.;}
vec3 palette(float l){
  return mix(ink,paper,sq(sat(l)));
}

varying vec2 local;
varying vec3 style;
void main(){
  float speck=1.-smoothstep(.27,1.,length(local*vec2(.81,1.57)));
  float needles=bell(local.y*1.97)*bell((local.x+.35)/style.y)*(1.-smoothstep(.0,.9,local.x));
  float mark=style.x<.5?speck:needles;
  gl_FragColor=vec4(palette(darkField()),sat(mark*style.z*strength*weight));
  #include <colorspace_fragment>
}
`,1),w=y(new t.PlaneGeometry(2,2,64,1),`
uniform vec2 extent,center;
uniform float frame,scaleArt,weight,strength,pixels;
uniform vec3 paper,ink;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp2(-x*x);}
float darkField(){return (frame<3.||(frame>=5.&&frame<7.)||frame>=9.)?1.:0.;}
vec3 palette(float l){
  return mix(ink,paper,sq(sat(l)));
}

uniform vec4 lens;
uniform vec2 releaseCenter;
uniform float releaseDepth;
float projectedDepth(float relative){
  float d=max(lens.x+.0001,releaseDepth*relative);
  float z=relative*.0001;
  if(releaseDepth>0.){
    if(lens.w>.5)z=log2(1.+d)/log2(1.+lens.y);
    else if(lens.w<-.5)z=(d-lens.x)/(lens.y-lens.x);
    else z=(1.-lens.x/d)/(1.-lens.x/lens.y);
  }
  return lens.z>.5?1.-z:2.*z-1.;
}
varying vec2 strip;
void main(){
  float age=max(0.,frame-10.);
  strip=position.xy;
  float x=strip.x*(1.02+.054*age)-age*.018;
  float y=-.111+.13*x+.031*sin(x*7.6+age*.25)+age*.009;
  y+=position.y*(.059-.003*age);
  vec2 clip=2.*(releaseCenter-.5)+2.*scaleArt*vec2(x,y)/extent;
  gl_Position=vec4(clip,projectedDepth(.71),1.);
}
`,`
uniform vec2 extent,center;
uniform float frame,scaleArt,weight,strength,pixels;
uniform vec3 paper,ink;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp2(-x*x);}
float darkField(){return (frame<3.||(frame>=5.&&frame<7.)||frame>=9.)?1.:0.;}
vec3 palette(float l){
  return mix(ink,paper,sq(sat(l)));
}

uniform vec3 ribbonTint;
uniform float starPower;
varying vec2 strip;
void main(){
  float age=max(0.,frame-10.);
  float v=strip.y+.07*sin(strip.x*52.+age)+.028*sin(strip.x*129.-age*.77);
  float ribbon=bell(v*3.6)+.26*bell(v*1.89)+.35*bell((v-.42)*23.);
  float a=(1.-smoothstep(.19,1.,abs(strip.x)))*(1.-smoothstep(.5,10.,age));
  vec3 c=frame<11.?paper:mix(ribbonTint,paper,.79*bell(v*7.));
  if(frame>=11.)a*=.54+.22*sin(strip.x*23.+age);
  gl_FragColor=vec4(c,sat(a*ribbon*strength*starPower*.84));
  #include <colorspace_fragment>
}
`,2);w.material.depthTest=!0;let T=new t.OrthographicCamera(-1,1,1,-1,0,1),E=new t.WebGLRenderTarget(1,1,{depthTexture:new t.DepthTexture(1,1,t.UnsignedIntType)}),D=null,O=new t.Vector4,k=new t.Vector4,A=new t.Vector3,j=new t.Vector3,M=new t.Vector2(.5,.5),N=0,P=!1,F=null,I=null,L=!1,R=!1,z=!1;function B(e){!P&&Number.isFinite(e)&&((N=t.MathUtils.clamp(e,0,f))>=.6666666656666667&&(N=f),Math.abs(N-d)<1e-9&&(N=d),u.frame.value=N*30+1e-6,(u.frame.value<10||N===f)&&(R=!1),i.visible=r.strength>0&&(N<d||r.starPower>0&&N<f))}function V(e={}){P||(Object.assign(r,m({...r,...e})),u.paper.value.set(r.color),u.ink.value.set(r.secondaryColor),u.scaleArt.value=r.size,u.weight.value=r.detail,u.strength.value=r.strength,u.sceneContrast.value=r.sceneContrast,u.starPower.value=r.starPower,u.dragLength.value=r.dragLength,u.backgroundInk.value=r.backgroundInk,v.instanceCount=Math.round(192*r.density),B(N))}let H=e=>Number.isFinite(e?.x)&&Number.isFinite(e?.y)&&Number.isFinite(e?.z);function U(e,t){if(u.center.value.copy(M),u.anchorDepth.value=0,!F||F===e)return null;let n=F.isObject3D;if(n){let n=F;for(;n&&n!==e&&n.visible;)n=n.parent;if(n!==e||!e.visible||!F.layers.test(t.layers))return null;I?A.copy(I):A.setFromMatrixPosition(F.matrixWorld)}else A.copy(F);if(!H(A))return null;W.copy(A).applyMatrix4(t.matrixWorldInverse);let r=-W.z;return!(r>t.near&&r<t.far)||(W.applyMatrix4(t.projectionMatrix),!H(W)||Math.abs(W.x)>1||Math.abs(W.y)>1)?null:(u.center.value.set(.5+.5*W.x,.5+.5*W.y),u.anchorDepth.value=r,n?F:null)}let W=new t.Vector3;function G(e){if(R||(R=!0,(z=u.anchorDepth.value>0)&&j.copy(A),u.releaseCenter.value.copy(u.center.value),u.releaseDepth.value=0),!z)return;W.copy(j).applyMatrix4(e.matrixWorldInverse);let t=-W.z;t<=e.near||t>=e.far?w.visible=!1:(W.applyMatrix4(e.projectionMatrix),u.releaseCenter.value.set(.5+.5*W.x,.5+.5*W.y),u.releaseDepth.value=t)}function K(e,t){e.getCurrentViewport(O);let n=Math.max(1,O.z),r=Math.max(1,O.w),i=Math.min(n,r);l.set(n/i,r/i),u.pixels.value=i,u.texel.value.set(1/n,1/r),u.lens.value.set(t.near,t.far,+!!e.capabilities.reversedDepthBuffer,t.isOrthographicCamera?-1:+!!e.capabilities.logarithmicDepthBuffer)}function q(e){if(!e.visible)return!0;if(e.isLOD||e.castShadow||e.isBatchedMesh||e.isImmediateRenderObject||e.onBeforeRender!==t.Object3D.prototype.onBeforeRender||e.onAfterRender!==t.Object3D.prototype.onAfterRender)return!1;let n=e.material;if(n&&(n.depthWrite!==!1||n.transmission>0||n.onBeforeRender!==t.Material.prototype.onBeforeRender))return!1;for(let t=0;t<e.children.length;t++)if(!q(e.children[t]))return!1;return!0}function J(e,n,i,a){let o=e.getRenderTarget(),s=e.getActiveCubeFace(),l=e.getActiveMipmapLevel(),{autoClear:d,autoClearColor:f,autoClearDepth:p,autoClearStencil:m}=e,h=!1;if(o){let t=e.getContext();k.fromArray(t.getParameter(t.SCISSOR_BOX)),h=t.isEnabled(t.SCISSOR_TEST)}let g=Math.max(1,O.z),_=Math.max(1,O.w);L||=(e.extensions.has(`EXT_color_buffer_float`)&&(E.texture.type=t.HalfFloatType),!0),E.setSize(g,_);try{e.autoClear=e.autoClearColor=e.autoClearDepth=e.autoClearStencil=!0,e.setRenderTarget(E);let r=!n.overrideMaterial&&!e.xr?.isPresenting&&!i.isArrayCamera&&!F?.isObject3D&&q(n);b.material=r?S:x,e.render(n,i),u.useSubject.value=0,u.subjectDepth.value=E.depthTexture;let a=U(n,i);a&&((D??=new t.WebGLRenderTarget(g,_,{depthTexture:new t.DepthTexture(g,_,t.UnsignedIntType)})).setSize(g,_),e.setRenderTarget(D),e.render(a,i),u.subjectDepth.value=D.depthTexture,u.useSubject.value=1,b.material=x)}finally{e.autoClear=d,e.autoClearColor=f,e.autoClearDepth=p,e.autoClearStencil=m,e.setRenderTarget(o,s,l),o&&(o.viewport.equals(O)||e.setViewport(O),o.scissor.equals(k)||e.setScissor(k),o.scissorTest!==h&&e.setScissorTest(h))}if(u.viewColor.value=E.texture,u.viewDepth.value=E.depthTexture,b.visible=C.visible=!0,w.visible=a||u.frame.value>=10&&r.starPower>0,!a&&w.visible&&G(i),a){let t=u.frame.value;try{u.frame.value=10;for(let e of c.children)e.material.colorWrite=e.material.depthWrite=!1;e.autoClear=!1,e.render(c,T)}finally{for(let e of c.children)e.material.colorWrite=!0;b.material.depthWrite=!0,e.autoClear=d,u.frame.value=t}}else e.render(c,T)}return V(),{group:i,settings:r,lifecycle:p,duration:d,visualDuration:f,setOptions:V,seek:function(e){Number.isFinite(e)&&B(e>=d?f:e)},seekVisual:B,setCenter:function(e){!P&&Number.isFinite(e?.x)&&Number.isFinite(e?.y)&&(F=I=null,M.set(t.MathUtils.clamp(e.x,0,1),t.MathUtils.clamp(e.y,0,1)))},setTarget:function(e,n=null){if(P)return;let r=e instanceof t.Object3D;F=r||!e?.isObject3D&&H(e)?e:null,I=r&&H(n)?n:null},render:function(e,t,n){if(P||!i.visible||r.strength<=0||N>=f){e.render(t,n);return}if(K(e,n),N<d){J(e,t,n,!1);return}if(e.render(t,n),R||U(t,n),b.visible=C.visible=!1,w.visible=!0,G(n),!w.visible)return;let a=e.autoClear;try{e.autoClear=!1,e.render(c,T)}finally{e.autoClear=a}},prewarm:async function(e,t,n){if(P)return;e.initTexture(s);let r=b.material,i;try{b.material=S;let t=e.compileAsync(c,T);b.material=x,i=Promise.all([t,e.compileAsync(c,T)])}finally{b.material=r}await i,!P&&n&&(K(e,t),J(e,n,t,!0))},get elapsed(){return Math.min(N,d)},get visualElapsed(){return N},get phase(){return N>=d?`finished`:N>=d-p.end?`ending`:N>=p.start?`active`:`starting`},get finished(){return N>=d},get settled(){return N>=f||N>=d&&r.starPower===0},get particleCount(){return v.instanceCount},update(e){Number.isFinite(e)&&e>0&&N<f&&B(Math.min(f,N+e*r.speed))},reset(){B(0)},dispose(){if(!P){B(f),P=!0,i.removeFromParent(),F=I=null,c.clear(),b.material=x,S.dispose(),E.dispose(),D?.dispose(),s.dispose();for(let e of[b,C,w])e.material.dispose(),e.geometry.dispose()}}}},e.normalizeImpactTwoOptions=m,e})({},e),n=t.createImpactTwoEffect,r=(0,t.normalizeImpactTwoOptions)({color:`#ffffff`,secondaryColor:`#000000`,size:1,speed:1,density:1,detail:1,strength:1,sceneContrast:1,starPower:1,dragLength:1,backgroundInk:.68});function i(e={}){return n({id:`impact-frame-2`},{...r,...e})}export{i as default,r as defaultOptions};