// The places and people on the two shores stay put even during a siege.
Gods.makeQuests = function (scene) {
  const T = THREE, villagers = Gods.makeVillagers(scene);
  const quests = [
    {
      name:'A light for the sailors', speaker:'Eleni, lighthouse keeper', icon:'star',
      story:'“My brother is still out at sea. Will you carry a spark from the olive grove to the two dark beacons?”',
      steps:[[-8,-30,'Gather a spark'],[8,-30,'Light the north beacon'],[8,30,'Light the south beacon'],[22,19,'Guide the boat home']],
      done:'“I can see both flames from the harbor. Thank you for bringing my brother home!”'
    },{
      name:'Pearls of the reef', speaker:'Nikos, pearl diver', icon:'jewel',
      story:'“Our village’s wedding crown broke in a storm! Please find the three missing pearls and return them to me.”',
      steps:[[8,30,'Collect a pink pearl'],[22,-19,'Collect a blue pearl'],[8,-30,'Collect a gold pearl'],[22,19,'Mend the crown']],
      done:'“The crown is ready for the wedding. There’s a place at our table for you!”'
    },{
      name:'The healing garden', speaker:'Daphne, healer', icon:'dress',
      story:'“Our fishermen got caught in a patch of stinging nettles. Can you bring me fresh herbs and help me make a balm?”',
      steps:[[-8,30,'Pick wild mint'],[-8,-30,'Pick silver sage'],[-22,-19,'Mix the balm'],[22,-19,'Help the fishermen']],
      done:'“Everyone feels better. May your hands always have the power to heal.”'
    },{
      name:'A message of peace', speaker:'Theo, town messenger', icon:'quests',
      story:'“The families on both sides want to share a feast. Will you take these invitations across the strait?”',
      steps:[[-22,19,'Collect the invitations'],[22,19,'Invite the divers'],[22,-19,'Invite the sailors'],[-22,-19,'Ring the feast bell']],
      done:'“One table for two shores. Even the gods can make time for a feast!”'
    }
  ];
  const marker = new T.Group();
  const gold = new T.MeshBasicMaterial({color:0xffce43});
  const glass = new T.MeshPhongMaterial({color:0xffd365,emissive:0xbe6e28,shininess:90});
  const gem = new T.Mesh(new T.OctahedronGeometry(.51),glass);
  const ring = new T.Mesh(new T.TorusGeometry(.65,.034,8,48),gold);
  const circle = new T.Mesh(new T.RingGeometry(1.7,1.84,60),gold);
  circle.rotation.x=-Math.PI/2; circle.position.y=.19;
  const shaft = new T.Mesh(new T.CylinderGeometry(.55,1.75,10,24,1,true),
    new T.MeshBasicMaterial({color:0xffd250,transparent:true,opacity:.20,depthWrite:false,blending:T.AdditiveBlending}));
  shaft.position.y=5;
  marker.add(gem,ring,circle,shaft);scene.add(marker);
  const objects=[];
  function item(mesh,x,y,z,parent=scene) {
    parent.add(mesh);mesh.position.set(x,y,z);return mesh;
  }
  for (let z of [-30,30]) for(let x of [-8,8]) {
    const stand = new T.Group();
    function plinth(y,w,h,c,top=w) {
      item(new T.Mesh(new T.CylinderGeometry(top,w,h,16),new T.MeshPhongMaterial({color:c})),0,y,0,stand);
    }
    plinth(.04,1.48,.5,0x916234,1.27);
    plinth(.34,1.26,.16,0xffd793);
    plinth(.84,.66,.92,0xd1bba3,.56);
    plinth(1.3,.63,.12,0xb2792f);
    plinth(1.53,.33,.55,0x614336,1);
    plinth(1.82,1,.06,0xffc75e);
    const flame=item(new T.Mesh(new T.SphereGeometry(.34,12,12),glass),0,1.98,0,stand);
    const pearl=item(new T.Mesh(new T.SphereGeometry(.5,24,20),new T.MeshPhongMaterial({
      color:z>0?0xff83c1:0xffdc88,specular:0xffffff,shininess:20})),0,2.27,0,stand);
    const herbs = new T.Group();
    const leaf=new T.Mesh(new T.SphereGeometry(.18,9,7),new T.MeshPhongMaterial({color:z<0?0x549f9a:0x479540}));
    for(let i=-2;i<=2;i++){
      const b=item(leaf.clone(),i*.26,2.24-.12*Math.abs(i),.2*Math.sin(i*4),herbs);
      b.scale.y=3.3;b.rotation.z=-i*.57;
    }
    stand.add(herbs);item(stand,x,0,z);
    objects.push({x,z,flame,pearl,herbs});
  }
  function update(t,pos,index,progress) {
    villagers.update(t,pos);
    const current = quests[index]?.steps[progress];
    marker.visible=!!current;
    if(current) {
      marker.position.set(current[0],0,current[1]);
      ring.position.y=gem.position.y=4+Math.cos(t*2)*.20;
      ring.rotation.y=gem.rotation.y=t*1.7;
      gem.scale.y=1.37;
      circle.scale.setScalar(1.05+.1*Math.sin(t*5));
    }
    for (const o of objects) {
      o.pearl.visible=index===1 && current && current[0]===o.x && current[1]===o.z;
      o.herbs.visible=o.x<0 && !(index===2 && progress>(o.z<0?1:0));
      o.flame.visible=!o.herbs.visible && !o.pearl.visible && (index!==0 || o.x<0 || progress>(o.z<0?1:2));
      o.flame.scale.y=1.4+Math.cos(t*8+o.x)*.27;
    }
  }
  return {quests,update};
};
