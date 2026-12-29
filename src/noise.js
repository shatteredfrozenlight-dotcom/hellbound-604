// Noise that several shaders share. It stands alone so that it is ready whatever order the other files load in
export const NOISE=`vec2 fh(vec2 p){p=fract(p*vec2(.3183099,.3678794)+vec2(.11,.17));p+=dot(p,p.yx+19.19);return fract(vec2(p.x*p.y*95.43,(p.x+p.y)*p.x*47.17));}
 float fn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fh(i).x,fh(i+vec2(1,0)).x,f.x),mix(fh(i+vec2(0,1)).x,fh(i+1.).x,f.x),f.y);}`;
