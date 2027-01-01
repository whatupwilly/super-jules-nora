// Sculpted heads for Athena and her household. All distances are local to
// the head joint. Its origin is between the eyes, facing positive Z.
((G,T)=>{
  'use strict';
  // Pupil centers, tip of nose, center of lips, chin. Pixel pairs in the
  // original artwork, from the top left. The last sheet is Athena alone.
  const anchors=[
    [
      [110.1,112.2,169.7,97.5,149.6,121.4,157.6,157.6,170.8,198],
      [389.2,96,449.8,100.2,427.1,113.7,422.1,153,421.2,196.7],
      [660.8,96,714.8,89.5,694.5,126.6,696.9,151.5,703.7,204.3],
      [123.1,370.4,178.1,359.7,159.7,386.6,163.6,415.5,172.7,455.4],
      [388.6,362.5,443.5,352.6,422.9,386.5,427.5,413,435.5,455.5],
      [662.9,373,718.5,363.3,700.3,404,703.8,426.6,712,470.1],
      [118.9,641,173.4,632.2,152,657.7,156.4,687.9,163.9,730.5],
      [383,634.7,438.2,631.4,414,664.6,416.1,690.6,419.2,736.9],
      [664.6,625,720.2,617.7,700,651.3,703.9,679.2,711.5,729.6],
    ],
    [
      [114.2,110.5,172.9,98.2,154.9,120.9,159.9,156.6,172.4,198.2],
      [385.6,106.4,445.4,99.1,422.3,118.6,425.2,156.3,433.6,202.2],
      [664.1,84.2,719,90.5,695.8,121.7,689.3,146.9,684.7,199.4],
      [121.7,373.3,174.2,364.4,154.1,392,158.4,419.5,165.7,459.5],
      [391.4,360.1,448.6,354.2,428.5,387.1,429.5,415,434.7,459.7],
      [666,366.6,723.7,355.5,708.1,393.1,710.8,420.3,720.6,465.3],
      [117,643.4,174.5,634.5,154.2,662.4,157.4,693.9,165,738.4],
      [384.2,626.9,441.3,618.4,422,648,424.7,679.5,433.2,728.7],
      [668,622.9,724.8,629.4,702.7,660.4,695.2,688.2,691.4,739.1],
    ],
    [
      [122.7,103.4,180,89.1,161,110.1,167.6,145.2,180.3,184.1],
      [379.1,95.5,439.9,86.4,414.8,101.4,420.2,141.8,430.2,184],
      [658.1,81.2,713.5,83.8,689.7,108.7,686.4,136.6,686.1,190.4],
      [126.9,377.8,179.1,368.4,158.8,394.4,163,421.1,171.4,460.6],
      [385.4,364.6,438.6,353.2,418.5,385.9,423.8,409.5,432.7,451.2],
      [675.6,366.2,727.1,359.4,712.5,391.1,712,415.5,717.1,454.8],
      [126.3,646.4,180.4,640.6,158.6,666.3,160.4,694.7,165.5,736.4],
      [383.2,633.8,439.3,628.9,414.3,658.8,417.1,686.8,422.1,735.2],
      [665.6,623.3,723.2,626.2,697.1,657.2,694.4,684.9,692.8,735.4],
    ],
    [
      [117.4,104.7,174.4,93.1,154.7,114.1,160.2,150.7,170.6,191.8],
      [383.1,103.8,443,97.5,418.9,116,422.1,153.1,429.1,196.6],
      [661.4,82.4,714.8,85,690.8,116.2,687.7,141.3,685.9,191.5],
      [120.9,369.1,172.9,361.2,152.3,392.8,157.1,418.7,163.3,457.9],
      [384.3,361.2,438.1,355.8,415.7,389,418.7,414.6,423.6,457],
      [658,365.2,711.7,354.5,693.4,393.5,698.5,417.1,707.5,460.4],
      [123.1,634.5,176.9,626.8,155.8,653.5,159.2,682.5,165.5,723.7],
      [386,628.8,440.1,622.3,416.7,652.4,420.4,680.3,426.3,726.2],
      [663.2,628.4,718.7,623.8,697.6,658.7,699.4,683.9,704.9,729.8],
    ],
    [
      [319.9,326.8,496.7,326.9,415.2,441.1,414.5,514,413.7,638.7],
    ],
  ];
  const maps=new Map();
  function texture(sheet){
    if(!maps.has(sheet)){
      const url=sheet===4?'art/athena.webp':'art/family-'+sheet+'.webp';
      const map=new T.TextureLoader().load(url);
      map.encoding=T.sRGBEncoding;
      map.anisotropy=4;
      maps.set(sheet,map);
    }
    return maps.get(sheet);
  }
  // Decode Athena while the title is open. Warm up the four family sheets
  // when starting a game, before anyone arrives at the house.
  texture(4);
  G.prepareFamilyFaces=()=>[0,1,2,3].forEach(texture);

  const {sin,cos,exp,abs,PI}=Math;
  const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
  const bump=(x,y,w,h)=>exp(-((x/w)**2+(y/h)**2));
  // Height, temple/jaw radius, depth and forward displacement.
  const rings=[
    [-.228,.002,.005,.094],[-.219,.055,.058,.086],[-.194,.103,.099,.057],
    [-.16,.139,.135,.032],[-.126,.158,.154,.013],[-.083,.172,.167,.006],
    [-.046,.18,.18,.001],[-.009,.18,.18,.001],[.028,.178,.183,.002],
    [.06,.18,.188,.001],[.103,.181,.19,-.004],[.168,.165,.175,-.012],
    [.22,.134,.134,-.018],[.259,.063,.069,-.011],[.271,0,0,-.008]
  ];
  function section(y){
    let i=1;
    while(i<rings.length-1 && rings[i][0]<y)i++;
    const a=rings[i-1],b=rings[i],f=(y-a[0])/(b[0]-a[0]);
    const prev=rings[i-2]||a, next=rings[i+1]||b;
    return [1,2,3].map(k=>{
      const m=(b[k]-prev[k])*.5,n=(next[k]-a[k])*.5;
      return a[k]+(b[k]-a[k])*f*f*(3-2*f)+f*(1-f)*((1-f)*m-f*n);
    });
  }

  G.makeFace=function(parent,p){
    const mother=p.kind==='mother',spouse=p.kind==='husband',son=p.kind==='son';
    const baby=p.age===0,young=p.age===1;
    const sheet=mother?4:p.style;
    const tile=mother?0:spouse?2:baby?Number(son):p.age+(son?5:2);
    const [lx,ly,rx,ry,tipX,tipY,mx,my,cx,cy]=anchors[sheet][tile];
    const dx=rx-lx,dy=ry-ly,ex=(rx+lx)*.5,ey=(ry+ly)*.5;
    // Babies look up from the blankets. Ease the short bridge towards
    // the midpoint to keep their lower eyelids round in the front view.
    const nx=baby?(tipX*2+mx+ex)*.25:tipX;
    const ny=baby?(tipY*2+my+ey)*.25:tipY;
    const width=spouse?1.067:baby?1.12:1;
    const length=mother?1.035:spouse?1.19:baby?.972:young?1.036:1.083;
    const nose=baby?.055:.079, mouth=baby?.14:.136, eye=baby?.071:.074;
    const skin=new T.Color(p.skin).convertSRGBToLinear();
    const beard=new T.Color([0x492920,0x754734,0x2b1a16,0x672a19][p.style]).convertSRGBToLinear();
    const xyz=[],color=[],mask=[],uv=[],tri=[];
    const cols=84, rows=58;
    // Each scanline follows the pose in the artwork. Correct for tilt and
    // for the different proportions of a baby's face, a child and an adult.
    function middle(y){
      const d=-y;
      if(d<0)return [ex+dy*y/(eye*2),ey-dx*y/(eye*2)];
      const [a,b,c,e,k]=d<nose?[ex,ey,nx,ny,d/nose]:
        d<mouth?[nx,ny,mx,my,(d-nose)/(mouth-nose)]:
        [mx,my,cx,cy,(d-mouth)/(.238-mouth)];
      return [a+(c-a)*k,b+(e-b)*k];
    }
    for(let j=0;j<=rows;j++){
      const y=-.228+.499*j/rows;
      const [w,d,center]=section(y),[u,v]=middle(y);
      const fullness=(spouse?.061:baby?.063:young?.034:0)*bump(0,y+.13,1,.075);
      for(let i=0;i<cols;i++){
        const t=(i/cols-.5)*2*PI,a=t-.58*sin(t);
        const front=cos(a),x=w*(1+fullness)*sin(a),ax=abs(x);
        let z=center+d*front;
        if(front>0){
          // Raised cheeks, recessed eye sockets, lid rims and brow bone.
          const orbital=ax-eye;
          z+=smooth(.02,.7,front)*(
            .019*bump(ax-.084,y+.05,.073,.049)
            +.013*bump(ax-.075,y-.031,.065,.022)
            -.012*bump(orbital,y,.051,.028)
            +.009*bump(orbital,y+.004,.032,.015)
            +(baby?.53:young?.78:1)*(
              .035*bump(x,y+.034,.023,.064)
              +.034*bump(x,y+nose,.026,.021)
              +.02*bump(ax-.023,y+nose+.01,.015,.013))
            +.017*bump(x,y+mouth,.079,.053)
            +.008*bump(x,y+mouth-.008,.051,.009)
            +.01*bump(x,y+mouth+.011,.051,.01)
            +.019*bump(x,y+.192,.069,.033));
        }
        xyz.push(x*width,y<0?y*length:y,z*(baby?1.06:1));
        // The rose portrait is turned to the side. Follow the foreshortened
        // cheek inside the contour, clear of the bright sky behind his beard.
        const cheek=spouse&&sheet===1&&x>.086?
          x+(.086+.029*(1-exp(-(x-.086)/.029))-x)*(1-smooth(-.065,.008,y)):x;
        const k=cheek/(2*eye);
        uv.push((u+dx*k)/810,1-(v+dy*k)/810);
        let blend=smooth(.17,.66,front)*(1-smooth(.07,.142,y))*smooth(-.229,-.206,y);
        // Keep the baby's swaddling and the edge of the wreath off the skin.
        if(baby){
          blend*=smooth(-.216,-.184,y-.41*ax);
          if(sheet===2)blend*=1-smooth(.094,.149,y-.46*x);
        }
        mask.push(blend);
        const base=skin.clone();
        if(spouse)base.lerp(beard,(1-smooth(-.14,-.055,y-.14*ax))*smooth(-.36,.39,front));
        const shadow=.13*smooth(.069,.142,y)+.19*smooth(.125,.181,ax);
        base.multiplyScalar(1-shadow);
        color.push(base.r,base.g,base.b);
        if(j<rows){
          const l=j*cols+i,r=j*cols+(i+1)%cols;
          tri.push(l,r,l+cols,r,r+cols,l+cols);
        }
      }
    }
    const geo=new T.BufferGeometry();
    for(const [key,array,n] of [['position',xyz,3],['color',color,3],['uv',uv,2],['coverage',mask,1]])
      geo.setAttribute(key,new T.Float32BufferAttribute(array,n));
    geo.setIndex(tri);
    geo.computeVertexNormals();

    const map=texture(sheet);
    const lid={value:0},opacity={value:map.image?1:0},spacing={value:eye*width};
    const mat=new T.MeshPhongMaterial({map,vertexColors:true,specular:0x030202,shininess:24});
    mat.onBeforeCompile=shader=>{
      const vary='varying float blendFace; varying vec3 localFace;\n';
      Object.assign(shader.uniforms,{lid,spacing,loaded:opacity});
      shader.vertexShader=vary+'attribute float coverage;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nblendFace=coverage; localFace=position;');
      shader.fragmentShader=vary+'uniform float lid,spacing,loaded;\n'+shader.fragmentShader
        .replace('#include <color_fragment>','')
        .replace('#include <map_fragment>',`
          vec3 painted = mapTexelToLinear(texture2D(map,vUv)).rgb;
          float side = abs(localFace.x) - spacing;
          float oval = side*side*335.;
          // The edge of each lid follows the curvature of the eye socket.
          float upper = .025-.041*lid-.009*oval*(1.-2.*lid);
          float region = (1.-smoothstep(.71,1.13,oval+pow(abs(localFace.y+.003)*32.,2.)))
            *smoothstep(0.,.14,lid);
          float closed = region*smoothstep(upper-.002,upper+.002,localFace.y);
          float lashes = 1.-smoothstep(.0005,.0035,abs(localFace.y-upper));
          painted=mix(painted,vColor.rgb*vec3(.72,.59,.54)*(1.-9.*abs(localFace.y+.005)),closed);
          painted*=1.-.85*region*lashes;
          diffuseColor.rgb=mix(vColor.rgb,painted,blendFace*loaded);
        `)
        .replace('#include <envmap_fragment>',`
          outgoingLight=mix(outgoingLight,diffuseColor.rgb,.34*blendFace);
        `);
    };
    const face=new T.Mesh(geo,mat);
    face.name='livingFace';
    face.position.y=mother?2.331:0;
    parent.add(face);
    const phase=(p.id||0)*1.785+.94;
    return {
      update(t,dt,state){
        opacity.value=map.image?1:0;
        const blink=cos(t*1.79+phase+.47*sin(.87*t+phase));
        lid.value=state.activity==='sleep'?1:smooth(.968,.998,blink);
      },
      dispose(){geo.dispose();mat.dispose();}
    };
  };
})(Gods,THREE);
