import * as T from 'three'

// One noise texture is shared with the fabric. Its mipmaps keep the banks of
// mist stable on small screens without a separate offscreen render.
export function sky(scene: T.Scene, noise: T.DataTexture) {
  const uniforms = {
    mist: { value: noise },
    time: { value: 0 },
    story: { value: 0 },
    aspect: { value: 1 },
    dawn: { value: 0 },
    focus: { value: 0.72 },
    size: { value: 1 }
  }
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms,
      vertexShader: `
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,.999,1.);}
    `,
      fragmentShader: `
      varying vec2 st;
      uniform float time,story,aspect,dawn,focus;
      uniform sampler2D mist;
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        return texture2D(mist,(i+f*f*(3.-2.*f)+.5)/128.).r;
      }
      float cloud(vec2 p){
        mat2 r=mat2(1.62,-1.31,1.31,1.62);
        float n=noise(p)*.54;
        p=r*p+7.21;
        n+=.273*noise(p);
        p=r*p+17.1;
        n+=.127*noise(p);
        p=r*p;
        return n+.06*noise(p);
      }
      void main(){
        vec2 q=vec2((st.x-focus)*aspect,st.y-.53);
        float halo=exp(-dot(q,q)*6.6);
        float sunrise=smoothstep(2.27,3.16,story);
        float hue=smoothstep(.3,1.08,story)*(1.-smoothstep(1.51,2.6,story));
        vec3 deep=mix(vec3(.037,.062,.158),vec3(.051,.081,.185),st.y);
        vec3 blue=mix(vec3(.157,.22,.476),vec3(.077,.343,.441),hue);
        blue=mix(blue,vec3(.346,.19,.42),sunrise);
        blue=mix(blue,vec3(.405,.342,.626),dawn);
        float wave=cloud(vec2(st.x*aspect*2.8+story*1.1+time*.006,st.y*3.1-story*.62));
        vec3 base=mix(deep,blue,halo*(.6+wave*.8));
        float milky=abs(q.y-q.x*.45+wave*.31-.33+.29*sin(story*2.));
        float band=exp(-milky*6.)*smoothstep(.15,.82,wave);
        base+=mix(vec3(.086,.077,.16),vec3(.13,.168,.23),hue)*band;
        base+=vec3(.07,.051,.022)*pow(halo,3.);
        vec3 horizon=mix(vec3(.41,.414,.663),vec3(.247,.584,.628),hue);
        horizon=mix(horizon,vec3(.85,.39,.36),sunrise);
        horizon=mix(horizon,vec3(1.,.759,.487),dawn);
        float low=1.-smoothstep(-.53,-.07,q.y+.12*(wave-.5));
        base=mix(base,horizon,low*(.27+.53*halo));
        float sun=length((q+vec2(.02,.183))*vec2(1.,1.05));
        base=mix(base,vec3(1.,.815,.575),dawn*exp(-sun*3.)*.9);
        base+=vec3(.38,.24,.095)*dawn*exp(-sun*9.);
        if(st.y<.44){
          vec2 cloudUV=vec2(q.x*4.8+story*.84+time*.009,st.y*8.6-story*1.3);
          float misty=cloud(cloudUV);
          float bank=st.y-.137-q.x*q.x*.15-.26*(misty-.53);
          float haze=smoothstep(-.1,.13,-bank)*(.63+.28*halo);
          vec3 lit=mix(horizon,vec3(.92,.796,.875),.34+.25*misty);
          base=mix(base,mix(blue,lit,smoothstep(-.1,.045,bank)),haze);
          float front=st.y-.021-(cloud(cloudUV*1.38+1.3+time*.012)-.38)*.175;
          base=mix(base,mix(deep,blue,.55),.9*(1.-smoothstep(-.08,.045,front)));
        }
        // A brief distant meteor crosses the clear strip above the horizon.
        float cycle=mod(time+3.9,9.);
        if(cycle<1.56){
          vec2 head=vec2(focus*aspect+.34-.67*cycle,.962-.243*cycle);
          vec2 r=vec2(st.x*aspect,st.y)-head;
          float along=dot(r,vec2(.94,.342));
          float trail=length(r-max(0.,along)*vec2(.94,.342));
          float life=smoothstep(0.,.23,cycle)*(1.-smoothstep(.73,1.56,cycle));
          base+=life*vec3(.83,.793,.663)*(.8*exp(-trail*695.-max(0.,along)*19.)+.63*exp(-length(r)*128.));
        }
        float vignette=smoothstep(.28,.78,abs(st.x-focus));
        base=mix(base,deep,vignette*.52);
        base=mix(base,deep,(1.-smoothstep(.0,.19,st.y))*.84);
        base+=(texture2D(mist,gl_FragCoord.xy/128.).r-.5)*.014;
        gl_FragColor=vec4(base,1.);
      }`
    })
  )
  backdrop.frustumCulled = false
  backdrop.renderOrder = -20
  scene.add(backdrop)
  let seed = 21943
  const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const stars = new T.BufferGeometry()
  const positions = []
  for (let i = 0; i < 1320; i++) positions.push(rnd(), rnd(), rnd())
  stars.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const canopy = new T.Points(
    stars,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
      uniform float time,story,aspect,focus,size;
      varying float light,rare;
      void main(){
        vec3 s=position;
        vec2 pt=fract(s.xy+vec2(-.052*story/ aspect,.077*story+time*.0015)*(.35+1.7*s.z));
        float haze=1.-smoothstep(.09,.44,abs(pt.x-focus)*aspect);
        rare=pow(s.z,12.);
        light=(.22+.55*s.z+.23*sin(s.x*655.+time*1.36))*(.37+.63*haze);
        light*=smoothstep(0.,.165,pt.y);
        gl_Position=vec4(pt*2.-1.,.99997,1.);
        gl_PointSize=(1.25+s.z*2.+rare*10.)*size;
      }
    `,
      fragmentShader: `
      varying float light,rare;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float d=length(p);
        float l=exp(-d*(7.+7.*rare))+rare*.22*exp(-d*6.);
        l+=max(0.,.34-abs(p.x)*1.9-abs(p.y))*rare;
        gl_FragColor=vec4(mix(vec3(.79,.866,1.),vec3(1.,.827,.54),rare),l*light);
      }`
    })
  )
  canopy.frustumCulled = false
  canopy.renderOrder = -8
  scene.add(canopy)
  return (p: number, t: number, aspect: number, center: number, dawn: number, dpr: number) => {
    uniforms.aspect.value = aspect
    uniforms.time.value = t
    uniforms.story.value = p
    uniforms.focus.value = center
    uniforms.dawn.value = dawn
    uniforms.size.value = dpr * Math.min(1, aspect * 0.82)
  }
}
