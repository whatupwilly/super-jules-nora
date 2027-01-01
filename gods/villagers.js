// Each quest has two islanders. Their skiffs sit on the same wave crests as
// the sea, while the people can turn independently to greet a visiting god.
window.Gods.makeVillagers = function makeVillagers(scene) {
  'use strict';
  const {sin,cos,atan2}=Math, people=[], boats=[];
  const {part, oval, cord, rings, band, bake}=Gods.sculpt(scene);
  const cream=0xffe2a1, flax=0xc0813d, pine=0x874a29, ink=0x302031;
  const tunics=[0x99314c,0x3e6098,0x2a7a61,0xc65b32,0x0b818e,0x3a4a7b,0x87305e,0x218296];
  const skinTones=[0xc38158,0xe8ac7a,0xb07046,0x9a5944];
  const hairColors=[0x44231c,0x382122,0x9f4a23,0x553537];
  for (const x of [-22,22]) for (const z of [-19,19]) {
    const sea=x>0, group=part([x,0,z]);
    group.rotation.y=atan2(-x,-z);
    if (sea) {
      boats.push(group);
      const keel=(p,a)=>[p[0],p[1]+.243*sin(a)**4,p[2]];
      rings(pine,[[-.37,.9,.26],[.04,1.58,.64],[.4,1.81,.72],[.4,1.67,.64],[.126,1.46,.53],[.115,0,0]],0,30,keel);
      band(0x14778e,.275,1.757,.714,.138,0,0,keel);
      band(cream,.407,1.829,.742,.058,0,0,keel);
      band(flax,.174,1.694,.689,.039,0,0,keel);
      for (const s of [-1,1]) {
        cord(pine,.06,[[s*1.35,.14,0],[s*1.72,.56,0],[s*1.87,.88,0],[s*1.76,.98,0]],0,6);
        oval(cream,s*1.746,.975,0,.104,.095,.076,0,0,8);
        cord(flax,.04,[[s*.82,.81,-.42],[s*2.25,-.12,.47]],0,6);
        oval(pine,s*2.183,-.044,.432,.337,.078,.128,-s*.562,0,8);
      }
    }
    for(const sign of [-1,1]) {
      const female=sign<0, i=people.length;
      const cloth=tunics[i], skin=skinTones[i%4], hair=hairColors[(i+1)%4];
      const person=part([sign*.61,sea?.162:.012,0],group);
      person.scale.setScalar((female?.94:1.01)+(i%3)*.022);
      // Sandals and feet.
      for(const s of [-1,1]) {
        oval(skin,s*.119,.286,0,.075,.294,.073,0,0,7);
        oval(pine,s*.117,.062,.04,.076,.062,.136,0,0,8);
      }
      const hem=female?.125:.484;
      const fold=(p,a)=>[p[0],p[1],p[2],.88+.15*cos(7*a)];
      rings(cloth,[[hem,.305,.239],[.763,.253,.181],[.947,.195,.148],[1.102,.23,.149],
        [1.256,.287,.145],[1.319,.156,.106],[1.325,.078,.083]],0,21,fold);
      band(cream,hem+.035,.307,.24,.041,0,0);
      band(pine,.945,.217,.166,.081,0,0);
      band(cream,1.293,.207,.138,.024,0,0);
      for (const s of [-1,1]) oval(flax,s*.187,1.283,.087,.043,.04,.031,0,0,7);
      // Hair, eyes and a smiling mouth.
      oval(skin,0,1.346,0,.087,.136,.077,0,0,8);
      oval(skin,0,1.529,0,.161,.198,.16,0,0,12);
      oval(hair,0,1.628,-.041,.176,.138,.17,0,0,10);
      if(female) {
        oval(hair,0,1.675,-.163,.133,.132,.133,0,0,10);
        band(cream,1.665,.175,.167,.039,-.035,0);
      } else {
        oval(hair,0,1.421,.069,.133,.12,.091,0,0,10);
        if(sea) {
          oval(flax,0,1.691,0,.281,.031,.251,0,0,12);
          oval(flax,0,1.733,0,.171,.107,.17,0,0,10);
        }
      }
      for(const s of [-1,1]) {
        oval(hair,s*.137,1.588,.035,.05,.084,.093,0,0,8);
        oval(ink,s*.061,1.53,.145,.014,.022,.013,0,0,7);
      }
      oval(skin,0,1.492,.156,.024,.03,.028,0,0,7);
      cord(female?0x9f4741:0x662936,.008,[[-.043,1.456,.155],[0,1.446,.161],[.043,1.456,.155]],0,5);
      // One arm rests at the hip. The other can wave a greeting.
      oval(cloth,-sign*.257,1.18,0,.094,.118,.104,0,0,8);
      cord(skin,.057,[[-sign*.269,1.127,0],[-sign*.354,.957,0],[-sign*.231,.883,.118]],0,7);
      oval(skin,-sign*.219,.878,.127,.064,.059,.05,0,0,7);
      const arm=part([sign*.241,1.241,0],person);
      oval(cloth,0,-.066,0,.091,.123,.105,0,0,8);
      cord(skin,.052,[[0,-.114,0],[0,-.298,.012],[0,-.512,.171]],0,7);
      oval(skin,0,-.531,.18,.059,.078,.043,0,0,7);
      oval(skin,-sign*.037,-.526,.214,.032,.044,.028,0,0,7);
      people.push({person,arm,sign,group,phase:i*2.42});
    }
  }
  bake();
  function update(t,player) {
    for(const group of boats) {
      const {x,z}=group.position;
      group.position.y=.02+.049*(sin(x*.9+t*1.7+z*.44)+.4*sin(z*1.9+t*1.4));
      group.rotation.z=.039*sin(t*1.45+z);
    }
    for(const {person,arm,sign,group,phase} of people) {
      const dx=player.x-group.position.x, dz=player.z-group.position.z, a=group.rotation.y;
      const near=dx*dx+dz*dz<225;
      const turn=near?atan2(dx*cos(a)-dz*sin(a)-person.position.x,dx*sin(a)+dz*cos(a)):0;
      person.rotation.y+=.108*atan2(sin(turn-person.rotation.y),cos(turn-person.rotation.y));
      const greeting=near || sin(t*.908+phase)>.27;
      const angle=greeting?2.48+.29*sin(7.32*t+phase):.221+.044*cos(t*2.58+phase);
      arm.rotation.z+=.15*(sign*angle-arm.rotation.z);
    }
  }
  return {update};
};
