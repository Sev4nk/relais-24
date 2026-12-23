attribute vec3 bind;
attribute float part;
varying vec3 p,n,world;
varying float id;
void main(){
 n=normalMatrix*normal;
 p=bind;id=part;world=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
