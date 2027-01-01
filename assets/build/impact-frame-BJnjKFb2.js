import{s as e}from"./three.module-SHafY_Uf.js";import{t}from"./game-vfx-DNRgqgGk.js";var n=(function(e){return Object.defineProperty(e,Symbol.toStringTag,{value:`Module`}),Object.freeze({threshold:.5,softness:.05,strokeLength:.65,inkDensity:.65,backgroundSuppression:.35,starSize:1,starStrength:1,sequence:Object.freeze([Object.freeze({pose:`silhouette`,mode:`inverted`,durationMs:2e3/30,intensity:1}),Object.freeze({pose:`tear`,mode:`monochrome`,durationMs:2e3/30,intensity:1}),Object.freeze({pose:`burst`,mode:`inverted`,durationMs:2e3/30,intensity:1}),Object.freeze({pose:`clean`,mode:`monochrome`,durationMs:1e3/30,intensity:1}),Object.freeze({pose:`release`,mode:`inverted`,durationMs:1e3/30,intensity:1}),Object.freeze({pose:`detonate`,mode:`inverted`,durationMs:2e3/30,intensity:1}),Object.freeze({pose:`shock`,mode:`monochrome`,durationMs:2e3/30,intensity:1})])}),e.buildImpactFramePass=function(e,t,n,r,i){let a=n,o=!1,s=!1,c=0,l=!1,u=a.sequence.reduce((e,t)=>e+t.durationMs,0)/1e3,d=i(e),f=null,p=[`silhouette`,`tear`,`burst`,`cut`,`echo`,`clean`,`release`,`detonate`,`shock`],m={large:[1.25,1.6],medium:[.65,.8/.65],small:[.45,.55/.45],release:[.38,.4/.38]},h=(e,t,n)=>[e,t,...m[n]],g=[[h(-.5,.3,`large`),h(.28,.22,`small`),h(-.12,-.34,`small`)],[h(-.5,.32,`large`),h(.36,.35,`small`),h(-.12,-.36,`small`)],[h(-.48,-.27,`large`),h(.34,.27,`medium`),h(-.19,.38,`small`),h(.3,-.23,`small`)],[h(.34,.28,`small`)],[h(-.42,.26,`medium`),h(.28,.26,`small`)],[],[h(0,0,`release`)],[],[]],_=[[],[1],[],[0],[1],[],[],[],[]],v=[new e.Vector4(.99643761,-.08433332,1.23750007,.11535157),new e.Vector4(.70375681,.71044093,.90156251,.05857422),new e.Vector4(-.19626616,.98055065,.9921875,.1050586),new e.Vector4(-.68895471,.72480434,1.30624998,.06139648),new e.Vector4(-.99256331,.12172943,1.59843755,.04894531),new e.Vector4(-.73798954,-.67481214,1.38125002,.1072168),new e.Vector4(.13961948,-.99020523,1.45234382,.10007813),new e.Vector4(.72094357,-.69299376,1.61874998,.07617188)],y={tInput:{value:null},tSubject:{value:null},hasSubject:{value:0},threshold:{value:a.threshold},softness:{value:a.softness},intensity:{value:0},inverted:{value:0},strokeLength:{value:a.strokeLength},inkDensity:{value:a.inkDensity},backgroundSuppression:{value:a.backgroundSuppression},starSize:{value:a.starSize},starStrength:{value:a.starStrength},stars:{value:Array.from({length:4},()=>new e.Vector4)},reverseStars:{value:[0,0,0,0]},terminalRays:{value:v},frame:{value:0},center:{value:new e.Vector2(.5,.5)},attackDirection:{value:new e.Vector2},resolution:{value:new e.Vector2(1,1)}},b=`
      in vec2 vUv;
      out vec4 outColor;
      uniform sampler2D tInput,tSubject;
      uniform float hasSubject,threshold,softness,intensity,inverted,strokeLength,inkDensity,frame,backgroundSuppression,starSize,starStrength;
      uniform vec2 center,resolution,attackDirection;
      uniform vec4 stars[4];
      uniform float reverseStars[4];
      uniform vec4 terminalRays[8];
      float hash(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
      float luma(vec2 uv){vec3 c=textureLod(tInput,clamp(uv,vec2(0.0),vec2(1.0)),0.0).rgb;return dot(max(c,vec3(0.0)),vec3(.2126,.7152,.0722));}
      float classify(float l){return softness<=0.0?step(threshold,l):smoothstep(threshold-softness*.5,threshold+softness*.5,l);}
      float subject(vec2 uv){if(hasSubject<.5||any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return 0.0;return textureLod(tSubject,uv,0.0).r;}
      float markFromLuma(vec2 uv,float l,vec2 scale){
        float focus=1.0-smoothstep(.06,.34,length((uv-center)*scale));
        float light=classify(l)*mix(1.0,clamp(smoothstep(1.1,2.8,l)+focus*.85,0.0,1.0),frame>4.5?.9:backgroundSuppression);
        return max(subject(uv),light);
      }
      float mark(vec2 uv,vec2 scale){
        if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return 0.0;
        return markFromLuma(uv,luma(uv),scale);
      }`,x=`
      // Environment seeds come from local contrast BEFORE background reduction.
      // Confirm the gradient at a wider scale to reject thin grid lines.
      // Bit-exact early-out skips wide fetches along flat or axis-aligned edges.
      float environmentEdgeC(vec2 uv,float c,vec2 px){
        if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return 0.0;
        float left=luma(uv-vec2(px.x,0.0)),right=luma(uv+vec2(px.x,0.0));
        float down=luma(uv-vec2(0.0,px.y)),up=luma(uv+vec2(0.0,px.y));
        float lo=min(c,min(min(left,right),min(down,up)));
        float hi=max(c,max(max(left,right),max(down,up)));
        float diff=hi-lo;
        if(diff<=.008)return 0.0;
        float denom=max(hi+lo,.04);
        float contrast=diff/denom;
        if(contrast<=.02)return 0.0;
        float dxNear=right-left,dyNear=up-down;
        float ax=abs(dxNear),ay=abs(dyNear);
        float dirThresh=.015*denom;
        if(max(ax,ay)<=dirThresh)return 0.0;
        float dirX=0.0,dirY=0.0;
        if(ax>dirThresh){
          float wx=luma(uv+vec2(px.x*3.0,0.0))-luma(uv-vec2(px.x*3.0,0.0));
          dirX=min(ax,max(0.0,sign(dxNear)*wx));
        }
        if(ay>dirThresh){
          float wy=luma(uv+vec2(0.0,px.y*3.0))-luma(uv-vec2(0.0,px.y*3.0));
          dirY=min(ay,max(0.0,sign(dyNear)*wy));
        }
        float directional=max(dirX,dirY)/denom;
        return smoothstep(.008,.025,diff)*smoothstep(.02,.12,contrast)*smoothstep(.015,.08,directional);
      }
      float environmentEdge(vec2 uv,vec2 px){
        if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))return 0.0;
        return environmentEdgeC(uv,luma(uv),px);
      }`,S=`
      vec3 brushProfile(float angle,float lane,float pose,float shape){
        float group=hash(lane+pose*19.0);
        float fine=hash(floor(angle*190.0)+pose*71.0);
        float reach=strokeLength*.21*shape*(.2+.8*group)*(.78+.22*fine);
        return vec3(group,fine,reach);
      }
      float brushTaper(float t,float fine){return 1.0-t*(.35+.4*fine);}
      float brushCut(float group){return step(.3*(1.0-inkDensity),group);}
      float brushTip(float t,float laneCoordinate,float laneAA){
        // Narrow the existing stroke lane, never add another spike distribution.
        if(t<=.75)return 1.0;
        float halfWidth=.5*clamp((1.0-t)/.25,0.0,1.0);
        float across=abs(fract(laneCoordinate)-.5);
        return 1.0-smoothstep(max(0.0,halfWidth-laneAA),halfWidth+laneAA,across);
      }`,C=`
      // Interpolated, footprint-filtered fibers: fixed within a pose, never
      // screen-pixel hash teeth. All widths scale with the authored star.
      float fiberNoiseFw(float x,float phase,float fwx){
        float cell=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
        float n=mix(hash(cell+phase*113.0),hash(cell+1.0+phase*113.0),f);
        return mix(n,.5,smoothstep(.35,1.0,fwx));
      }
      float brushArmFast(vec2 p,float halfSpan,float phase,float inkWeight,float compact,float fwx,float fwy){
        float invSpan=1.0/max(halfSpan,.0001);
        float u=abs(p.x)*invSpan;
        if(u>=1.0)return 0.0;
        float aa=max(fwy,.5/max(1.0,min(resolution.x,resolution.y)));
        float armThickness=mix(.03,.14,inkWeight)*compact,heartThickness=mix(.035,.09,inkWeight)*compact;
        float fringeCoef=mix(.07,.14,inkWeight)*compact;
        float across=abs(p.y);
        if(across>halfSpan*(armThickness+heartThickness+fringeCoef)+aa)return 0.0;
        float endWidth=pow(clamp((1.0-u)/.25,0.0,1.0),.6);
        float taper=pow(max(0.0,1.0-u*u),1.7)*endWidth;
        float halfWidth=halfSpan*(armThickness+heartThickness*exp(-u*9.0))*taper;
        float maxFringe=halfSpan*fringeCoef*taper;
        if(across>halfWidth+maxFringe+aa)return 0.0;
        float grain=fiberNoiseFw(p.x*240.0,phase,fwx*240.0);
        float groups=fiberNoiseFw(p.x*47.0,phase+7.0,fwx*47.0);
        float fringeWidth=maxFringe*(.3+.7*grain)*(.8+.2*groups);
        float solid=1.0-smoothstep(halfWidth*.55,halfWidth+aa,across);
        float fibers=(1.0-smoothstep(halfWidth*.5,halfWidth+fringeWidth+aa,across))*(.65+.35*grain);
        // A pixel-sized cap replaces the broad opacity fade: pointed, not shorter.
        float tip=1.0-smoothstep(1.0-aa*invSpan,1.0,u);
        return max(solid,fibers)*tip;
      }
      float fourPoint(vec2 p,float span,float phase,float inkWeight,float compact){
        vec2 dp=fwidth(p);
        float h=brushArmFast(p,span*.5,phase,inkWeight,compact,dp.x,dp.y);
        float v=brushArmFast(p.yx,span*.5,phase+17.0,inkWeight,compact,dp.y,dp.x);
        return 1.0-(1.0-h)*(1.0-v);
      }
      float starInkPatch(vec2 p,float span,float phase){
        float r2=dot(p,p),maxR=span*.805;
        if(r2>maxR*maxR)return 0.0;
        float r=sqrt(r2),angle=r>.00001?atan(p.y,p.x):0.0;
        // Periodic direction noise avoids a seam at atan's wrap.
        float groups=.5+.25*sin(angle*7.0+phase)+.25*sin(angle*13.0-phase);
        float reach=span*(.44+.36*groups);
        if(r>=reach)return 0.0;
        float fibers=.5+.5*sin(angle*45.0+sin(angle*19.0)*2.0+phase);
        float angleFw=(abs(p.x)+abs(p.y))/(max(r2,.000001)*max(1.0,min(resolution.x,resolution.y)));
        fibers=mix(fibers,.5,smoothstep(.35,1.0,angleFw*45.0));
        float wash=1.0-smoothstep(span*.22,reach,r);
        float brush=1.0-smoothstep(span*.3,reach*(.7+.3*fibers),r);
        float density=wash*.55+brush*(.45+.65*fibers);
        return 1.0-exp(-density*3.8);
      }`,w=t=>new e.ShaderMaterial({glslVersion:e.GLSL3,uniforms:y,vertexShader:`out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,fragmentShader:t,depthTest:!1,depthWrite:!1,blending:e.NoBlending,toneMapped:!1}),T=w(`
      in vec2 vUv;
      out vec4 outColor;
      uniform sampler2D tInput;
      void main(){outColor=textureLod(tInput,vUv,0.0);}`),E=w(`${b}${C}
      void main(){
        vec4 source=textureLod(tInput,vUv,0.0);
        if(intensity<=0.0){outColor=source;return;}
        vec2 scale=resolution/max(1.0,min(resolution.x,resolution.y));
        float ink;
        if(frame>5.5){
          vec2 px=1.2/max(resolution,vec2(1.0));
          float gx=mark(vUv+vec2(px.x,0.0),scale)-mark(vUv-vec2(px.x,0.0),scale);
          float gy=mark(vUv+vec2(0.0,px.y),scale)-mark(vUv-vec2(0.0,px.y),scale);
          ink=smoothstep(.12,.7,length(vec2(gx,gy)))*.32;
          if(starStrength>0.0&&stars[0].z>0.0){
            vec2 p=vUv*scale-center*scale;
            float span=stars[0].z*starSize,phase=frame*3.0;
            float star=fourPoint(p/vec2(max(stars[0].w,.1),1.0),span,phase,0.0,.8);
            ink=mix(ink,max(ink,star),starStrength);
          }
        }else{
          float body=subject(vUv);
          float l=dot(max(source.rgb,vec3(0.0)),vec3(.2126,.7152,.0722));
          float base=max(body,classify(l)*mix(1.0,clamp(smoothstep(1.1,2.8,l)+(1.0-smoothstep(.06,.34,length((vUv-center)*scale)))*.85,0.0,1.0),.9));
          ink=max(body,smoothstep(.18,.66,base));
        }
        float paper=1.0-clamp(ink,0.0,1.0);
        float bw=mix(paper,1.0-paper,inverted);
        outColor=vec4(mix(source.rgb,vec3(bw),intensity),source.a);
      }`),D=w(`${b}${x}${S}${C}
      void main(){
        vec4 source=textureLod(tInput,vUv,0.0);
        if(intensity<=0.0){outColor=source;return;}
        vec2 scale=resolution/max(1.0,min(resolution.x,resolution.y));
        float body=subject(vUv);
        if(body>=1.0){
          outColor=vec4(mix(source.rgb,vec3(inverted),intensity),source.a);
          return;
        }
        vec2 delta=(vUv-center)*scale;
        float radius=length(delta);
        vec2 direction=length(attackDirection)>.001?normalize(attackDirection*scale):delta/max(radius,.00001);
        // One target per authored pose keeps the subject's stroke field coherent.
        // Inverse radial sampling draws source edges closer to that star; the
        // solid source remains untouched. No nearest-star seams or long hair fans.
        bool hasPullStar=starStrength>0.0&&stars[0].z>0.0;
        vec2 pullAnchor=clamp(center*scale+stars[0].xy,vec2(.08),scale-vec2(.08));
        vec2 toward=pullAnchor-vUv*scale;
        float starDistance=length(toward);
        if(hasPullStar)direction=toward/max(starDistance,.00001);
        vec2 tangent=vec2(-direction.y,direction.x);
        float shape=frame<.5?.16:frame<1.5?.85:frame<2.5?1.0:frame<3.5?.1:.32;
        float angle=hasPullStar?(starDistance>.00001?atan(toward.y,toward.x):0.0):radius>.00001?atan(delta.y,delta.x):0.0;
        float laneCoordinate=hasPullStar||length(attackDirection)<.001?angle*38.0:dot(delta,tangent)*240.0;
        vec2 laneOrigin=hasPullStar?toward:delta;
        float laneFootprint=hasPullStar||length(attackDirection)<.001?38.0*(abs(laneOrigin.x)+abs(laneOrigin.y))/max(dot(laneOrigin,laneOrigin),.000001):240.0*(abs(tangent.x)+abs(tangent.y));
        float lane=floor(laneCoordinate),laneAA=clamp(laneFootprint/max(1.0,min(resolution.x,resolution.y)),.001,.25);
        vec3 brush=brushProfile(angle,lane,frame,shape);
        float group=brush.x,fine=brush.y,reach=brush.z;
        float srcLuma=dot(max(source.rgb,vec3(0.0)),vec3(.2126,.7152,.0722));
        float base=max(body,classify(srcLuma)*mix(1.0,clamp(smoothstep(1.1,2.8,srcLuma)+(1.0-smoothstep(.06,.34,radius))*.85,0.0,1.0),backgroundSuppression));
        float ink=base;
        float environment=0.0;
        float envWeight=1.0-backgroundSuppression;
        bool environmentEnabled=backgroundSuppression<1.0;
        bool envStillUseful=environmentEnabled&&smoothstep(.18,.66,ink)<envWeight;
        vec2 envPx=max(vec2(1.0),vec2(min(resolution.x,resolution.y)/540.0))/resolution;
        if(envStillUseful){
          environment=environmentEdgeC(vUv,srcLuma,envPx);
          if(environment>=.65)envStillUseful=false;
        }
        float cutBase=brushCut(group);
        if(reach>.00001&&cutBase>.5&&ink<.66){
          vec2 stepDir=direction/scale;
          for(int i=1;i<=16;i++){
            float t=float(i)/16.0;
            float taper=brushTaper(t,fine);
            if(taper<=ink&&(!envStillUseful||taper<=environment))break;
            float tip=brushTip(t,laneCoordinate,laneAA);
            if(tip<=0.0)continue;
            float maxStep=taper*tip;
            bool needMark=maxStep>ink;
            bool needEnv=envStillUseful&&maxStep>environment;
            if(!needMark&&!needEnv)continue;
            vec2 uv=vUv-stepDir*(reach*t);
            if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))continue;
            float l=luma(uv);
            if(needMark){
              ink=max(ink,markFromLuma(uv,l,scale)*maxStep);
              if(ink>=.66)break;
              if(envStillUseful&&smoothstep(.18,.66,ink)>=envWeight){envStillUseful=false;needEnv=false;}
            }
            if(needEnv){
              environment=max(environment,environmentEdgeC(uv,l,envPx)*maxStep);
              if(environment>=.65)envStillUseful=false;
            }
          }
        }
        // A solid subject is never eroded by the brush pattern.
        ink=max(body,smoothstep(.18,.66,ink));
        if(environmentEnabled)ink=max(ink,smoothstep(.12,.65,environment)*envWeight);
        if(starStrength>0.0){for(int i=0;i<4;i++){
          if(stars[i].z>0.0){
            bool hitStar=frame>5.5&&frame<6.5;
            vec2 anchor=hitStar?center*scale:clamp(center*scale+stars[i].xy,vec2(.08),scale-vec2(.08));
            vec2 p=vUv*scale-anchor;
            float span=stars[i].z*starSize,phase=float(i)+frame*3.0;
            // Dark authored stars have a broader ink body; inversion alone
            // still complements exactly. Release keeps its own compact profile.
            float inkWeight=frame>.5&&frame<1.5&&i==0?1.0:0.0;
            float bodyWeight=hitStar?.8:reverseStars[i]>.5?2.2:mix(1.7,1.0,smoothstep(.45,1.25,stars[i].z));
            float star=fourPoint(p/vec2(max(stars[i].w,.1),1.0),span,phase,inkWeight,bodyWeight);
            // An opposite-color star needs its own ink surround to read on paper.
            // This local cutout is independent of the global frame inversion.
            float composed=reverseStars[i]>.5?mix(max(ink,starInkPatch(p,span,phase)),0.0,star):max(ink,star);
            // The hit marker is deliberately on the subject, so let it remain
            // visible there; only decorative stars avoid covering the subject.
            ink=mix(ink,composed,starStrength*(hitStar?1.0:1.0-body));
          }
        }}
        float paper=1.0-clamp(ink,0.0,1.0);
        float bw=mix(paper,1.0-paper,inverted);
        outColor=vec4(mix(source.rgb,vec3(bw),intensity),source.a);
      }`),O=w(`${b}${x}${S}
      // Authored terminal poses: uniform cBuffer rays + analytic 8-bit ray-segment
      // culling skips 100% of ray/core math across ~75% of pixels during the 16-tap walk.
      float terminalBlastMasked(vec2 p,float aa,bool shock,float maxScale,float expansion,int rayMask,bool checkCore){
        float core=0.0;
        if(checkCore){
          float r=length(p);
          float coreRadius=shock?.4:.275;
          if(r<coreRadius*1.045+aa){
            float a=r>.00001?atan(p.y,p.x):0.0;
            float edge=coreRadius*(1.0+.025*sin(a*3.0+.7)+.018*sin(a*7.0-1.2));
            core=1.0-smoothstep(edge-aa,edge+aa,r);
            if(shock&&core>=1.0)return 0.0;
            if(!shock&&core>=1.0)return 1.0;
          }
        }
        float raysVal=0.0;
        if(rayMask!=0){
          for(int i=0;i<8;i++){
            if((rayMask&(1<<i))==0)continue;
            vec4 ry=terminalRays[i];
            float len=ry.z*maxScale;
            float along=dot(p,ry.xy);
            if(along<0.0||along>=len+aa)continue;
            float w=ry.w*expansion;
            float across=abs(p.x*(-ry.y)+p.y*ry.x);
            if(across>=w+aa)continue;
            float opening=mix(.2,1.0,clamp(along/.8,0.0,1.0));
            float remaining=clamp(1.0-along/len,0.0,1.0);
            float endWidth=pow(clamp(remaining/.35,0.0,1.0),.65);
            float halfWidth=w*opening*pow(remaining,.22)*endWidth;
            if(across>=halfWidth+aa)continue;
            float beam=(1.0-smoothstep(halfWidth-aa,halfWidth+aa,across))*(1.0-smoothstep(len-aa,len+aa,along));
            raysVal=max(raysVal,beam);
          }
        }
        return shock?raysVal*(1.0-core):max(core,raysVal);
      }
      float terminalInk(vec2 p,vec2 scale,bool shock){
        float aa=1.2/max(1.0,min(resolution.x,resolution.y));
        float expansion=shock?1.45:1.0;
        float maxScale=max(scale.x,scale.y)*expansion;
        float coreRadius=shock?.4:.275;
        float radius=length(p);
        float base=terminalBlastMasked(p,aa,shock,maxScale,expansion,255,radius<coreRadius*1.045+aa);
        if(strokeLength<=0.0)return base;
        float edgeBand=smoothstep(coreRadius*.78,coreRadius*1.02,radius);
        if(edgeBand<=0.0)return base;
        float angle=radius>.00001?atan(p.y,p.x):0.0;
        vec2 radial=p/max(radius,.00001);
        float laneCoordinate=angle*38.0;
        float laneAA=clamp(38.0*(abs(p.x)+abs(p.y))/(max(dot(p,p),.000001)*max(1.0,min(resolution.x,resolution.y))),.001,.25);
        vec3 brush=brushProfile(angle,floor(laneCoordinate),2.0,shock?2.2:1.6);
        float group=brush.x,fine=brush.y,reach=brush.z;
        float erosion=reach*(.18+.25*fine)*edgeBand;
        vec2 tangent=vec2(-radial.y,radial.x);
        float tangOff=(fine-.5)*.09*strokeLength*edgeBand;
        vec2 bristled=p+tangent*tangOff;
        // Pre-cull which of the 8 rays & core can intersect segment bristled - radial*d for d in [-erosion, reach-erosion].
        float dMin=-erosion,dMax=reach-erosion;
        bool canHitCore=(radius-reach<=coreRadius*1.045+abs(tangOff)+aa);
        int activeRays=0,rayCount=0;
        vec4 sLine=vec4(0.0);
        vec2 sDim=vec2(0.0);
        for(int i=0;i<8;i++){
          vec4 ry=terminalRays[i];
          float len=ry.z*maxScale;
          float w=ry.w*expansion;
          float a0=dot(bristled,ry.xy),da=dot(radial,ry.xy);
          float aA=a0-dMin*da,aB=a0-dMax*da;
          if(max(aA,aB)<0.0||min(aA,aB)>=len+aa)continue;
          float c0=bristled.x*(-ry.y)+bristled.y*ry.x,dc=radial.x*(-ry.y)+radial.y*ry.x;
          float cA=c0-dMin*dc,cB=c0-dMax*dc;
          if(min(cA,cB)>=w+aa||max(cA,cB)<=-(w+aa))continue;
          activeRays|=(1<<i);
          rayCount++;
          sLine=vec4(a0,da,c0,dc);
          sDim=vec2(len,w);
        }
        bool singleRayFast=(rayCount==1&&!canHitCore);
        float ink=0.0;
        if(singleRayFast){
          float along=sLine.x+erosion*sLine.y;
          if(along>=0.0&&along<sDim.x+aa){
            float across=abs(sLine.z+erosion*sLine.w);
            if(across<sDim.y+aa){
              float opening=mix(.2,1.0,clamp(along/.8,0.0,1.0));
              float remaining=clamp(1.0-along/sDim.x,0.0,1.0);
              float halfWidth=sDim.y*opening*pow(remaining,.22)*pow(clamp(remaining/.35,0.0,1.0),.65);
              if(across<halfWidth+aa)ink=(1.0-smoothstep(halfWidth-aa,halfWidth+aa,across))*(1.0-smoothstep(sDim.x-aa,sDim.x+aa,along));
            }
          }
        }else if(activeRays!=0||canHitCore){
          ink=terminalBlastMasked(bristled+radial*erosion,aa,shock,maxScale,expansion,activeRays,canHitCore);
        }
        float outer=smoothstep(coreRadius*.85,coreRadius*1.10,radius);
        float envCap=(1.0-backgroundSuppression)*outer;
        bool envAllowed=envCap>0.0;
        bool envStillUseful=envAllowed&&smoothstep(.18,.66,ink)<envCap;
        vec2 envPx=max(vec2(1.0),vec2(min(resolution.x,resolution.y)/540.0))/resolution;
        float environment=0.0;
        if(envStillUseful){
          environment=environmentEdge(vUv,envPx);
          if(environment>=.65)envStillUseful=false;
        }
        float cutBase=brushCut(group);
        if(cutBase>.5&&ink<.66&&((activeRays!=0||canHitCore)||envStillUseful)){
          float fineAngleBin=floor(angle*190.0)*7.0;
          float rad65=radius*65.0;
          float brokenThresh=.16*(1.0-inkDensity);
          vec2 radUvStep=radial/scale;
          bool hasBlast=activeRays!=0||canHitCore;
          for(int i=1;i<=16;i++){
            float t=float(i)/16.0;
            float taper=brushTaper(t,fine);
            if((!hasBlast||taper<=ink)&&(!envStillUseful||taper<=environment))break;
            float tip=brushTip(t,laneCoordinate,laneAA);
            if(tip<=0.0)continue;
            float maxStep=taper*tip;
            if(hasBlast&&maxStep>ink){
              float broken=step(brokenThresh,hash(floor(rad65-t*3.0)+fineAngleBin));
              if(broken>.5){
                float d=reach*t-erosion;
                float sampled=0.0;
                if(singleRayFast){
                  float along=sLine.x-d*sLine.y;
                  if(along>=0.0&&along<sDim.x+aa){
                    float across=abs(sLine.z-d*sLine.w);
                    if(across<sDim.y+aa){
                      float opening=mix(.2,1.0,clamp(along/.8,0.0,1.0));
                      float remaining=clamp(1.0-along/sDim.x,0.0,1.0);
                      float halfWidth=sDim.y*opening*pow(remaining,.22)*pow(clamp(remaining/.35,0.0,1.0),.65);
                      if(across<halfWidth+aa)sampled=(1.0-smoothstep(halfWidth-aa,halfWidth+aa,across))*(1.0-smoothstep(sDim.x-aa,sDim.x+aa,along));
                    }
                  }
                }else{
                  sampled=terminalBlastMasked(bristled-radial*d,aa,shock,maxScale,expansion,activeRays,canHitCore);
                }
                ink=max(ink,sampled*maxStep);
                if(ink>=.66)break;
                if(envStillUseful&&smoothstep(.18,.66,ink)>=envCap)envStillUseful=false;
              }
            }
            if(envStillUseful&&maxStep>environment){
              vec2 uv=vUv+radUvStep*(reach*t);
              environment=max(environment,environmentEdge(uv,envPx)*maxStep);
              if(environment>=.65)envStillUseful=false;
            }
          }
        }
        ink=smoothstep(.18,.66,ink);
        if(envAllowed)ink=max(ink,smoothstep(.12,.65,environment)*envCap);
        return mix(base,ink,edgeBand);
      }
      void main(){
        vec4 source=textureLod(tInput,vUv,0.0);
        if(intensity<=0.0){outColor=source;return;}
        vec2 scale=resolution/max(1.0,min(resolution.x,resolution.y));
        float graphic=terminalInk((vUv-center)*scale,scale,frame>7.5);
        float body=subject(vUv);
        float ink=mix(graphic,1.0-graphic,body);
        float bw=mix(1.0-ink,ink,inverted);
        outColor=vec4(mix(source.rgb,vec3(bw),intensity),source.a);
      }`),k=[D,E,O,T];function A(){if(y.intensity.value<=0)return T;let e=y.frame.value;return e>6.5?O:e>4.5?E:D}let j=new e.BufferGeometry;j.setAttribute(`position`,new e.Float32BufferAttribute([-1,3,0,-1,-1,0,3,-1,0],3)),j.setAttribute(`uv`,new e.Float32BufferAttribute([0,2,0,0,2,0],2));let M=new e.Mesh(j,D);M.frustumCulled=!1;let N=new e.OrthographicCamera(-1,1,1,-1,0,1),P=new e.Vector4,F=new e.Vector4,I=new e.Vector4,L=new e.Color,R=e=>2**-52*Math.max(Math.abs(e),Number.MIN_VALUE)*8;function z(e){if(y.threshold.value=a.threshold,y.softness.value=a.softness,y.strokeLength.value=a.strokeLength,y.inkDensity.value=a.inkDensity,y.backgroundSuppression.value=a.backgroundSuppression,y.starSize.value=a.starSize,y.starStrength.value=a.starStrength,y.intensity.value=0,y.inverted.value=0,!s||!e)return;let t=0;for(let[e,n]of a.sequence.entries())if(t+=n.durationMs/1e3,c+R(t)<t){let e=p.indexOf(n.pose);y.frame.value=e;let t=y.reverseStars.value,r=_[e];for(let e=0;e<4;e++)t[e]=+!!r.includes(e);let i=y.stars.value,a=g[e];for(let e=0;e<4;e++){let t=a[e];i[e].set(t?.[0]??0,t?.[1]??0,t?.[2]??0,t?.[3]??1)}y.intensity.value=n.mode===`original`?0:n.intensity,y.inverted.value=+(n.mode===`inverted`);return}}class B extends t{constructor(){super(),this.name=`ImpactFramePass`,this.enabled=!1}get settings(){return Object.freeze({...a,sequence:Object.freeze(a.sequence.map(e=>Object.freeze({...e})))})}get active(){return s}get elapsed(){return c}get duration(){return u}get disposed(){return o}trigger(e,t){return o||s?!1:(this.setCenter(e??{x:.5,y:.5}),this.setDirection(t??null),c=0,s=!0,z(!0),this.enabled=y.intensity.value>0,!0)}setCenter(e){return!o&&Number.isFinite(e?.x)&&Number.isFinite(e?.y)&&y.center.value.set(Math.min(1,Math.max(0,e.x)),Math.min(1,Math.max(0,e.y))),this}setDirection(e){if(o)return this;if(e===null)y.attackDirection.value.set(0,0);else if(Number.isFinite(e?.x)&&Number.isFinite(e?.y)){let t=Math.max(Math.abs(e.x),Math.abs(e.y),1);y.attackDirection.value.set(e.x/t,e.y/t).normalize()}return this}setSubjects(e,t,n){return o||d.setSubjects(e,t,n),this}setSubjectMask(e){if(o)return this;if(e!==null&&!e?.isTexture)throw TypeError(`setSubjectMask requires a Texture or null.`);return f=e,this}update(e){o||!s||!Number.isFinite(e)||e<0||((c=Math.min(u,c+e))+R(u)>=u&&(c=u,s=!1,this.enabled=!1),z(!0),this.enabled=s&&y.intensity.value>0)}reset(){return o||(c=0,s=!1,this.enabled=!1,z(!1)),this}setOptions(e){if(o)return this;let t=r(e,a);return JSON.stringify(t)!==JSON.stringify(a)&&(a=t,u=a.sequence.reduce((e,t)=>e+t.durationMs,0)/1e3,this.reset()),this}prewarm(t,n=1,r=1){if(o||!t||l)return Promise.resolve();l=!0;let i=y.tInput.value,a=y.tSubject.value,s=new e.DataTexture(new Uint8Array([0,0,0,255]),1,1);s.needsUpdate=!0;let c=new e.WebGLRenderTarget(1,1,{type:e.HalfFloatType,depthBuffer:!1});i||(y.tInput.value=s),a||(y.tSubject.value=s),n>0&&r>0&&this.setSize(n,r);let u=new e.Scene;for(let t=0;t<k.length;t++){let n=new e.Mesh(j,k[t]);n.frustumCulled=!1,u.add(n)}let f=t.getRenderTarget(),p,m;try{t.setRenderTarget(this.renderToScreen?null:c),p=typeof t.compileAsync==`function`?t.compileAsync(u,N):(typeof t.compile==`function`&&t.compile(u,N),Promise.resolve()),m=d.prewarm(t)}finally{t.setRenderTarget(f)}let h=()=>{y.tInput.value===s&&(y.tInput.value=i),y.tSubject.value===s&&(y.tSubject.value=a),u.clear(),s.dispose(),c.dispose()};return Promise.all([p,m]).then(h,h)}setSize(e,t){return Number.isFinite(e)&&Number.isFinite(t)&&e>0&&t>0&&y.resolution.value.set(e,t),this}render(e,t,n,r,i=!1){if(o)return;if(i)throw Error(`ImpactFramePass is a full-frame effect and does not support an active MaskPass. End the mask before applying impact frames.`);if(!n?.texture)throw Error(`ImpactFramePass requires a linear-color readBuffer.`);if(!this.renderToScreen&&!t)throw Error(`ImpactFramePass requires a writeBuffer unless renderToScreen is enabled.`);if(!this.renderToScreen&&n===t)throw Error(`ImpactFramePass input and output must be different render targets.`);let a=e.getRenderTarget(),s=e.getActiveCubeFace(),c=e.getActiveMipmapLevel(),l=e.autoClear,u=e.getScissorTest(),p=e.xr.enabled,m=e.getContext(),h=m.isEnabled(m.SCISSOR_TEST),g=typeof e.getClearColor==`function`&&typeof e.getClearAlpha==`function`,_=g||m.COLOR_CLEAR_VALUE===void 0?null:m.getParameter(m.COLOR_CLEAR_VALUE),v=1;g&&(e.getClearColor(L),v=e.getClearAlpha()),F.fromArray(m.getParameter(m.SCISSOR_BOX)),e.getCurrentViewport(P);let b=this.renderToScreen?null:t,x=!1;try{e.autoClear=!1,e.xr.enabled=!1,y.tInput.value=n.texture,this.setSize(n.width,n.height),z(this.enabled);let t=null;y.intensity.value>0&&(f?t=f:(t=d.render(e,n.width,n.height),x=t!==null)),y.tSubject.value=t??n.texture,y.hasSubject.value=+!!t,M.material=A(),e.setRenderTarget(b),e.setScissorTest(!1),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(M,N)}finally{if(e.autoClear=l,e.xr.enabled=p,a){I.copy(a.viewport),a.viewport.copy(P);try{e.setRenderTarget(a,s,c)}finally{a.viewport.copy(I)}}else e.setRenderTarget(null,s,c);e.setScissorTest(u),e.state.setScissorTest(h),e.state.scissor(F),e.state.viewport(P),g?x&&e.setClearColor(L,v):_&&e.state.buffers.color.setClear(..._,!1)}}dispose(){if(!o){s=!1,this.enabled=!1,o=!0,y.tInput.value=null,y.tSubject.value=null,f=null,d.dispose();for(let e=0;e<k.length;e++)k[e].dispose();j.dispose()}}}return new B},e.createImpactSubjectRenderer=function(e){let t=null,n=null,r=!1,i=new e.Scene;i.background=new e.Color(0);let a=new Map,o=new Map,s=new e.MeshBasicMaterial({visible:!1}),c=new Set,l=new Set,u=new e.Frustum,d=new e.Matrix4,f=new e.Sphere,p=new e.Vector3,m=[],h=[],g=[],_=[],v=[];function y(e){e.removeFromParent(),e.dispose?.()}function b(){for(let e of a.values())y(e);a.clear();for(let e of o.values())e.dispose();o.clear()}function x(t,n){return t.isBatchedMesh||n.isShaderMaterial||n.isRawShaderMaterial||n.displacementMap||n.onBeforeCompile!==e.Material.prototype.onBeforeCompile||n.transparent&&n.alphaTest<=0||n.alphaHash||n.stencilWrite}function S(e,t){let n=!!(e.map||e.vertexColors);return(t?`1`:`0`)+`|`+(n?`1`:`0`)+`|`+(e.map?.uuid??``)+`|`+(e.alphaMap?.uuid??``)+`|`+e.alphaTest+`|`+e.opacity+`|`+e.side+`|`+(e.vertexColors?`1`:`0`)+`|`+(e.polygonOffset?`1`:`0`)+`|`+e.polygonOffsetFactor+`|`+e.polygonOffsetUnits+`|`+(e.depthTest?`1`:`0`)+`|`+(e.depthWrite?`1`:`0`)+`|`+e.depthFunc+`|`+(e.colorWrite?`1`:`0`)}function C(t,n,r){if(!n?.visible||!r&&n.transparent&&n.alphaTest<=0)return s;if(x(t,n))throw Error(`ImpactFramePass: `+(t.name||t.type)+` needs an external subject mask. Custom vertex shaders, blended transparency, displacement, stencil-writing and alpha-hash are not supported by setSubjects(). Use setSubjectMask(texture).`);let i=n.clippingPlanes;if(!i||i.length===0){let t=S(n,r),i=o.get(t);if(!i){let a=!!(n.map||n.vertexColors);i=new e.MeshBasicMaterial({color:r?0xffffff:0,toneMapped:!1,fog:!1,map:n.map??null,alphaMap:n.alphaMap??null,alphaTest:n.alphaTest,opacity:n.opacity,vertexColors:n.vertexColors,side:n.side,polygonOffset:n.polygonOffset,polygonOffsetFactor:n.polygonOffsetFactor,polygonOffsetUnits:n.polygonOffsetUnits,depthTest:n.depthTest,depthWrite:n.depthWrite,depthFunc:n.depthFunc,colorWrite:n.colorWrite}),a&&(i.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <opaque_fragment>`,`outgoingLight = diffuse;
#include <opaque_fragment>`)},i.customProgramCacheKey=()=>`impact-subject-mask-v2`),o.set(t,i)}return i}let a=n.uuid+(r?`|1`:`|0`),c=o.get(a);c||(c=new e.MeshBasicMaterial({color:r?0xffffff:0,toneMapped:!1,fog:!1}),c.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <opaque_fragment>`,`outgoingLight = diffuse;
#include <opaque_fragment>`)},c.customProgramCacheKey=()=>`impact-subject-mask-v2`,o.set(a,c));let l=[n.map?.uuid,n.alphaMap?.uuid,n.alphaTest>0,n.side,n.vertexColors,i.length,n.clipIntersection].join(`|`);return c.userData.signature!==l&&(c.userData.signature=l,c.needsUpdate=!0),c.map=n.map??null,c.alphaMap=n.alphaMap??null,c.alphaTest=n.alphaTest,c.opacity=n.opacity,c.vertexColors=n.vertexColors,c.side=n.side,c.clippingPlanes=i,c.clipIntersection=n.clipIntersection,c.polygonOffset=n.polygonOffset,c.polygonOffsetFactor=n.polygonOffsetFactor,c.polygonOffsetUnits=n.polygonOffsetUnits,c.depthTest=n.depthTest,c.depthWrite=n.depthWrite,c.depthFunc=n.depthFunc,c.colorWrite=n.colorWrite,c}function w(e){let t=e.morphTargetInfluences;if(!t||!t.length)return!1;for(let e=0;e<t.length;e++)if(t[e]!==0)return!0;return!1}function T(e){let t=e.elements,n=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],r=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(n,r,i))}function E(e){let t=e.geometry;return!t||(t.boundingSphere===null&&t.computeBoundingSphere(),!t.boundingSphere)?!1:(f.copy(t.boundingSphere),f.center.applyMatrix4(e.matrixWorld),f.radius*=T(e.matrixWorld),Number.isFinite(f.radius)&&f.radius>=0)}function D(t,n){let r=a.get(t);r?.isInstancedMesh&&r.instanceMatrix.array.length!==t.instanceMatrix.array.length&&(y(r),a.delete(t),r=null),r||(r=t.isInstancedMesh?new e.InstancedMesh(t.geometry,s,t.instanceMatrix.count):t.isSkinnedMesh?new e.SkinnedMesh(t.geometry,s):new e.Mesh(t.geometry,s),r.matrixAutoUpdate=!1,r.matrixWorldAutoUpdate=!1,r.frustumCulled=!1,i.add(r),a.set(t,r)),r.visible=!0,r.geometry=t.geometry,r.material=n,r.matrix.copy(t.matrixWorld),r.matrixWorld.copy(t.matrixWorld),r.layers.mask=t.layers.mask,r.renderOrder=t.renderOrder,r.morphTargetInfluences=t.morphTargetInfluences,t.isSkinnedMesh&&(r.skeleton=t.skeleton,r.bindMode=t.bindMode,r.bindMatrix.copy(t.bindMatrix),r.bindMatrixInverse.copy(t.bindMatrixInverse)),t.isInstancedMesh&&(r.instanceMatrix.array.set(t.instanceMatrix.array),r.instanceMatrix.needsUpdate=!0,r.count=t.count,t.morphTexture?(r.userData.sourceMorph!==t.morphTexture&&(r.morphTexture?.dispose(),r.morphTexture=t.morphTexture.clone(),r.userData.sourceMorph=t.morphTexture),r.morphTexture.needsUpdate=!0):r.morphTexture&&(r.morphTexture.dispose(),r.morphTexture=null,r.userData.sourceMorph=null)),l.add(t)}function O(t){if(Array.isArray(t)){for(let n=0;n<t.length;n++){let r=t[n];if(r!==s&&(!r.depthTest||r.depthFunc!==e.LessEqualDepth&&r.depthFunc!==e.LessDepth))return!1}return!0}return t===s||t.depthTest&&(t.depthFunc===e.LessEqualDepth||t.depthFunc===e.LessDepth)}function k(e){if(Array.isArray(e)){for(let t=0;t<e.length;t++)if(e[t]!==s&&!e[t].depthWrite)return!0;return!1}return e!==s&&!e.depthWrite}function A(){c.clear();for(let e=0;e<t.objects.length;e++)c.add(t.objects[e]);l.clear(),m.length=0,h.length=0,g.length=0,_.length=0,v.length=0,t.scene.updateMatrixWorld();let e=t.camera;e.updateMatrixWorld(),d.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),u.setFromProjectionMatrix(d);function n(t,r){if(!t.visible)return;if(r||=c.has(t),t.isMesh&&t.layers.test(e.layers)){let e=t.material,n,i=!1;if(Array.isArray(e)){n=Array(e.length);for(let a=0;a<e.length;a++){let o=C(t,e[a],r);n[a]=o,o!==s&&(i=!0)}}else n=C(t,e,r),i=n!==s;i&&(r?(m.push(t),h.push(n)):(g.push(t),_.push(n)))}else if(r&&t.layers.test(e.layers)&&(t.isSprite||t.isPoints||t.isLine))throw Error(`ImpactFramePass: selected sprites, points and lines require setSubjectMask(texture).`);let i=t.children;for(let e=0;e<i.length;e++)n(i[e],r)}if(n(t.scene,!1),m.length===0){for(let e of a.values())e.visible=!1;return!1}let r=e.projectionMatrix.elements,i=r[15]===1,o=Number.isFinite(e.near)?Math.max(e.near,1e-4):1e-4,b=!0;for(let t=0;t<m.length;t++){let n=m[t],a=h[t];if(D(n,a),!b)continue;if(n.isSkinnedMesh||n.isInstancedMesh||w(n)||!E(n)||k(a)){b=!1;continue}p.copy(f.center).applyMatrix4(e.matrixWorldInverse);let s=f.radius,c=p.z-s;if(i)v.push(c,(p.x-s)*r[0]+r[12],(p.x+s)*r[0]+r[12],(p.y-s)*r[5]+r[13],(p.y+s)*r[5]+r[13],1);else{let e=-(p.z+s),t=-(p.z-s);if(e<=o)v.push(c,-2,2,-2,2,0);else{let n=p.x-s,i=p.x+s,a=p.y-s,o=p.y+s;v.push(c,Math.min(n/e,n/t)*r[0]-r[8],Math.max(i/e,i/t)*r[0]-r[8],Math.min(a/e,a/t)*r[5]-r[9],Math.max(o/e,o/t)*r[5]-r[9],1)}}}let x=v.length;for(let t=0;t<g.length;t++){let n=g[t],a=_[t];if(!n.isSkinnedMesh&&!n.isInstancedMesh&&!w(n)&&E(n)){if(!u.intersectsSphere(f))continue;if(b&&x>0&&O(a)){p.copy(f.center).applyMatrix4(e.matrixWorldInverse);let t=f.radius,n=p.z+t,a=0,s=0,c=0,l=0,u=!1;if(i)a=(p.x-t)*r[0]+r[12],s=(p.x+t)*r[0]+r[12],c=(p.y-t)*r[5]+r[13],l=(p.y+t)*r[5]+r[13],u=!0;else{let e=-(p.z+t),n=-(p.z-t);if(e>o){let i=p.x-t,o=p.x+t,d=p.y-t,f=p.y+t;a=Math.min(i/e,i/n)*r[0]-r[8],s=Math.max(o/e,o/n)*r[0]-r[8],c=Math.min(d/e,d/n)*r[5]-r[9],l=Math.max(f/e,f/n)*r[5]-r[9],u=!0}}let d=!1;for(let e=0;e<x;e+=6)if(!(n<v[e])&&!(u&&v[e+5]===1&&(s<v[e+1]-.02||a>v[e+2]+.02||l<v[e+3]-.02||c>v[e+4]+.02))){d=!0;break}if(!d)continue}}D(n,a)}for(let[e,n]of a)if(!l.has(e)){let r=e;for(;r&&r!==t.scene;)r=r.parent;r?n.visible=!1:(y(n),a.delete(e))}return!0}return{setSubjects(e,i,a){if(!r){if(e===null)t=null,b(),n?.dispose(),n=null;else{if(!e?.isScene||!i?.isCamera||!Array.isArray(a)||a.some(e=>!e?.isObject3D))throw TypeError(`setSubjects(scene, camera, objects) requires a Scene, Camera and Object3D array.`);for(let t of a){let n=t;for(;n&&n!==e;)n=n.parent;if(!n)throw Error(`ImpactFramePass: every subject must belong to the supplied scene.`)}b(),t={scene:e,camera:i,objects:[...a]}}}},render(a,o,s){if(r||!t)return null;if(t.scene.overrideMaterial)throw Error(`ImpactFramePass: scene.overrideMaterial requires setSubjectMask(texture).`);if(!A())return null;n?(n.width!==o||n.height!==s)&&n.setSize(o,s):n=new e.WebGLRenderTarget(o,s,{depthBuffer:!0,stencilBuffer:!1,type:e.UnsignedByteType});let c=a.shadowMap?.enabled;a.shadowMap&&(a.shadowMap.enabled=!1);try{a.setRenderTarget(n),a.setScissorTest(!1),a.clear(!0,!0,!1),a.render(i,t.camera)}finally{a.shadowMap&&(a.shadowMap.enabled=c)}return n.texture},prewarm(a){if(r||!t||!a||t.scene.overrideMaterial||!A())return Promise.resolve();n||=new e.WebGLRenderTarget(1,1,{depthBuffer:!0,stencilBuffer:!1,type:e.UnsignedByteType});let o=a.getRenderTarget(),s;try{a.setRenderTarget(n),s=typeof a.compileAsync==`function`?a.compileAsync(i,t.camera):(typeof a.compile==`function`&&a.compile(i,t.camera),Promise.resolve())}finally{a.setRenderTarget(o)}return s},dispose(){r||(r=!0,b(),s.dispose(),n?.dispose(),n=null,t=null)}}},e.normalizeImpactFrameValues=function(e,t,n){let r=e&&typeof e==`object`?e:{},i=t&&typeof t==`object`?t:n,a=(e,t)=>Number.isFinite(e)?Math.min(1,Math.max(0,e)):t,o=[`silhouette`,`tear`,`burst`,`cut`,`echo`,`clean`,`release`,`detonate`,`shock`],s=[`silhouette`,`tear`,`burst`,`cut`,`clean`];function c(e){if(!Array.isArray(e)||e.length===0)return!1;let t=0;for(let n of e)if(!n||![`monochrome`,`inverted`,`original`].includes(n.mode)||n.pose!==void 0&&!o.includes(n.pose)||!Number.isFinite(n.durationMs)||n.durationMs<=0||n.durationMs/1e3<=0||!Number.isFinite(n.intensity)||(t+=n.durationMs,!Number.isFinite(t)))return!1;return!0}let l=c(i.sequence)?i.sequence:n.sequence,u=c(r.sequence)?r.sequence:l;return{threshold:a(r.threshold,a(i.threshold,n.threshold)),softness:a(r.softness,a(i.softness,n.softness)),strokeLength:a(r.strokeLength,a(i.strokeLength,n.strokeLength)),inkDensity:a(r.inkDensity,a(i.inkDensity,n.inkDensity)),backgroundSuppression:a(r.backgroundSuppression,a(i.backgroundSuppression,n.backgroundSuppression)),starSize:Number.isFinite(r.starSize)?Math.min(2,Math.max(.25,r.starSize)):Number.isFinite(i.starSize)?Math.min(2,Math.max(.25,i.starSize)):n.starSize,starStrength:a(r.starStrength,a(i.starStrength,n.starStrength)),sequence:u.map((e,t)=>({pose:e.pose??s[t%s.length],mode:e.mode,durationMs:e.durationMs,intensity:a(e.intensity,1)}))}},e})({}),r=n.buildImpactFramePass,i=n.createImpactSubjectRenderer,a=n.normalizeImpactFrameValues,o=Object.freeze({threshold:.5,softness:.05,strokeLength:.65,inkDensity:.65,backgroundSuppression:.35,starSize:1,starStrength:1,sequence:[{pose:`silhouette`,mode:`inverted`,durationMs:66.66666666666667,intensity:1},{pose:`tear`,mode:`monochrome`,durationMs:66.66666666666667,intensity:1},{pose:`burst`,mode:`inverted`,durationMs:66.66666666666667,intensity:1},{pose:`clean`,mode:`monochrome`,durationMs:33.333333333333336,intensity:1},{pose:`release`,mode:`inverted`,durationMs:33.333333333333336,intensity:1},{pose:`detonate`,mode:`inverted`,durationMs:66.66666666666667,intensity:1},{pose:`shock`,mode:`monochrome`,durationMs:66.66666666666667,intensity:1}]});Object.freeze(o.sequence);for(let e of o.sequence)Object.freeze(e);function s(e={},t=o){return a(e,t,o)}function c(n={}){return r(e,t,s(n),s,i)}export{c as default,o as defaultOptions};