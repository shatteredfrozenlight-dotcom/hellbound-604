// Coated glass for the sights. From the side it is dark with a sheen that slides from violet to green as you turn, and a small bright window of
// sky in it; square on, you look through it. No picture is drawn twice.
import * as T from 'three';
const C={};
const V=`varying vec3 vN,vP;varying vec2 vU;void main(){vU=uv*2.-1.;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}`;
const F=`varying vec3 vN,vP;varying vec2 vU;uniform float uK,uAim,uR;uniform vec3 uSky;
void main(){vec3 v=normalize(-vP),n=normalize(vN);float r=length(vU);
 // the front of the glass bulges, so what it mirrors runs quickly across it
 vec3 b=normalize(n+vec3(vU*.55,0.));float f=1.-abs(dot(v,n));vec3 q=reflect(-v,b);
 float win=smoothstep(.55,.95,q.y+.25*q.x)*smoothstep(1.,.6,r),low=smoothstep(.2,-.7,q.y);
 vec3 coat=mix(vec3(.20,.07,.42),vec3(.05,.34,.30),clamp(.5+q.x*.9+q.y*.4,0.,1.));coat=mix(coat,vec3(.50,.20,.10),smoothstep(.55,1.,r)*.45);
 vec3 c=coat*(.22+.9*f)+uSky*win*.9+vec3(.28,.16,.10)*low*.18;float a=mix(.93-.30*(1.-f),.10+.42*pow(f,1.6)+win*.28,uK);
 a=max(a,smoothstep(.86,1.,r)*.9);c*=1.-.75*smoothstep(.84,1.,r);
 // eye to the glass: it clears, darkens toward the rim, and shows its mark: a lit chevron, stadia for the drop, and heavy posts
 if(uK<.5){float k=uAim;vec2 u=vU;float w=fwidth(u.x)*.9,e=smoothstep(.80,.985,r);vec3 q=vec3(.006,.008,.010);float o=e;
  float ch=abs(u.y+abs(u.x)*1.25)-.011;ch=max(ch,abs(u.x)-.052);float red=1.-smoothstep(0.,w,ch);
  float p=1.;p=min(p,max(abs(u.x)-.0035,max(u.y+.075,-u.y-.36)));for(int i=0;i<4;i++){float y=-.12-float(i)*.066;p=min(p,max(abs(u.y-y)-.0028,abs(u.x)-(.060-float(i)*.010)));}
  p=min(p,max(abs(u.y)-.011,.34-abs(u.x)));p=min(p,max(abs(u.x)-.011,u.y+.44));p=min(p,max(abs(u.y)-.0030,max(abs(u.x)-.36,.11-abs(u.x))));float ink=1.-smoothstep(0.,w,p);
  float oa=max(o,ink*.92);vec3 oc=mix(q,vec3(.004),ink*.5);oc=mix(oc,vec3(2.6,.12,.05),red*uR);oa=max(oa,red*uR);oa=max(oa,.05);c=mix(c,oc,k);a=mix(a,oa*uR+(1.-uR)*max(.04,e*.9),k);}
 gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export const SKY={value:new T.Color('#8fa8d8')};
// how far down the sights the player is, 0 to 1
export const GLASS={value:0};
export function glass(k,i=0){const key=k+i;return C[key]??=(m=>(m.dispose=()=>{},m))(new T.ShaderMaterial({vertexShader:V,fragmentShader:F,uniforms:{uK:{value:k=='glass'?1:0},uR:{value:i?0:1},uAim:GLASS,uSky:SKY},transparent:true,depthWrite:false,side:k=='glass'?2:0}))}
