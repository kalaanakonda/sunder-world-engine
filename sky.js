// Celestial bodies are intersected analytically. They stay sharp even with a
// short camera far plane. Volumes have an independent, lower sample budget.
import * as THREE from 'three'

const vertex = /* glsl */ `
  varying vec3 vEye;
  varying vec2 vUV;
  uniform mat4 invProjection;
  void main() {
    vUV = position.xy * .5 + .5;
    vEye = (invProjection * vec4(position.xy, 1., 1.)).xyz;
    gl_Position = vec4(position.xy, 1., 1.);
  }
`

const common = /* glsl */ `
  varying vec3 vEye;
  varying vec2 vUV;
  uniform mat3 orientation;
  uniform vec3 sun;
  uniform float time, altitude, arid, space, escape;
  uniform float flash;
  uniform vec3 discharge;
  uniform vec4 blue, rust;

  float saturate1(float x) { return clamp(x, 0., 1.); }
  float hash(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float dither() {
    return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
  }
`

const celestial =
  common +
  /* glsl */ `
  uniform sampler2D home, caldera, weather, seaWeather;
  uniform vec3 companion;
  uniform float transit, aspectPx, finish;
  uniform vec3 horizonFog;
  float noise1(float x) {
    float i=floor(x), f=fract(x);
    return mix(hash(vec2(i,7.1)),hash(vec2(i+1.,7.1)),f)-.5;
  }
  float arcSection(vec2 uv,float seed,float drift) {
    float t=uv.y+seed;
    float x=noise1(t*14.)*.037+noise1(t*51.)*.029+noise1(t*131.)*.012+noise1(t*275.)*.007;
    float d=abs(uv.x+x-drift*uv.y);
    return 1.2*exp(-d*725.)+.32*exp(-d*212.)+.126*exp(-d*61.);
  }
  vec3 lightning(vec3 ray) {
    if(flash<.001 || ray.z>-.45 || altitude>1150.)return vec3(0.);
    vec2 q=ray.xy/-ray.z;
    q.x-=discharge.x/-discharge.z;
    q.y+=altitude/-discharge.z;
    float a=arcSection(q,1.4,.17);
    vec2 branch=q-vec2(.025,.22);
    a+=.57*arcSection(branch,6.5,-.42)*smoothstep(.069,.18,q.y)*(1.-smoothstep(.20,.22,q.y));
    float visible=smoothstep(0.,.075,q.y)*(1.-smoothstep(.29,.43,q.y));
    return vec3(.46,.64,1.12)*a*flash*visible*(1.-smoothstep(750.,1150.,altitude));
  }
  vec3 debris(vec3 ray) {
    if(space>.93 || ray.z>-.34 || ray.y<.09) return vec3(0.);
    vec2 q=ray.xy/-ray.z;
    vec3 glow=vec3(0.);
    for(int i=0;i<4;i++){
      float k=float(i);
      float t=(time+k*3.37+1.3)/14.73;
      float age=fract(t)*13.;
      if(age>1.)continue;
      vec2 key=vec2(k,floor(t));
      float side=hash(key+.39)<.5?-1.:1.;
      vec2 start=vec2(side*(hash(key+4.3)*.73+.023),.52+.43*hash(key+2.7));
      vec2 axis=normalize(vec2(-side*(.52+.41*hash(key+7.4)),-.71));
      float speed=.28+.49*hash(key+6.3);
      vec2 p=q-start-axis*age*speed;
      float along=-dot(p,axis);
      float lateral=abs(dot(p,vec2(axis.y,-axis.x)));
      float tail=exp(-lateral*780.-abs(along)*19.)*smoothstep(-.002,0.,along);
      float ember=exp(-length(p)*289.)*2.8;
      float trail=.25*exp(-lateral*137.-abs(along)*26.)*smoothstep(-.01,0.,along);
      glow+=vec3(1.8,.88,.32)*(tail+trail+ember)*smoothstep(0.,.12,age)*(1.-smoothstep(.44,1.,age));
    }
    return glow*(1.-smoothstep(.02,.89,space))*smoothstep(.09,.15,ray.y);
  }
  uniform sampler2D crust, layer;
  uniform float blastReady;
  // Forward and up for the orbital shot, matching the camera pitch of -0.78.
  const vec3 axisV=vec3(0.,-.70327942,-.71091354);
  const vec3 upV=vec3(0.,.71091354,-.70327942);
  const vec3 rightV=vec3(1.,0.,0.);
  vec2 closingFrame(vec3 dir) {
    return vec2(dir.x,dot(dir,upV))/max(.003,dot(dir,axisV));
  }

  // Angular spokes in the vaporized mantle, with coherent depth and drift.
  float jets(float angle,float timeSince){
    float p=angle*45.84;
    return .55*noise1(p+timeSince*.62)+.38*noise1(p*2.52)+.28*noise1(p*6.64-timeSince);
  }
  vec3 ejecta(vec2 p,float t,float scale,float seed) {
    float z=pow(1.+max(t,0.)*.86,.87);
    vec2 grid=p*(scale/z)+seed;
    vec2 id=floor(grid);
    float h=hash(id);
    if(h<.64)return vec3(0.);
    vec2 offset=fract(grid)-.13-.74*vec2(hash(id+13.),hash(id-9.));
    float radius=length(p);
    float d=radius/(.185*z);
    vec2 flight=p/max(.0001,radius);
    float tail=dot(offset,flight);
    float lat=dot(offset,vec2(flight.y,-flight.x));
    float elongation=1.+max(0.,.8-t)*5.;
    float size=mix(.013,.054,h*h);
    float w=length(vec2(lat,tail/elongation))/size;
    float core=exp(-w*w*1.2);
    float glow=exp(-w*1.32);
    float visible=smoothstep(.04,.54,d)*(1.-smoothstep(.72,1.54,d));
    vec3 heat=mix(vec3(.3,.46,.62),vec3(2.3,.63,.13),hash(id+.7));
    return heat*visible*(core+glow*.86)*(.09+.91*h*h)*exp(-.194*t);
  }
  vec2 globeUV(vec3 n) {
    return vec2(atan(n.x,n.z),asin(clamp(n.y,-1.,1.))) * vec2(.159154943,.318309886) + .5;
  }
  // Hash only neighboring angular cells, with a pixel-sized diffraction core.
  float stars(vec2 st, float frequency, float abundance) {
    vec2 p = st * frequency;
    vec2 cell = floor(p);
    float h = hash(cell);
    vec2 q = fract(p) - mix(vec2(.14),vec2(.86),vec2(hash(cell+9.4),hash(cell-17.9)));
    float w = clamp(aspectPx * frequency * mix(.71,.37,escape), .025, .145);
    float flux = smoothstep(1.-abundance,1.,h);
    return pow(flux,4.) * exp(-dot(q,q)/(w*w)) * min(1., .12/w);
  }
  vec3 cosmic(vec3 ray) {
    float turn=.38*transit;
    ray.yz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*ray.yz;
    vec2 uv = globeUV(ray);
    float band = dot(ray,normalize(vec3(.51,.82,-.19)));
    float haze = texture2D(weather,uv+vec2(.27,.18)).r;
    float dust = texture2D(weather,uv*vec2(2.6,1.8)).r;
    float core = exp(-abs(band)*5.);
    vec3 col = vec3(.00094,.0024,.0063) +
      mix(vec3(.013,.032,.064),vec3(.081,.045,.033),haze) *
      core * (.04+haze) * (.21+dust) * (1.-.75*exp(-abs(band+(.3-dust)*.17)*21.));
    vec2 st=uv*vec2(6.283185,3.141593);
    float bright = stars(st,51.,.046);
    float faint = stars(st+vec2(.32,.34),166.,.16);
    vec3 tint=mix(vec3(.56,.79,1.),vec3(1.,.68,.43),haze);
    return col + tint * (bright*.87+faint*(.155+.46*core));
  }
  vec3 starLight(vec3 ray, vec3 dir, vec3 tint, float size, float air) {
    float d=length(ray-dir);
    float core=1.-smoothstep(size-.0013,size+.0013,d);
    float halo=.26*exp(-d*6.)*air + .022*size/(size+d*d) +
               1.13*exp(-d*34.) + 2.16*exp(-d*87.);
    return tint*(halo+core*19.);
  }
  float cloudCover(vec2 uv, float wet) {
    float v=wet>.5?texture2D(seaWeather,uv).r:texture2D(weather,uv).r;
    return smoothstep(mix(.19,.10,wet),.83,v)*.9 + v*.10;
  }
  // Two independent surfaces, a moving cloud deck and a refractive limb.
  vec3 world(vec3 back, vec3 ray, vec4 body, bool earth, inout float mask) {
    vec3 axis=body.xyz;
    float s=body.w;
    float ca=dot(axis,ray), c=sqrt(max(0.,1.-s*s));
    if(s<.001 || ca<c-.21*s) return back;
    float edge=(c-ca)/s;
    float width=max(.000065,aspectPx*mix(.91,.5,escape));
    float cover=1.-smoothstep(-width,width,edge);
    float rayDist=ca-sqrt(max(0.,ca*ca-c*c));
    vec3 n=normalize(ray*rayDist-axis);
    vec3 light=earth?normalize(vec3(.80,.41,.27)):normalize(vec3(-.86,.41,.35));
    if(escape>.5) {
      light=earth?normalize(vec3(.84,.25,-.31)):normalize(vec3(-.81,.59,.13));
    } else {
      light=normalize(mix(light,vec3(-.32,.84,.33),smoothstep(.25,.84,-axis.y)));
    }
    float mu=dot(n,light);
    float rimLight=smoothstep(-.29,.64,mu);
    vec3 air=earth?vec3(.124,.52,1.17):vec3(.08,.54,1.31);
    vec3 horizonLight=mix(air*.14,mix(air,vec3(1.42,.82,.49),.19),rimLight);
    float glow=mix(1.,1.3,1.-space);
    float outer=max(0.,edge);
    float shell=glow*(.82*exp(-outer*168.)+.265*exp(-outer*49.)+.067*exp(-outer*16.))*(1.-smoothstep(.12,.19,outer));
    vec3 haze=horizonLight*shell;
    if(edge>width) return back+haze;
    float longitude=earth?-.245+.064*transit:.025;
    float tilt=smoothstep(.06,.88,-axis.y)-smoothstep(.57,.98,axis.y);
    vec3 localN=n;
    float roll=tilt*1.24;
    localN.yz=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*n.yz;
    vec2 uv=globeUV(localN)+vec2(longitude + .00013*time + transit*.018 + finish*(earth ? .001:-.0015),0.);
    vec2 flow=uv+vec2(earth ? .458:.011,0.)+vec2(.000063*time,0.);
    float wet=earth?1.:0.;
    float clouds=cloudCover(flow,wet);
    vec4 albedo=earth?texture2D(home,uv):texture2D(caldera,uv);
    vec3 surface=albedo.rgb;
    float towns=(1.-albedo.a)*(.19+.81*space);
    float sea=earth?smoothstep(.009,.071,surface.b-surface.g*.69):
                    smoothstep(.006,.052,surface.b-surface.r);
    // Add a second octave of topography on the orbital approach.
    float closeUp=smoothstep(.54,.94,s);
    float cloudBreak=0.;
    if(closeUp>0.){
      vec2 local=uv*vec2(7.4,7.2)+vec2(.3,.14);
      vec3 detail=texture2D(caldera,local).rgb;
      surface*=mix(vec3(1.),.55+2.17*detail,closeUp*.68*(1.-sea));
      surface*=mix(vec3(1.),.63+1.64*texture2D(caldera,local*4.7).rgb,smoothstep(.82,.98,s)*.64*(1.-sea));
      vec2 steep=mat2(.82,.57,-.57,.82)*local*3.81;
      steep+=.037*texture2D(weather,local*1.3).rr;
      float crags=texture2D(caldera,steep).r-texture2D(caldera,steep,3.2).r;
      vec2 micro=mat2(.26,.965,-.965,.26)*steep*3.71;
      float veins=texture2D(caldera,micro).r-texture2D(caldera,micro,2.4).r;
      float bumps=clamp(.92+1.84*crags+1.73*veins,.31,1.72);
      surface*=mix(1.,bumps,closeUp*(1.-sea));
      float macroWeather=texture2D(weather,local).r;
      float fineWeather=texture2D(weather,steep*1.37).r;
      float shadowWeather=texture2D(weather,steep*1.37+vec2(-.002,.003)).r;
      cloudBreak=(fineWeather-shadowWeather)*closeUp;
      clouds=clamp(clouds+closeUp*((macroWeather-.28)*.4+(fineWeather-.26)*.36-.056),0.,1.);
    }
    float shadow=cloudCover(flow+vec2(earth ? .0019:-.0019,.0022),wet);
    float lowLight=clamp(.71*mu+.36,0.,1.);
    vec3 direct=mix(vec3(1.54,.66,.35),vec3(1.65,1.51,1.32),smoothstep(-.03,.49,mu));
    float lambert=smoothstep(-.125,.075,mu)*pow(max(0.,.97*mu+.095),.74);
    vec3 radiance=surface*(direct*lambert*(1.-.69*shadow)+vec3(.006,.017,.037));
    float glint=pow(max(0.,dot(n,normalize(light-ray))),172.)*(.33+.24*clouds);
    radiance+=towns*vec3(4.5,1.5,.39)*(1.-smoothstep(-.16,.22,mu));
    radiance+=sea*glint*vec3(1.8,1.37,.96)*lambert;
    vec3 cloudColor=vec3(.71,.80,.91)*(.009+.022*lowLight)+
                     direct*(.74+.22*(clouds-shadow))*saturate1(lambert+.09*lowLight);
    radiance=mix(radiance,cloudColor*clamp(.99+cloudBreak*1.4,.49,1.35),clouds*(earth ? .94:.91));
    radiance*=1.-.37*closeUp;
    // Ozone and dust wash out the terrain at grazing angles.
    float viewCos=saturate1(-dot(n,ray));
    float optical=pow(1.-viewCos,2.28);
    radiance+=air*(.014+.116*lambert)*(.29+optical);
    radiance=mix(radiance,horizonLight*.78,optical*.56);
    radiance+=glow*horizonLight*(1.27*exp(-viewCos*13.)+.24*optical);
    radiance+=air*exp(-viewCos*3.46)*(.05+.18*rimLight);
    mask=max(mask,cover);
    return mix(back+haze,radiance,cover);
  }
  vec3 airlight(vec3 ray, vec3 bg, float mask) {
    float up=max(0.,ray.y);
    float sunward=pow(max(0.,dot(ray,sun)),3.);
    vec3 high=mix(vec3(.025,.121,.266),vec3(.017,.074,.167),arid);
    vec3 medium=mix(vec3(.238,.327,.481),vec3(.133,.215,.323),arid);
    vec3 low=mix(vec3(1.82,.637,.215),vec3(.59,.427,.32),arid);
    vec3 sky=mix(high,medium,exp(-up*3.7));
    sky=mix(sky,low,exp(-up*8.1)*(.64+.36*sunward));
    vec3 warmth=mix(vec3(1.24,.52,.154),vec3(.34,.107,.059),arid);
    float angle=length(ray-sun);
    sky+=warmth*(.39*sunward + exp(-angle*9.)*.83);
    float unbroken=(1.-arid)*(1.-smoothstep(160.,980.,altitude));
    float absorption=mix(.87,.76,arid)*(.108+.892*exp(-up*4.42));
    absorption=mix(absorption,.067+.85*exp(-up*6.91),unbroken);
    float luma=dot(bg,vec3(.2126,.7152,.0722));
    vec3 vivid=max(vec3(0.),mix(vec3(luma),bg,1.13));
    bg=mix(bg,vivid*1.39,unbroken*mask);
    float air=1.-space;
    vec3 scattered=sky*mix(1.,absorption,mask);
    vec3 col=bg*mix(1.,mix(.003,1.-absorption,mask),air)+scattered*air;
    // Resolve solar discs after extinction so that they can still bloom.
    col+=starLight(ray,sun,mix(vec3(1.,.75,.41),vec3(1.,.58,.27),arid),.014,air)*(1.-mask)*mix(1.,.64,arid);
    col+=starLight(ray,companion,vec3(.55,.83,1.),.008,air)*(1.-mask)*(.16+.53*space+.36*escape);
    // Grazing view of the far upper ice layer.
    float cover=(1.-smoothstep(5000.,9100.,altitude))*smoothstep(.018,.145,up)*air;
    if(cover>.001){
      vec2 coord=ray.xz/(.09+up)*clamp(1.-altitude/8400.,.15,1.);
      float ice=texture2D(weather,coord*vec2(.13,.059)+vec2(.48+.00042*time,.13)).r;
      float sheet=.162*smoothstep(.20,.83,ice)*(1.-.56*unbroken*mask);
      col=mix(col,sky*.78+mix(vec3(.6,.39,.23),vec3(.095,.084,.093),arid),cover*sheet);
    }
    float basin=arid*(1.-smoothstep(90.,500.,altitude));
    float base=(1.-smoothstep(.018,.119+.344*basin,ray.y))*(1.-smoothstep(90.,2400.,altitude))*air;
    col=mix(col,horizonFog,base);
    return col+debris(ray)+lightning(ray);
  }
  // The impact front travels across the visible hemisphere. Each plate's
  // displacement is tied to the same fault texture as its molten edges.
  vec3 collapse(vec3 col,vec3 ray,vec2 film) {
    float sec=finish;
    float len=length(film);
    float since=sec-12.;
    float fall=smoothstep(9.,11.88,sec);
    float ignition=smoothstep(2.18,2.29,sec)*(1.-smoothstep(2.30,3.27,sec));
    float theta=atan(film.y,film.x+1e-8);
    float expansion=clamp((sec-2.2)/3.29,0.,1.);
    float heat=smoothstep(2.26,8.68,sec);
    float dust=texture2D(weather,film*.89+vec2(.03,.12)).r;
    float jet=jets(theta,sec)*(.71+.29*smoothstep(0.,.9,len));
    float shock=1.-smoothstep(4.95,6.3,sec);
    if(sec<12.) {
      float radius=rust.w/sqrt(max(.0001,1.-rust.w*rust.w));
      vec2 disk=film/max(radius,.001);
      float r=length(disk);
      float coverage=0.;
      if(r<1.65) {
        vec2 coord=clamp(.5+.43*disk,.002,.998);
        // R stores proximity to the fracture network. G sets the local
        // rupture delay and B moves each broken plate as a unit.
        vec3 plates=texture2D(crust,coord).rgb;
        vec2 warped=disk;
        float breakage=(.014*heat+.43*fall*fall);
        warped+=breakage*((plates.b-.5)*disk+.406*(plates.bg-.5));
        vec3 crackedRay=normalize(axisV+(rightV*warped.x+upV*warped.y)*radius);
        vec3 shellColor=world(col,crackedRay,rust,false,coverage);
        col=mix(shellColor,col,smoothstep(1.29,1.65,r));
        if(sec>2.18 && coverage>.002) {
          float cracks=plates.r;
          float pulse=abs(1.33*expansion - (asin(min(1.,r*.967))*.765 + (plates.g-.42)*.044));
          float wave=(4.7*exp(-pulse*168.)+.78*exp(-pulse*34.)+.18*exp(-pulse*9.))*shock;
          float aftermath=1.-smoothstep(.0,.12,abs(pulse-.063));
          float reach=1.55*smoothstep(2.18,8.72,sec);
          float rupture=smoothstep(-.19,.04,reach-r-.34*(plates.g-.28));
          float melt=clamp(heat*.72+.73*fall,0.,1.);
          float spacing=1.-cracks;
          float veins=exp(-spacing*mix(45.,13.,melt));
          float inner=exp(-spacing*mix(102.,32.,melt));
          float spill=exp(-spacing*mix(13.,3.4,melt))*.52;
          float turbulence=texture2D(weather,coord*vec2(3.3,1.74)+sec*.006).r;
          float magma=rupture*(.31+2.3*turbulence)*(.43+.81*melt);
          vec3 ore=vec3(2.8,.26,.024)*(veins*1.67+spill)+vec3(3.5,2.1,.65)*inner;
          vec3 fluid=vec3(1.44,.171,.016)*smoothstep(.53,1.,melt)*(.24+.69*turbulence);
          float soot=smoothstep(.26,.87,melt)*(.42+.54*plates.g);
          vec3 damage=ore*magma+fluid;
          damage+=vec3(.51,1.17,1.81)*wave*(.63+turbulence);
          damage+=vec3(1.26,.43,.18)*aftermath*.23*shock;
          col=col*(1.-coverage*soot)+damage*coverage;
        }
      }
      // Incandescent surface gas is stripped off while the core contracts.
      float shell=abs(len-radius*(1.+.03*heat*sin(17.*theta)));
      float ash=(.14+fall*1.55)*exp(-shell*mix(33.,10.,fall));
      float inflow=pow(max(0.,jet+.49),3.2)*exp(-len*4.5);
      float inhale=1.+.56*sin(theta*37.+sin(theta*7.)*3.+len*9.+sec*2.);
      col+=vec3(1.92,.36,.055)*heat*(ash*(.24+dust)+fall*inflow*inhale);
      col+=vec3(1.2,.74,.24)*fall*fall*exp(-len*7.2)*(1.+jet);
      col+=vec3(.55,1.32,2.11)*ignition*(8.*exp(-len*54.)+1.24*exp(-len*12.));
      col+=vec3(1.2,.59,.22)*ignition*exp(-abs(film.y)*390.-abs(film.x)*3.);
    }
    // The compression flash, then a radiating, progressively cooling remnant.
    float peak=exp(-abs(since)*(since<0.?11.3:4.59));
    if(since>0.) {
      if(blastReady>.5) {
        vec2 tap=.65/vec2(textureSize(layer,0));
        vec4 debris=.4*texture2D(layer,vUV)+.15*(
          texture2D(layer,vUV+tap)+texture2D(layer,vUV-tap)+
          texture2D(layer,vUV+vec2(tap.x,-tap.y))+texture2D(layer,vUV+vec2(-tap.x,tap.y)));
        float clear=.28+.72*smoothstep(.16,.31,length(film-closingFrame(blue.xyz)));
        col=mix(col,col*(1.-debris.a)+debris.rgb,clear);
      }
      float outer=pow(since,.79)*.254;
      float r=abs(len-outer*(.983+.062*jet));
      float shockfront=exp(-r*93./(.52+outer))+.30*exp(-r*18./(.59+outer));
      float alpha=exp(-since*1.47);
      col+=vec3(1.11,.44,.13)*shockfront*alpha*(1.+dust);
      col+=ejecta(film,since,126.,58.6);
      col+=ejecta(film,since*.75,279.,2.6);
      col+=vec3(1.27,.32,.119)*exp(-len*6.8-since*.47)*(.65+jet);
      col+=vec3(3.4,1.1,.26)*exp(-len*71.-since*.21);
    }
    col+=vec3(1.6,1.02,.56)*peak*((24.+9.*jet)*exp(-len*7.)+.97*exp(-len*1.6));
    col+=vec3(.68,1.14,1.61)*sqrt(peak)*(7.*exp(-abs(film.y)*176.)+1.42*exp(-abs(film.y)*26.))*exp(-abs(film.x)*2.3);
    return col;
  }
  void main() {
    vec3 ray=normalize(orientation*vEye);
    vec3 col=space>.001?cosmic(ray):vec3(0.);
    float mask=0.;
    if(escape>.5) {
      vec2 film=closingFrame(ray);
      // Render the far Earth in its own tangent frame. This compensates
      // the stretched limb at the edge of a rectilinear wide-angle lens.
      vec2 off=film-closingFrame(blue.xyz);
      vec3 east=normalize(cross(blue.xyz,upV));
      vec3 north=cross(east,blue.xyz);
      vec3 homeRay=normalize(blue.xyz+east*off.x+north*off.y);
      col=world(col,homeRay,blue,true,mask);
      vec2 solar=film-closingFrame(sun);
      col+=starLight(normalize(vec3(solar,-1.)),vec3(0.,0.,-1.),vec3(1.,.79,.47),.012,0.);
      col=collapse(col,ray,film);
    } else {
      if(space>.001 || ray.y>.018 || altitude>90.) {
        col=world(col,ray,blue,true,mask);
        col=world(col,ray,rust,false,mask);
      }
      col=airlight(ray,col,mask);
    }
    gl_FragColor=vec4(max(vec3(0.),col+(dither()-.5)*.0006),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const volume =
  common +
  /* glsl */ `
  uniform highp sampler3D atlas;
  uniform vec2 origin;
  uniform vec3 bank;
  uniform vec2 cloudLayer;
  uniform float samples;
  uniform sampler2D grain;
  float shape(vec3 p, float h, bool coarse) {
    float cap=smoothstep(.01,.127,h)*(1.-smoothstep(.42,.96,h));
    if(cap<.001)return 0.;
    vec2 weather=textureLod(atlas,p*vec3(.000070,.000042,.000070),0.).rg;
    float threshold=mix(.725,.661,arid);
    // A cumuliform updraft over the flight corridor keeps the ascent and
    // descent inside a cloud even when the prevailing wind changes.
    vec3 extent=(p-bank)*vec3(.00162,.00237,.00148);
    float bankShape=max(0.,1.-dot(extent,extent));
    float field=.49*weather.r+.18*weather.g+.31*cap;
    field=mix(field,.843+.23*(weather.g-.5),bankShape);
    if(field<threshold-.18) return 0.;
    vec2 cells=textureLod(atlas,p*vec3(.000275,.000288,.000275),0.).rg;
    float base=field+.31*(cells.r-.46)+.21*(cells.g-.56);
    float d=base-threshold;
    if(d<-.072)return 0.;
    if(!coarse){
      vec2 crest=textureLod(atlas,p*.00103+vec3(.0041*time,0.,0.),0.).rg;
      float roughness=.123*(crest.r-.54)+.11*(crest.g-.56);
      if(samples>=25.) {
        vec2 spray=textureLod(atlas,p*.0031+vec3(.012*time,0.,.0015*time),0.).rg;
        roughness+=.07*(spray.r+spray.g-1.06);
      }
      d+=roughness;
    }
    return cap*smoothstep(-.019,.157,d);
  }
  float lightProbe(vec3 p, float invLayer) {
    float h=(p.y-cloudLayer.x)*invLayer;
    return shape(p,h,true);
  }
  void main() {
    vec3 dir=normalize(orientation*vEye);
    float ry=abs(dir.y)>.0001?dir.y:(dir.y<0.?-.0001:.0001);
    float a=(cloudLayer.x-altitude)/ry;
    float b=(cloudLayer.y-altitude)/ry;
    float enter=max(0.,min(a,b));
    float leave=min(33000.,max(a,b));
    if(enter>=leave){gl_FragColor=vec4(0.);return;}
    float inside=smoothstep(cloudLayer.x-180.,cloudLayer.x+120.,altitude)*
                 (1.-smoothstep(cloudLayer.y-210.,cloudLayer.y+220.,altitude));
    leave=min(leave,enter+mix(13000.,4300.,inside));
    float ds=(leave-enter)/samples;
    float jitter=texture2D(grain,gl_FragCoord.xy/128.).r;
    float distanceAlongRay=enter+jitter*ds;
    vec3 origin3=vec3(origin.x+time*mix(11.,48.,arid),altitude,origin.y+time*6.);
    vec3 p=origin3+distanceAlongRay*dir;
    float invLayer=1./(cloudLayer.y-cloudLayer.x);
    float cosine=max(0.,dot(sun,dir));
    float halo=pow(cosine,14.)*.74+pow(cosine,92.)*1.7;
    vec3 key=mix(vec3(2.31,1.27,.59),vec3(.62,.32,.21),arid);
    vec3 fill=mix(vec3(.119,.141,.215),vec3(.026,.033,.059),arid);
    vec3 veiling=mix(vec3(.74,.46,.357),vec3(.211,.145,.129),arid);
    float transmission=1.;
    vec3 scatter=vec3(0.);
    for(int i=0;i<42;i++){
      if(float(i)>=samples || transmission<.012)break;
      float h=(p.y-cloudLayer.x)*invLayer;
      float density=shape(p,h,false);
      if(density>.001) {
        // Keep the same optical column when reducing the light-ray budget.
        float column;
        if(samples<25.) {
          column=lightProbe(p+sun*147.,invLayer)*1.86+
                 lightProbe(p+sun*575.,invLayer)*2.24;
        } else {
          column=lightProbe(p+sun*113.,invLayer)*1.23+
                 lightProbe(p+sun*370.,invLayer)*1.68+
                 lightProbe(p+sun*810.,invLayer)*1.19;
        }
        float light=.73*exp(-1.83*column)+.21*exp(-.55*column)+.06*exp(-.18*column);
        float powder=1.-exp(-density*4.);
        float edge=1.-smoothstep(.03,.65,density);
        float phase=(.58+halo)*(.39+.61*powder)+.22*edge;
        vec3 illumination=key*(phase*light+.014)+fill*(.56+1.41*h);
        illumination+=vec3(.43,.63,1.21)*flash*exp(-length(discharge-dir*distanceAlongRay)*.00147);
        float distFog=1.-exp(-distanceAlongRay*.000053);
        illumination=mix(illumination,veiling,distFog*.79);
        float removed=1.-exp(-ds*(.0061+.00165*arid)*density);
        scatter+=transmission*removed*illumination;
        transmission*=1.-removed;
      }
      p+=ds*dir;
      distanceAlongRay+=ds;
    }
    vec3 center=mix(rust.xyz,blue.xyz,arid);
    float opening=smoothstep(mix(.208,.13,arid),mix(.485,.47,arid),length(center-dir));
    float direct=smoothstep(.025,.23,length(dir-sun));
    float horizonWindow=mix(mix(mix(.043,.07,arid),1.,opening)*(.2+.8*direct),1.,smoothstep(90.,800.,altitude));
    float visibility=horizonWindow*(1.-smoothstep(11500.,33000.,enter))*(1.-smoothstep(13800.,16000.,altitude))*
                     (1.-.68*smoothstep(5200.,15900.,altitude));
    gl_FragColor=vec4(scatter,1.-transmission)*visibility;
  }
`

const blast =
  common +
  /* glsl */ `
  uniform highp sampler3D atlas;
  uniform sampler2D grain;
  uniform float finish,samples;
  const vec3 axisV=vec3(0.,-.70327942,-.71091354);
  const vec3 upV=vec3(0.,.71091354,-.70327942);
  void main(){
    float age=max(0.,finish-12.);
    vec3 ray=normalize(orientation*vEye);
    vec2 film=vec2(ray.x,dot(ray,upV))/max(.005,dot(ray,axisV));
    float radius=.043+.792*(1.-exp(-age*.355))+.008*age;
    vec2 disk=film/radius;
    if(length(disk)>1.69){gl_FragColor=vec4(0.);return;}
    float jitter=texture2D(grain,gl_FragCoord.xy/128.).r;
    float scale=2.74/samples;
    float trans=1.;
    vec3 light=vec3(0.);
    float ageDamp=exp(-age*.487);
    for(int i=0;i<38;i++){
      if(float(i)>=samples || trans<.015)break;
      float z=((float(i)+jitter)*scale-1.37);
      vec3 p=vec3(disk*(1.+z*.155),z);
      p.y+=.146*p.x;
      p.y*=1.18;
      float radius3=length(p);
      if(radius3>1.48)continue;
      vec3 dir=p/max(.001,radius3);
      vec2 noise=textureLod(atlas,dir*.54+p*.124+vec3(.12,.215,.40),0.).rg;
      vec2 macro=textureLod(atlas,p*.87+dir*.34+age*.008,0.).rg;
      float flow=.38+noise.r*.82+noise.g*.18;
      float shell=radius3/flow;
      float coreFall=smoothstep(.18,.52,shell);
      float contour=(1.-smoothstep(.78,1.15,shell))*coreFall;
      if(contour<.001)continue;
      vec3 s=p*2.74+dir*1.96+vec3(age*.019,.0,-age*.034)+.053*macro.r;
      vec2 cells=textureLod(atlas,s,0.).rg;
      float wisps=textureLod(atlas,s*3.37,0.).r;
      float body=.39*macro.r+.27*macro.g+.38*cells.r+.18*cells.g+.27*wisps;
      float density=contour*smoothstep(.54,1.08,body);
      if(density<.005) continue;
      float inner=smoothstep(.61,1.023,body)*coreFall;
      float hot=pow(.27+macro.r,2.82)*(.26+inner);
      float filaments=smoothstep(.18,.92,hot)*(.33+.67*wisps);
      float shellHeat=(1.-smoothstep(.56,1.17,shell));
      float flame=hot*shellHeat;
      vec3 soot=vec3(.006,.014,.033)*(.52+inner);
      vec3 glow=vec3(1.77,.318,.049)*flame+vec3(1.8,1.07,.38)*filaments*shellHeat;
      vec3 bounce=vec3(.071,.148,.236)*(.54+dot(dir,vec3(-.46,.29,.43)))*inner;
      float extinction=exp(-age*.175);
      vec3 scatter=soot+bounce+glow*ageDamp*(.76+1.98*ageDamp);
      scatter+=vec3(.96,.16,.039)*pow(filaments,2.)*extinction;
      float extinguish=1.-exp(-scale*density*(.32+6.4*extinction));
      light+=trans*extinguish*scatter;
      trans*=1.-extinguish;
    }
    gl_FragColor=vec4(light,1.-trans);
  }
`

const composite =
  common +
  /* glsl */ `
  uniform sampler2D layer;
  uniform vec2 cloudLayer;
  uniform vec2 clipping;
  void main() {
    vec2 pixel=.62/vec2(textureSize(layer,0));
    vec4 cloud=.40*texture2D(layer,vUV)+.15*(
      texture2D(layer,vUV+pixel)+texture2D(layer,vUV-pixel)+
      texture2D(layer,vUV+vec2(pixel.x,-pixel.y))+texture2D(layer,vUV+vec2(-pixel.x,pixel.y)));
    if(cloud.a<.002) discard;
    vec3 dir=normalize(orientation*vEye);
    float dy=max(0.,max(cloudLayer.x-altitude,altitude-cloudLayer.y));
    float range=max(8.,dy/max(.0001,abs(dir.y))) * abs(normalize(vEye).z);
    float n=clipping.x, f=clipping.y;
    #ifdef USE_LOGDEPTHBUF
      gl_FragDepth=clamp(log2(1.+range)/log2(1.+f),0.,1.);
    #else
      gl_FragDepth=clamp((f-f*n/max(range,n))/(f-n),0.,1.);
    #endif
    gl_FragColor=vec4(cloud.rgb/cloud.a,cloud.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function volumeTexture() {
  const t = new THREE.Data3DTexture(new Uint8Array([128, 128]), 1, 1, 1)
  t.format = THREE.RGFormat
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping
  t.unpackAlignment = 1
  t.needsUpdate = true
  return t
}

const smooth = (lo, hi, x) => THREE.MathUtils.smoothstep(x, lo, hi)
const lerp = THREE.MathUtils.lerp
const v = (value) => ({ value })

function body(target, yaw, pitch, radius) {
  const h = Math.cos(pitch)
  target.set(h * Math.sin(yaw), Math.sin(pitch), -h * Math.cos(yaw), Math.sin(radius))
}
function triangle() {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  return g
}

export function createSky(scene, renderer, low = false) {
  const loader = new THREE.TextureLoader()
  function load(name, color = false) {
    const t = new THREE.Texture()
    const late = name === 'earth.png' || name === 'ocean-weather.webp'
    function request() {
      loader.load(new URL('./sky/' + name, import.meta.url).href, (texture) => {
        t.image = texture.image
        t.needsUpdate = true
      })
    }
    if (late) queueMicrotask(request)
    else request()
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    if (color) t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 2
    return t
  }
  const target = new THREE.WebGLRenderTarget(2, 2, {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: false,
  })
  const grain = new THREE.DataTexture(new Uint8Array(128 * 128).fill(128), 128, 128, THREE.RedFormat)
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.needsUpdate = true
  const binary = new THREE.FileLoader().setResponseType('arraybuffer')
  binary.load(new URL('./sky/blue-noise.bin', import.meta.url).href, (data) => {
    if (data.byteLength === 128 * 128) {
      grain.image.data.set(new Uint8Array(data))
      grain.needsUpdate = true
    }
  })
  const u = {
    horizonFog: v(new THREE.Color()),
    grain: v(grain),
    finish: v(0),
    blastReady: v(0),
    crust: v(load('crust.webp')),
    time: v(0),
    altitude: v(0),
    arid: v(0),
    space: v(0),
    escape: v(0),
    transit: v(0),
    flash: v(0),
    origin: v(new THREE.Vector2()),
    bank: v(new THREE.Vector3()),
    cloudLayer: v(new THREE.Vector2(890, 2360)),
    discharge: v(new THREE.Vector3()),
    clipping: v(new THREE.Vector2()),
    sun: v(new THREE.Vector3()),
    companion: v(new THREE.Vector3()),
    blue: v(new THREE.Vector4()),
    rust: v(new THREE.Vector4()),
    orientation: v(new THREE.Matrix3()),
    invProjection: v(new THREE.Matrix4()),
    atlas: v(volumeTexture()),
    home: v(load('earth.png', true)),
    caldera: v(load('caldera.webp', true)),
    weather: v(load('jetstream.webp')),
    seaWeather: v(load('ocean-weather.webp')),
    layer: v(target.texture),
    samples: v(24),
    aspectPx: v(0.001),
  }
  u.weather.value.format = THREE.RedFormat
  u.seaWeather.value.format = THREE.RedFormat
  let ready = false
  function setLow(enabled) {
    low = !!enabled
  }
  binary.load(
    new URL('./sky/volume.bin', import.meta.url).href,
    (data) => {
      if (data.byteLength !== 96 ** 3 * 2) {
        console.warn('Cloud atlas size mismatch')
        return
      }
      // A new texture avoids redefining immutable WebGL texture storage.
      const tex = volumeTexture()
      tex.image = { data: new Uint8Array(data), width: 96, height: 96, depth: 96 }
      tex.needsUpdate = true
      u.atlas.value.dispose()
      u.atlas.value = tex
      ready = true
    },
    undefined,
    (error) => console.warn('Cloud volume unavailable', error),
  )
  u.crust.value.wrapS = u.crust.value.wrapT = THREE.ClampToEdgeWrapping
  const geo = triangle()
  function make(shader, name, options = {}) {
    const material = new THREE.ShaderMaterial({
      name,
      uniforms: u,
      vertexShader: vertex,
      fragmentShader: shader,
      depthWrite: false,
      ...options,
    })
    const mesh = new THREE.Mesh(geo, material)
    mesh.name = name
    mesh.frustumCulled = false
    return mesh
  }
  const sky = make(celestial, 'Orbital atmosphere')
  sky.renderOrder = 900
  const clouds = make(composite, 'Troposphere', { transparent: true })
  clouds.renderOrder = -900
  const marchScene = new THREE.Scene()
  const march = make(volume, 'Cloud integration', { depthTest: false, toneMapped: false })
  const burst = make(blast, 'Mantle ejecta', { depthTest: false, toneMapped: false })
  const blastScene = new THREE.Scene()
  blastScene.add(burst)
  marchScene.add(march)
  scene.add(sky, clouds)
  const size = new THREE.Vector2()
  const pos = new THREE.Vector3()
  const previousPos = new THREE.Vector3()
  const previousOrientation = new THREE.Matrix3()
  let lastCloudTime = -1,
    previousPhase = '',
    previousFov = 0,
    aftermath = 0
  function steady() {
    for (let i = 0; i < 9; i++) {
      if (Math.abs(u.orientation.value.elements[i] - previousOrientation.elements[i]) > 0.00018) return false
    }
    return true
  }

  function update(t, dt, camera, phase, p = 0) {
    camera.updateWorldMatrix(true, false)
    pos.setFromMatrixPosition(camera.matrixWorld)
    u.orientation.value.setFromMatrix4(camera.matrixWorld)
    u.invProjection.value.copy(camera.projectionMatrixInverse)
    u.clipping.value.set(camera.near, camera.far)
    u.time.value = t
    if (scene.fog) u.horizonFog.value.copy(scene.fog.color)
    else u.horizonFog.value.setRGB(0.73, 0.39, 0.23)
    u.flash.value = 0
    u.origin.value.set(pos.x, pos.z)
    const y = Math.max(0, pos.y)
    u.altitude.value = y
    const transit = phase === 'space'
    const finale = phase === 'end'
    const enclosed = phase === 'land' || phase === 'walk' || phase === 'control'
    sky.visible = !enclosed
    if (enclosed) {
      clouds.visible = false
      return
    }
    const destination = phase === 'entry'
    aftermath = finale && p >= 1 ? aftermath + dt : 0
    u.arid.value = destination ? 1 : transit ? smooth(0.46, 0.91, p) : 0
    u.space.value = transit || finale ? 1 : smooth(1500, 15800, y)
    u.escape.value = finale ? 1 : 0
    u.finish.value = finale ? p * 22 + Math.min(12, aftermath * 0.12) : 0
    u.blastReady.value = 0
    u.transit.value = destination || finale ? 1 : transit ? p : 0
    const blue = u.blue.value,
      rust = u.rust.value
    const sun = u.sun.value,
      second = u.companion.value
    sun.set(-0.48, 0.23, -0.85).normalize()
    second.set(0.64, 0.41, -0.81).normalize()
    if (finale) {
      const collapse = smooth(9, 11.88, u.finish.value) ** 1.45
      const portrait = 1 - smooth(0.53, 1.22, camera.aspect)
      // Keep both limbs inside the portrait glass, including on tall phones.
      const size = Math.min(lerp(0.53, 0.355, portrait), Math.atan(0.636 * camera.aspect))
      body(rust, 0, -0.78, lerp(size, 0.016, collapse))
      // The surviving Earth sits above and left of the impact sightline.
      const px = Math.max(-0.836, -camera.aspect * 0.7 + lerp(0.174, 0.148, portrait))
      const py = lerp(0.344, 0.537, portrait)
      const norm = Math.hypot(px, py, 1)
      blue.set(
        px / norm,
        (0.71091354 * py - 0.70327942) / norm,
        (-0.70327942 * py - 0.71091354) / norm,
        lerp(0.141, 0.082, portrait),
      )
      sun.set(0.94, 0.71091354 * 0.36 - 0.70327942, -0.70327942 * 0.36 - 0.71091354).normalize()
    } else if (transit) {
      const turn = smooth(0.21, 1, p)
      const chase = smooth(0, 1, p)
      body(
        blue,
        0.182 * smooth(0.37, 0.71, p),
        -1.405 - 1.13 * smooth(0, 0.53, p) - 1.495 * smooth(0.53, 1, p),
        lerp(1.228, 0.344, smooth(0, 0.78, p)),
      )
      body(
        rust,
        lerp(0.04, 0, turn),
        lerp(0.345, -1.405, turn),
        0.38 + 0.848 * chase + 0.18 * Math.sin(3.141593 * chase),
      )
      sun.set(lerp(-0.48, 0.55, chase), lerp(0.23, 0.185, chase), lerp(-0.85, -0.818, chase)).normalize()
      second.set(lerp(0.64, -0.56, chase), lerp(0.41, 0.36, chase), -0.81).normalize()
    } else {
      const orbit = smooth(0, 16000, y)
      const horizon = 1.570796 - Math.acos(250000 / (250000 + y))
      const pitch = -1.570796 + orbit * 0.166
      if (destination) {
        body(rust, 0, pitch, horizon)
        const rise = Math.pow(orbit, 2.86)
        // On a narrow portrait viewport, keep Earth's sunlit limb in frame.
        const narrow = (1 - smooth(0.5, 1, camera.aspect)) * (1 - orbit)
        body(
          blue,
          0.182 - 0.158 * narrow,
          0.455 + 1.798 * rise - 0.037 * narrow,
          0.329 + 0.015 * orbit - 0.082 * narrow,
        )
        sun.set(0.55, 0.185, -0.818).normalize()
        second.set(-0.56, 0.36, -0.81).normalize()
      } else {
        body(blue, 0, pitch, horizon)
        body(rust, 0.028 + 0.012 * orbit, 0.49 - 0.145 * orbit, 0.245 + 0.135 * orbit)
      }
    }
    if (renderer) renderer.getDrawingBufferSize(size)
    else size.set(1280, 720)
    u.aspectPx.value = (2 * camera.projectionMatrixInverse.elements[5]) / Math.max(1, size.y)
    // At the burst, reuse the troposphere buffer for expanding ejecta.
    // The two volume passes never run in the same frame.
    if (finale && ready && renderer && u.finish.value > 12) {
      const scale = Math.min(low ? 0.36 : 0.52, (low ? 484 : 865) / Math.max(1, size.x))
      u.samples.value = low ? 18 : 33
      target.setSize(Math.max(1, Math.round(size.x * scale)), Math.max(1, Math.round(size.y * scale)))
      const previous = renderer.getRenderTarget()
      renderer.setRenderTarget(target)
      try {
        renderer.render(blastScene, camera)
        u.blastReady.value = 1
      } finally {
        renderer.setRenderTarget(previous)
      }
    }
    clouds.visible = !!renderer && ready && !transit && !finale && y < 16000
    if (!clouds.visible) return
    u.cloudLayer.value.set(destination ? 735 : 890, destination ? 2600 : 2360)
    if (destination) u.bank.value.set(t * 48 + 42, 1500, t * 6 + 145)
    else u.bank.value.set(t * 11 - 85, 1375, t * 6 - 579)
    const storm = (t + 3.47) / 18.9
    const lightning = (storm - Math.floor(storm)) * 18.9
    u.flash.value =
      destination && y < 2000 ? smooth(0, 0.082, lightning) * (1 - smooth(0.093, 0.47, lightning)) : 0
    u.discharge.value.set(Math.sin(2.21 * Math.floor(storm) + 1.1) * 1490, 1150 - y, -2470)
    const nearby = y > 430 && y < 3200
    u.samples.value = low ? (nearby ? 22 : 16) : nearby ? 40 : 28
    const cap = low ? (nearby ? 430 : 360) : nearby ? 760 : 660
    const scale = Math.min(low ? 0.35 : nearby ? 0.55 : 0.48, cap / Math.max(1, size.x))
    const width = Math.max(1, Math.round(size.x * scale)),
      height = Math.max(1, Math.round(size.y * scale))
    // At street level the nearest clouds are almost a kilometre away. Reuse
    // the volume for at most 33 ms while projected motion stays subpixel.
    if (
      y < 90 &&
      phase === previousPhase &&
      width === target.width &&
      height === target.height &&
      t >= lastCloudTime &&
      t - lastCloudTime < (destination ? 0.022 : 0.033) &&
      !u.flash.value &&
      Math.abs(camera.fov - previousFov) < 0.008 &&
      pos.distanceToSquared(previousPos) < 0.04 &&
      steady()
    )
      return
    lastCloudTime = t
    previousPhase = phase
    previousPos.copy(pos)
    previousFov = camera.fov
    previousOrientation.copy(u.orientation.value)
    target.setSize(width, height)
    const previous = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    try {
      renderer.render(marchScene, camera)
    } finally {
      renderer.setRenderTarget(previous)
    }
  }
  return { update, setLow, sky, clouds, sun: u.sun.value }
}
