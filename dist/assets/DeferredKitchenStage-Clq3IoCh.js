import{a as s,u as H,j as t}from"./react-three-DQtKilaI.js";import{s as M,P as j,g as ie,c as ce,a as le,b as ue}from"./Interactive3DExperience-B4lB6dJD.js";import{z as me,s as U,G as L,v as Y,a as c,y as k,M as A,o as $,H as ve,t as X,I as pe,w as ee,V as I,u as te,J as q,K as oe,Q as fe,x as de,D as se,F as Q,X as he}from"./three-core-DdN14n2G.js";import"./index-fF7CyjJp.js";import"./gsap-vendor-BiKpgMyt.js";function Z(P,x,f){const v=Math.max(0,Math.min(1,(f-P)/(x-P)));return v*v*(3-2*v)}const we=({progress:P,woodTextures:x,tileTextures:f,quality:v})=>{const d=s.useRef(null),n=v==="mobile"?20:32,m=s.useMemo(()=>{const u=[new c(0,0),new c(.14,0),new c(.22,.11),new c(.24,.24),new c(.15,.36),new c(.19,.43),new c(.16,.43),new c(.12,.35)];return{counterTop:new Y(12.5,.24,4.8),counterTrim:new Y(12.52,.045,4.82),backsplashWall:new Y(12.5,5.4,.16),shelfPlank:new Y(2.6,.08,.48),spiceBoxBody:new U(.25,.23,.17,n),spiceBoxLid:new U(.26,.26,.04,n),lotaVessel:new L(u,n),woodenMortar:new U(.14,.1,.22,n),pestle:new U(.03,.024,.34,14),coasterDisc:new U(.32,.34,.026,n),prepBowl:new U(.16,.11,.1,n),jaggeryCube:new me(.095,0)}},[n]),l=s.useMemo(()=>{const u=new k({map:x.map,bumpMap:x.bumpMap,bumpScale:.015,color:"#6b4528",roughness:.52,metalness:.04}),a=new k({map:f.map,bumpMap:f.bumpMap,bumpScale:.01,color:"#e5d8c2",roughness:.54,metalness:.02}),p=new k({color:"#cfa152",metalness:.86,roughness:.22}),h=new k({color:"#52341f",roughness:.62,metalness:.02}),i=new k({color:"#82563a",roughness:.76,metalness:.04}),o=new k({color:"#8a5321",roughness:.68,metalness:.02});return{woodMat:u,tileMat:a,brassMat:p,darkTeakMat:h,terracottaMat:i,jaggeryMat:o}},[x,f]);return s.useEffect(()=>()=>{Object.values(m).forEach(u=>u.dispose()),Object.values(l).forEach(u=>u.dispose())},[m,l]),H(()=>{if(!d.current)return;const u=P.current,a=u>.105&&u<.805;if(d.current.visible=a,!a)return;const p=Z(.11,.2,u),h=Z(.75,.805,u),i=A.lerp(-2.1,0,p)-h*1.4;d.current.position.set(0,i,0)}),t.jsxs("group",{ref:d,name:"indian-kitchen-environment",visible:!1,children:[t.jsx("mesh",{position:[0,-.94,-.45],geometry:m.counterTop,material:l.woodMat,receiveShadow:!0}),t.jsx("mesh",{position:[0,-.835,-.45],geometry:m.counterTrim,material:l.brassMat}),t.jsx("mesh",{position:[0,1.75,-2.55],geometry:m.backsplashWall,material:l.tileMat,receiveShadow:!0}),t.jsx("mesh",{position:[1.85,1.52,-2.2],geometry:m.shelfPlank,material:l.darkTeakMat,receiveShadow:!0}),t.jsx("mesh",{position:[2.25,1.56,-2.16],geometry:m.lotaVessel,material:l.brassMat}),t.jsxs("group",{position:[2.28,-.735,-1.08],children:[t.jsx("mesh",{geometry:m.spiceBoxBody,material:l.brassMat,castShadow:!0,receiveShadow:!0}),t.jsx("mesh",{position:[0,.095,0],geometry:m.spiceBoxLid,material:l.brassMat,castShadow:!0})]}),t.jsxs("group",{position:[-.78,-.71,-1.32],children:[t.jsx("mesh",{geometry:m.woodenMortar,material:l.darkTeakMat,castShadow:!0,receiveShadow:!0}),t.jsx("mesh",{position:[.04,.12,.02],rotation:[.2,.1,-.35],geometry:m.pestle,material:l.darkTeakMat,castShadow:!0})]}),t.jsxs("group",{position:[1.92,-.805,-.48],children:[t.jsx("mesh",{geometry:m.coasterDisc,material:l.terracottaMat,receiveShadow:!0,castShadow:!0}),t.jsx("mesh",{position:[0,.06,0],geometry:m.prepBowl,material:l.brassMat,castShadow:!0,receiveShadow:!0}),t.jsx("mesh",{position:[0,.12,0],rotation:[.3,.5,.2],geometry:m.jaggeryCube,material:l.jaggeryMat,castShadow:!0})]})]})},Me=`
  uniform float uTime;
  uniform float uRippleIntensity;
  uniform float uCookSimmer;
  uniform float uSetFactor;
  varying vec2 vUv;
  varying float vElev;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 centered = (uv - 0.5) * 2.0;
    float dist = length(centered);

    float rippleWave = sin(dist * 24.0 - uTime * 9.5) * exp(-dist * 1.9) * uRippleIntensity * 0.032;

    float boilAmp = uCookSimmer * (1.0 - uSetFactor * 0.85);
    float simmer = (sin(centered.x * 11.0 + uTime * 3.8) * cos(centered.y * 11.0 - uTime * 3.1)
                  + sin(dist * 15.0 - uTime * 4.5) * 0.5) * boilAmp * 0.015;

    float elev = rippleWave + simmer;
    pos.y += elev;
    vElev = elev;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normalize(normal + vec3(-elev * 2.2, 1.0, -elev * 2.2)));
    gl_Position = projectionMatrix * mvPos;
  }
`,xe=`
  uniform float uTime;
  uniform float uMixSwirl;
  uniform float uSetFactor;
  uniform float uFillAlpha;
  varying vec2 vUv;
  varying float vElev;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0 || uFillAlpha <= 0.01) discard;

    float angle = atan(p.y, p.x);

    vec3 freshMilk = vec3(0.94, 0.91, 0.83);
    vec3 powderTint = vec3(0.90, 0.80, 0.54);
    vec3 cookedJunnu = vec3(0.88, 0.72, 0.41);
    vec3 outerCaramelRim = vec3(0.76, 0.56, 0.25);

    float swirlPattern = sin(angle * 4.0 + r * 8.0 - uTime * 3.1) * 0.5 + 0.5;
    vec3 blended = mix(freshMilk, powderTint, swirlPattern * uMixSwirl * 0.72);

    vec3 custard = mix(cookedJunnu, outerCaramelRim, smoothstep(0.42, 0.98, r) * 0.58);
    vec3 baseCol = mix(blended, custard, uSetFactor);

    vec3 V = normalize(vViewPos);
    vec3 N = normalize(vNormalView);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    vec3 L = normalize(vec3(0.45, 0.85, 0.5));
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), mix(42.0, 82.0, uSetFactor)) * mix(0.24, 0.36, uSetFactor);

    float foam = smoothstep(0.84, 0.97, r) * (1.0 - uSetFactor * 0.7) * 0.08;
    vec3 col = baseCol + vec3(0.96, 0.91, 0.79) * (spec + fresnel * 0.10 + foam + vElev * 1.4);

    gl_FragColor = vec4(col, uFillAlpha);
  }
`,ge=({progress:P,copperTextures:x,quality:f,demoTimeRef:v})=>{const d=s.useRef(null),b=s.useRef(null),n=s.useRef(null),m=s.useRef(null),l=s.useRef(null),u=s.useRef(null),a=s.useRef(null),p=s.useRef(null),h=f==="mobile",i=h?28:44,o=s.useMemo(()=>{const r=[new c(0,0),new c(.62,0),new c(.76,.05),new c(.88,.22),new c(.93,.43),new c(.97,.47),new c(.92,.48),new c(.86,.42),new c(.8,.2),new c(.66,.055),new c(0,.055)],e=new L(r,i),w=[new c(.89,.34),new c(.94,.44),new c(.985,.475),new c(.91,.485),new c(.85,.42),new c(.86,.34)],R=new L(w,i),S=new $(1.72,1.72,h?16:28,h?16:28);S.rotateX(-Math.PI/2);const G=new ve(.42,.16,28),T=new X(.16,.026,12,24,Math.PI*1.15),N=new X(.68,.032,14,48),_=new pe(.24,.56,36);_.rotateX(-Math.PI/2);const F=new ee(.11,16,12,0,Math.PI*2,Math.PI*.45,Math.PI*.55),V=new U(.014,.018,.88,12),C=new U(.024,.02,.32,12);return{vesselOuterGeom:e,brassRimGeom:R,liquidPlaneGeom:S,powderMoundGeom:G,handleGeom:T,trivetRingGeom:N,emberRingGeom:_,ladleCupGeom:F,ladleStemGeom:V,ladleGripGeom:C}},[h,i]),y=s.useMemo(()=>{const r=new k({map:x.map,bumpMap:x.bumpMap,bumpScale:.018,metalness:.82,roughness:.3}),e=new k({color:"#cfa152",metalness:.88,roughness:.22}),w=new k({color:"#2c2723",metalness:.65,roughness:.58}),R=new k({color:"#5a381e",roughness:.55,metalness:.02});return{copperMat:r,brassMat:e,ironMat:w,teakGripMat:R}},[x]),g=s.useMemo(()=>({uTime:{value:0},uRippleIntensity:{value:0},uCookSimmer:{value:0},uMixSwirl:{value:0},uSetFactor:{value:0},uFillAlpha:{value:0}}),[]);return s.useEffect(()=>()=>{Object.values(o).forEach(r=>r.dispose()),Object.values(y).forEach(r=>r.dispose())},[o,y]),H(({clock:r})=>{if(!d.current)return;const e=P.current,w=v?v.current:r.elapsedTime,R=e>.11&&e<.68;if(d.current.visible=R,!R)return;const S=M(.115,.2,e),G=M(.625,.675,e),T=A.lerp(j.x+.5,j.x,S),N=A.lerp(0,-1.65,G),_=A.lerp(j.y-.65,j.y,S)-G*.75;if(d.current.position.set(T,_,N),d.current.scale.setScalar(A.lerp(.84,1,S)*(1-G*.2)),n.current){const E=M(.325,.4,e),z=1-M(.42,.485,e),O=E*z;if(n.current.visible=O>.02,n.current.visible){const B=.25+E*.75;n.current.scale.set(B,O,B),n.current.position.y=.06+O*.05,m.current&&(m.current.opacity=z)}}const F=M(.415,.505,e),V=M(.415,.56,e),C=M(.415,.45,e)*(1-M(.5,.55,e)),K=M(.505,.57,e)*(1-M(.625,.68,e)),W=M(.545,.64,e);if(u.current&&(u.current.uniforms.uTime.value=w,u.current.uniforms.uRippleIntensity.value=C,u.current.uniforms.uCookSimmer.value=K,u.current.uniforms.uMixSwirl.value=V*(1-W*.55),u.current.uniforms.uSetFactor.value=W,u.current.uniforms.uFillAlpha.value=M(.412,.435,e)),b.current){b.current.visible=F>.02;const E=A.lerp(.09,.34,F),z=A.lerp(.76,.99,F);b.current.position.y=E,b.current.scale.set(z,1,z)}if(l.current){const E=M(.485,.515,e),z=M(.565,.595,e),O=E*(1-z);if(l.current.visible=O>.02,l.current.visible){const B=M(.5,.575,e)*Math.PI*3.2,J=.24*O,re=Math.cos(B)*J,ne=Math.sin(B)*J,ae=.26+(1-E)*.9+z*.95;l.current.position.set(re,ae,ne),l.current.rotation.set(.18,-B*.15,-.22)}}const D=M(.495,.555,e)*(1-M(.63,.675,e));a.current&&(a.current.emissiveIntensity=.2+D*1.45+Math.sin(w*5.2)*.1*D),p.current&&(p.current.intensity=D*1.45)}),t.jsxs("group",{ref:d,position:[j.x,j.y,j.z],name:"cooking-pan-assembly",children:[t.jsx("mesh",{geometry:o.vesselOuterGeom,material:y.copperMat,castShadow:!0,receiveShadow:!0}),t.jsx("mesh",{geometry:o.brassRimGeom,material:y.brassMat,castShadow:!0,receiveShadow:!0}),t.jsx("mesh",{position:[-.95,.34,0],rotation:[0,0,Math.PI*.42],geometry:o.handleGeom,material:y.brassMat,castShadow:!0}),t.jsx("mesh",{position:[.95,.34,0],rotation:[0,Math.PI,Math.PI*.42],geometry:o.handleGeom,material:y.brassMat,castShadow:!0}),t.jsx("mesh",{ref:n,position:[0,.08,0],geometry:o.powderMoundGeom,receiveShadow:!0,visible:!1,children:t.jsx("meshStandardMaterial",{ref:m,color:"#f4e3b8",roughness:.92,metalness:0,transparent:!0,opacity:1})}),t.jsx("mesh",{ref:b,position:[0,.09,0],geometry:o.liquidPlaneGeom,receiveShadow:!0,visible:!1,children:t.jsx("shaderMaterial",{ref:u,vertexShader:Me,fragmentShader:xe,transparent:!0,uniforms:g})}),t.jsxs("group",{ref:l,position:[0,.5,0],visible:!1,children:[t.jsx("mesh",{position:[0,0,0],geometry:o.ladleCupGeom,material:y.brassMat,castShadow:!0}),t.jsx("mesh",{position:[0,.44,0],geometry:o.ladleStemGeom,material:y.brassMat,castShadow:!0}),t.jsx("mesh",{position:[0,.86,0],geometry:o.ladleGripGeom,material:y.teakGripMat,castShadow:!0})]}),t.jsx("mesh",{position:[0,-.09,0],rotation:[Math.PI/2,0,0],geometry:o.trivetRingGeom,material:y.ironMat,receiveShadow:!0}),t.jsx("mesh",{position:[0,-.135,0],geometry:o.emberRingGeom,children:t.jsx("meshStandardMaterial",{ref:a,color:"#3a1c0c",emissive:"#ff7828",emissiveIntensity:.2,roughness:.8})}),t.jsx("pointLight",{ref:p,position:[0,-.1,0],color:"#ff8c3a",intensity:0,distance:2.8})]})},ye=`
  attribute float aPhase;
  attribute float aSize;
  attribute vec3 aScatter;
  uniform float uTime;
  uniform float uFlow;
  uniform vec3 uOrigin;
  uniform vec3 uTarget;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    float cycle = fract(aPhase + uTime * 1.35);
    float fall = pow(cycle, 1.48);

    vec3 arcPos = mix(uOrigin, uTarget, fall);
    float spread = smoothstep(0.04, 0.96, fall);
    arcPos.x += aScatter.x * spread * 0.14 + sin(uTime * 4.2 + aPhase * 18.0) * 0.015 * spread;
    arcPos.z += aScatter.z * spread * 0.14 + cos(uTime * 3.6 + aPhase * 15.0) * 0.015 * spread;
    arcPos.y += sin(fall * 3.14159) * 0.05;

    vAlpha = uFlow * smoothstep(0.0, 0.12, cycle) * (1.0 - smoothstep(0.84, 1.0, cycle));

    vec4 mvPos = modelViewMatrix * vec4(arcPos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp((aSize * uPixelRatio) / max(-mvPos.z, 0.5), 1.5, 11.0);
  }
`,be=`
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 c = gl_PointCoord - vec2(0.5);
    float dist = length(c);
    if (dist > 0.5) discard;
    float soft = smoothstep(0.5, 0.10, dist);
    vec3 col = mix(vec3(0.95, 0.87, 0.67), vec3(1.0, 0.97, 0.89), soft);
    gl_FragColor = vec4(col, soft * vAlpha * 0.92);
  }
`,Pe=({progress:P,quality:x,demoTimeRef:f})=>{const v=s.useRef(null),d=s.useRef(null),b=x==="mobile",n=b?120:280,m=s.useMemo(()=>new I,[]),l=s.useMemo(()=>{const a=new te,p=new Float32Array(n*3),h=new Float32Array(n),i=new Float32Array(n),o=new Float32Array(n*3);let y=77;const g=()=>(y=(y*1664525+1013904223)%4294967296,y/4294967296);for(let r=0;r<n;r++){h[r]=g(),i[r]=b?12+g()*14:14+g()*16;const e=g()*Math.PI*2,w=Math.sqrt(g());o[r*3]=Math.cos(e)*w,o[r*3+1]=g()*.16,o[r*3+2]=Math.sin(e)*w}return a.setAttribute("position",new q(p,3)),a.setAttribute("aPhase",new q(h,1)),a.setAttribute("aSize",new q(i,1)),a.setAttribute("aScatter",new q(o,3)),a},[n,b]),u=s.useMemo(()=>({uTime:{value:0},uFlow:{value:0},uOrigin:{value:new I(j.x-.1,.56,.04)},uTarget:{value:new I(j.x-.02,-.52,0)},uPixelRatio:{value:Math.min(window.devicePixelRatio||1,1.5)}}),[]);return s.useEffect(()=>()=>{l.dispose()},[l]),H(({clock:a})=>{if(!v.current)return;const p=P.current,h=f?f.current:a.elapsedTime,i=M(.325,.352,p)*(1-M(.39,.415,p));v.current.visible=i>.01,!(!v.current.visible||!d.current)&&(ie(p,h,b,m),d.current.uniforms.uOrigin.value.copy(m),d.current.uniforms.uTime.value=h,d.current.uniforms.uFlow.value=i)}),t.jsx("points",{ref:v,geometry:l,frustumCulled:!1,visible:!1,children:t.jsx("shaderMaterial",{ref:d,vertexShader:ye,fragmentShader:be,transparent:!0,depthWrite:!1,uniforms:u})})},Se=`
  uniform float uTime;
  uniform float uFlow;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vUv = uv;
    float neckPulse = sin(uv.x * 22.0 - uTime * 19.0) * 0.0028 * uv.x;
    vec3 displaced = position + normal * (neckPulse * uFlow);

    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`,je=`
  uniform float uTime;
  uniform float uFlow;
  uniform float uProgressTrim;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    if (vUv.x > uProgressTrim) discard;

    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.2);

    vec3 L = normalize(vec3(0.45, 0.85, 0.55));
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 82.0);

    float flowStriation = sin(vUv.x * 30.0 - uTime * 22.0) * 0.03;
    vec3 coreMilk = vec3(0.95, 0.93, 0.87);
    vec3 highlight = vec3(0.99, 0.98, 0.94);
    vec3 milkCol = mix(coreMilk, highlight, clamp(fresnel * 0.45 + flowStriation, 0.0, 1.0));
    milkCol += vec3(1.0, 0.98, 0.94) * spec * 0.30;

    float alpha = clamp(uFlow * mix(0.98, 0.88, fresnel), 0.0, 0.98);
    gl_FragColor = vec4(milkCol, alpha);
  }
`,Re=`
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    float rippleCrest = sin(vUv.x * 37.699 + uTime * 7.5) * 0.5 + 0.5;
    float edgeFade = smoothstep(1.0, 0.35, vUv.y) * smoothstep(0.0, 0.15, vUv.y);
    float alpha = uIntensity * edgeFade * (0.45 + rippleCrest * 0.45);
    if (alpha < 0.02) discard;

    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float spec = pow(max(dot(N, normalize(vec3(0.4, 0.8, 0.5) + V)), 0.0), 48.0);
    vec3 col = vec3(0.99, 0.97, 0.92) + vec3(1.0) * spec * 0.5;
    gl_FragColor = vec4(col, alpha);
  }
`,Te=`
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;function Ge(P,x,f,v,d){const b=P.computeFrenetFrames(x,!1),n=[],m=[],l=[],u=[],a=new I,p=new I,h=new I,i=new I,o=new I;for(let g=0;g<=x;g++){const r=g/x;P.getPointAt(r,a),p.copy(b.normals[g]),h.copy(b.binormals[g]);const e=A.lerp(v,d,Math.pow(r,.72));for(let w=0;w<=f;w++){const R=w/f*Math.PI*2,S=Math.sin(R),G=-Math.cos(R);o.x=G*p.x+S*h.x,o.y=G*p.y+S*h.y,o.z=G*p.z+S*h.z,o.normalize(),i.x=a.x+e*o.x,i.y=a.y+e*o.y,i.z=a.z+e*o.z,n.push(i.x,i.y,i.z),m.push(o.x,o.y,o.z),l.push(r,w/f)}}for(let g=1;g<=x;g++)for(let r=1;r<=f;r++){const e=(f+1)*(g-1)+(r-1),w=(f+1)*g+(r-1),R=(f+1)*g+r,S=(f+1)*(g-1)+r;u.push(e,w,S,w,R,S)}const y=new te;return y.setAttribute("position",new Q(n,3)),y.setAttribute("normal",new Q(m,3)),y.setAttribute("uv",new Q(l,2)),y.setIndex(u),y}const Fe=({progress:P,quality:x,demoTimeRef:f})=>{const v=s.useRef(null),d=s.useRef(null),b=s.useRef(null),n=s.useRef(null),m=s.useRef(null),l=s.useRef(null),u=x==="mobile",a=u?14:28,p=s.useMemo(()=>new oe,[]),h=s.useMemo(()=>{const r=[];for(let e=0;e<a;e++){const w=e/a*Math.PI*2+e%5*.24,R=.08+e%4*.048,S=2+e%4*.45,G=e/a*1.1,T=.0085+e%3*.0035;r.push({ang:w,rad:R,speed:S,phase:G,size:T})}return r},[a]),i=s.useMemo(()=>{const r=[new c(0,0),new c(.18,0),new c(.25,.07),new c(.27,.24),new c(.19,.43),new c(.23,.56),new c(.2,.56),new c(.16,.42)],e=new L(r,u?20:30),w=new X(.16,.022,10,18,Math.PI*1.15),R=new fe(new I(j.x+.5,.62,.02),new I(j.x+.16,.28,.02),new I(j.x+.02,-.37,0)),S=Ge(R,u?18:28,u?10:14,.042,.021),G=[new c(.05,0),new c(.1,.03),new c(.15,.085),new c(.175,.12)],T=new L(G,u?18:26),N=new ee(1,6,6);return{pitcherGeom:e,pitcherHandle:w,streamGeom:S,crownGeom:T,dropGeom:N}},[u]),o=s.useMemo(()=>{const r=new k({color:"#e8eaed",metalness:.9,roughness:.16}),e=new k({color:"#cfa152",metalness:.88,roughness:.22}),w=new de({color:"#fffdf5",roughness:.1,metalness:0,clearcoat:.85,transparent:!0,opacity:.9});return{steelMat:r,brassBandMat:e,dropletMat:w}},[]),y=s.useMemo(()=>({uTime:{value:0},uFlow:{value:0},uProgressTrim:{value:1}}),[]),g=s.useMemo(()=>({uTime:{value:0},uIntensity:{value:0}}),[]);return s.useEffect(()=>()=>{Object.values(i).forEach(r=>r.dispose()),Object.values(o).forEach(r=>r.dispose())},[i,o]),H(({clock:r})=>{if(!v.current)return;const e=P.current,w=f?f.current:r.elapsedTime,R=M(.402,.432,e),S=M(.488,.522,e),G=e>.398&&e<.525;if(v.current.visible=G,!G)return;if(d.current){const F=A.lerp(j.x+1.78,j.x+.74,R)+S*1.15,V=A.lerp(.84,.6,R)+S*.42,C=A.lerp(.1,.96,M(.415,.445,e))*(1-S);d.current.position.set(F,V,.02),d.current.rotation.set(0,0,C)}const T=M(.42,.445,e)*(1-M(.478,.502,e)),N=M(.418,.44,e);m.current&&(m.current.uniforms.uTime.value=w,m.current.uniforms.uFlow.value=T,m.current.uniforms.uProgressTrim.value=N);const _=A.lerp(-.48,-.34,M(.42,.5,e));if(b.current&&l.current){b.current.visible=T>.06,b.current.position.set(j.x+.02,_-.015,0);const F=.92+Math.sin(w*11)*.12;b.current.scale.set(F*T,.8+T*.3,F*T),l.current.uniforms.uTime.value=w,l.current.uniforms.uIntensity.value=T}if(n.current&&(n.current.visible=T>.08,n.current.visible)){for(let F=0;F<a;F++){const V=h[F],C=(w*V.speed+V.phase)%1,K=Math.sin(C*Math.PI)*.21*T,W=(.045+C*V.rad*1.9)*T,D=j.x+.02+Math.cos(V.ang)*W,E=Math.sin(V.ang)*W,z=V.size*(1-C*.5)*T;p.position.set(D,_+K,E),p.rotation.set(Math.sin(V.ang)*.45,-V.ang,-Math.cos(V.ang)*.45),p.scale.set(z,z*2.1,z),p.updateMatrix(),n.current.setMatrixAt(F,p.matrix)}n.current.instanceMatrix.needsUpdate=!0}}),t.jsxs("group",{ref:v,name:"milk-pour-assembly",visible:!1,children:[t.jsxs("group",{ref:d,children:[t.jsx("mesh",{position:[0,-.25,0],geometry:i.pitcherGeom,material:o.steelMat,castShadow:!0}),t.jsx("mesh",{position:[.25,.02,0],rotation:[0,0,-Math.PI*.5],geometry:i.pitcherHandle,material:o.brassBandMat})]}),t.jsx("mesh",{geometry:i.streamGeom,children:t.jsx("shaderMaterial",{ref:m,vertexShader:Se,fragmentShader:je,transparent:!0,uniforms:y})}),t.jsx("mesh",{ref:b,geometry:i.crownGeom,visible:!1,children:t.jsx("shaderMaterial",{ref:l,vertexShader:Te,fragmentShader:Re,transparent:!0,side:se,depthWrite:!1,uniforms:g})}),t.jsx("instancedMesh",{ref:n,args:[i.dropGeom,o.dropletMat,a],frustumCulled:!1})]})},Ve=`
  attribute float aSeed;
  uniform float uTime;
  varying vec2 vUv;
  varying float vSeed;

  void main() {
    vUv = uv;
    vSeed = aSeed;
    vec3 pos = position;
    float sway = sin(uTime * 1.45 + uv.y * 4.2 + aSeed) * 0.095 * uv.y;
    pos.x += sway;
    pos.z += cos(uTime * 1.15 + uv.y * 3.8 + aSeed) * 0.045 * uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
  }
`,ze=`
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;
  varying float vSeed;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.55;
    for (int i = 0; i < 3; i++) {
      v += amp * noise(p);
      p *= 2.04;
      amp *= 0.45;
    }
    return v;
  }

  void main() {
    // Gaussian-smooth radial mask so edges NEVER show hard vertical quad lines
    vec2 centered = vec2((vUv.x - 0.5) * 2.0, vUv.y);
    float xMask = pow(smoothstep(1.0, 0.0, abs(centered.x)), 1.6);
    float yMask = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.24, vUv.y);

    vec2 flowUv = vec2(vUv.x * 2.2 + vSeed, vUv.y * 2.5 - uTime * 0.62);
    float wisp = fbm(flowUv + vec2(sin(uTime * 0.65 + vUv.y * 3.2) * 0.34, 0.0));
    float alpha = smoothstep(0.24, 0.74, wisp) * xMask * yMask * uIntensity * 0.42;

    if (alpha <= 0.008) discard;
    vec3 warmSteam = mix(vec3(0.95, 0.92, 0.86), vec3(1.0, 0.98, 0.94), wisp);
    gl_FragColor = vec4(warmSteam, alpha);
  }
`,ke=({progress:P,quality:x,demoTimeRef:f})=>{const v=s.useRef(null),d=s.useRef(null),n=x==="mobile"?5:8,{geometry:m,transforms:l}=s.useMemo(()=>{const a=new $(.92,1.35,6,10),p=new Float32Array(n),h=[],i=new oe;for(let o=0;o<n;o++){const y=o/n*Math.PI*2,g=.08+o%3*.14;p[o]=o*1.91,i.position.set(Math.cos(y)*g,0,Math.sin(y)*g*.55),i.rotation.set(0,(o%5-2)*.12,0),i.scale.setScalar(.86+o%3*.14),i.updateMatrix(),h.push(i.matrix.clone())}return a.setAttribute("aSeed",new he(p,1)),{geometry:a,transforms:h}},[n]),u=s.useMemo(()=>({uTime:{value:0},uIntensity:{value:0}}),[]);return s.useEffect(()=>{const a=v.current;return a&&(l.forEach((p,h)=>a.setMatrixAt(h,p)),a.instanceMatrix.needsUpdate=!0),()=>{m.dispose()}},[m,l]),H(({clock:a})=>{if(!v.current||!d.current)return;const p=P.current,h=f?f.current:a.elapsedTime,i=M(.495,.555,p)*(1-M(.625,.675,p));v.current.visible=i>.01,v.current.visible&&(d.current.uniforms.uTime.value=h,d.current.uniforms.uIntensity.value=i)}),t.jsx("instancedMesh",{ref:v,args:[m,void 0,n],position:[j.x,j.innerBottomY+.92,j.z],name:"cooking-steam-plumes",frustumCulled:!1,visible:!1,children:t.jsx("shaderMaterial",{ref:d,vertexShader:Ve,fragmentShader:ze,transparent:!0,depthWrite:!1,side:se,uniforms:u})})},Ne=({progress:P,quality:x,demoTimeRef:f})=>{const v=s.useMemo(()=>{const d=ce(),b=le(),n=ue();return{wood:d,tiles:b,copper:n}},[]);return s.useEffect(()=>()=>{v.wood.dispose(),v.tiles.dispose(),v.copper.dispose()},[v]),t.jsxs(t.Fragment,{children:[t.jsx(we,{progress:P,woodTextures:v.wood,tileTextures:v.tiles,quality:x}),t.jsx(ge,{progress:P,copperTextures:v.copper,quality:x,demoTimeRef:f}),t.jsx(Pe,{progress:P,quality:x,demoTimeRef:f}),t.jsx(Fe,{progress:P,quality:x,demoTimeRef:f}),t.jsx(ke,{progress:P,quality:x,demoTimeRef:f})]})};export{Ne as default};
