// Independent layers on one 600 x 510 stage. The same near wall can also
// sit in front of a toy without redrawing the back half of the steamer.
window.Basket = (() => {
  'use strict';

  // Alternating broad bamboo strips seen from above at the same angle as
  // the lid. Each crossing has a shaded edge and fine longitudinal fibers.
  function weave() {
    return `
      <linearGradient id="@slat" x2="0" y2="1">
        <stop stop-color="#ffed9e"/><stop offset=".16" stop-color="#ffdf80"/>
        <stop offset=".75" stop-color="#ffc062"/><stop offset="1" stop-color="#e99042"/>
      </linearGradient>
      <linearGradient id="@cross">
        <stop stop-color="#b44f19" stop-opacity=".38"/><stop offset=".3" stop-color="#ffec94" stop-opacity=".18"/>
        <stop offset=".7" stop-color="#ffce77" stop-opacity=".12"/><stop offset="1" stop-color="#b34b17" stop-opacity=".38"/>
      </linearGradient>
      <g id="@weft">
        <rect x="-.4" y="1" width="40.8" height="38" rx="2" fill="url(#@slat)"/>
        <path d="M0 7Q23 5 40 8M0 25Q23 27 40 26" fill="none" stroke="#fff3ae" opacity=".4" stroke-width="1.7"/>
        <path d="M0 31Q31 34 41 30M0 18Q23 16 40 19" fill="none" stroke="#ce6524" opacity=".2"/>
        <rect x="-.4" y="1" width="40.8" height="38" fill="url(#@cross)"/>
      </g>
      <pattern id="@weave" width="80" height="80" patternUnits="userSpaceOnUse"
          patternTransform="translate(300 165) scale(1 .4) rotate(-31)">
        <rect width="80" height="80" fill="#c26c34"/>
        <use href="#@weft"/><use href="#@weft" x="40" y="40"/>
        <g transform="rotate(90 40 40)" opacity=".83">
          <use href="#@weft"/><use href="#@weft" x="40" y="40"/>
        </g>
      </pattern>
      <radialGradient id="@light" cx=".27" cy=".2" r=".81">
        <stop stop-color="#fff7c4" stop-opacity=".69"/><stop offset=".61" stop-color="#ffe697" stop-opacity=".06"/>
        <stop offset="1" stop-color="#eb7529" stop-opacity=".58"/>
      </radialGradient>
      <radialGradient id="@inset">
        <stop offset=".78" stop-color="#ab431e" stop-opacity="0"/><stop offset=".94" stop-color="#a74817" stop-opacity=".18"/>
        <stop offset="1" stop-color="#833016" stop-opacity=".63"/>
      </radialGradient>`;
  }

  function gradient(id, stops, axis = '') {
    return `<linearGradient id="@${id}" ${axis}>` + stops.map(([t,c]) =>
      `<stop offset="${t}" stop-color="#${c}"/>`).join('') + '</linearGradient>';
  }

  const down = 'x2="0" y2="1"';
  const wood = [
    [0,'f38b4c'],[.04,'ffa259'],[.11,'ffce7b'],[.2,'ffdf92'],[.37,'ffcb77'],
    [.63,'fda655'],[.83,'e27e43'],[.93,'d96534'],[.99,'f6935c'],[1,'ffd297']
  ];
  const trim = [
    [0,'d77b3b'],[.045,'ffb55c'],[.21,'fff5b0'],[.42,'ffda72'],
    [.71,'ffb23e'],[.92,'eb8131'],[.99,'ffbd5c'],[1,'ffe089']
  ];
  const surface = gradient('wood', wood) + gradient('trim',trim)
    + gradient('rim', [[0,'ffe784'],[.26,'fff8c8'],[.56,'ffda69'],[1,'ffc550']],
      'gradientUnits="userSpaceOnUse" x1="100" y1="88" x2="453" y2="317"')
    + gradient('shade', [[0,'b45630'],[.27,'e99846'],[.68,'d36e2c'],[.95,'963a29'],[1,'c4652d']])
    + gradient('stud', [[0,'fff8ce'],[.48,'ffdc72'],[1,'e77523']],down)
    + `<radialGradient id="@shadeWall" r=".75" cx=".37" cy=".31">
        <stop stop-color="#fffec9" stop-opacity=".48"/><stop offset=".48" stop-color="#fff4c1" stop-opacity=".03"/>
        <stop offset=".86" stop-color="#b54921" stop-opacity=".28"/><stop offset="1" stop-color="#ffac7c" stop-opacity=".32"/>
      </radialGradient>
      <radialGradient id="@shadow">
        <stop stop-color="#85230a" stop-opacity=".58"/>
        <stop offset="1" stop-color="#85230a" stop-opacity="0"/>
      </radialGradient>
      <g id="@pin">
        <ellipse cy="1" rx="6.7" ry="7.7" fill="#a94624" opacity=".54"/>
        <ellipse rx="6.4" ry="6.8" fill="url(#@stud)"/>
        <ellipse cx="-1.7" cy="-3" rx="2.8" ry="1.7" fill="#fffddd"/>
      </g>`;

  // A raised blossom like those on the little teapots in the playroom.
  const blossom = `
    <radialGradient id="@petal" cx=".27" cy=".2" r=".82">
      <stop stop-color="#ffe8d9"/><stop offset=".39" stop-color="#ffa1b3"/>
      <stop offset=".84" stop-color="#ff6e90"/><stop offset="1" stop-color="#e84573"/>
    </radialGradient>
    <g id="@flower">
      <ellipse cx="3" cy="6" rx="38" ry="34" fill="url(#@shadow)"/>
      ${Array.from({length:5}, (_,i) => {
        const t = Math.PI*2*i/5;
        const x = Math.round(17*Math.sin(t)), y = Math.round(17*Math.cos(t));
        return `<circle cx="${x+1}" cy="${y+3}" r="12" fill="#c43d59"/>
                <circle cx="${x}" cy="${y}" r="12" fill="url(#@petal)"/>`;
      }).join('')}
      <circle cy="1" r="11" fill="#d04654"/>
      <use href="#@pin" transform="translate(0 -.8) scale(1.56 1.48)"/>
    </g>`;

  // Parallel curves for cylindrical bands. A slight taper lets the bottom
  // tuck under the wall and keeps the lid projecting beyond it on both sides.
  const arc = (r, sweep) => `A${r} ${r*.4} 0 0 ${sweep} `;
  function band(r, y, height, color, opacity = 1, end = r) {
    return `<path d="M${300-r} ${y}${arc(r,0)}${300+r} ${y} L${300+end} ${y+height}${arc(end,1)}${300-end} ${y+height}Z"
      fill="${color.startsWith('#') ? color : 'url(#@'+color+')'}" opacity="${opacity}"/>`;
  }

  function grain(r,y,height) {
    let marks = '';
    for (let i=0; i<20; ++i) {
      const theta = .21 + (i*1.802 % 2.5);
      const x = 300 - r*Math.cos(theta);
      const top = y + .4*r*Math.sin(theta) + height*(.5+.42*Math.sin(24*i+3));
      const end = theta+.18+(i%4)*.085;
      const len = r*(Math.cos(theta)-Math.cos(end));
      const drop = .4*r*(Math.sin(end)-Math.sin(theta));
      marks += `<path d="M${x.toFixed(1)} ${top.toFixed(1)} a${r} ${r*.4} 0 0 0 ${len.toFixed(1)} ${drop.toFixed(1)}"
        stroke="${i%2?'#a2441f':'#ffffd5'}" stroke-width="${1+i%3}" opacity="${i%2 ? .085 : .27}"/>`;
    }
    return `<g fill="none" stroke-linecap="round">${marks}</g>`;
  }

  function edge(r,y,width) {
    return band(r,y,width,'shade',1,r-2)
      + band(r,y-1,width-3,'trim',1,r-1)
      + band(r,y+width-10,7,'shade',.28,r-1)
      + band(r,y+width-8,5,'shade',.3,r-1)
      + band(r,y-1,6,'#fff6b1',.28)
      + band(r,y-1,3,'#fffeed',.55);
  }

  function wall() {
    // Bamboo hoops and the double fastener where the wrapped sheet ends.
    return band(275,240,140,'wood',1,270)
      + band(275,240,140,'shadeWall',1,270)
      + band(275,240,36,'#bb4a21',.14,274)
      + band(275,240,25,'shade',.62,274)
      + grain(272,276,81)
      + `<path d="M126 330L128 438" stroke="#aa4820" stroke-width="4.5" opacity=".53"/>
         <path d="M130 330L132 438" stroke="#fffac4" stroke-width="5" opacity=".65"/>
         <use href="#@pin" x="149" y="377"/><use href="#@pin" x="150" y="419"/>`
      + edge(276,241,25) + edge(272,358,22)
      + band(272,349,5,'shade',.65) + band(272,354,2,'#fff3a1',.59)
      + band(274,271,4,'shade',.55) + band(274,275,2,'#fff5ba',.58)
      + '<use class="basketBlossom" href="#@flower" transform="translate(300 415) scale(1 .96)"/>';
  }

  function bottom() {
    return `
      <ellipse cx="300" cy="240" rx="275" ry="110" fill="url(#@rim)"/>
      <ellipse cx="300" cy="240" rx="262" ry="104" fill="none" stroke="#ffc868" stroke-width="3"/>
      <ellipse cx="300" cy="240" rx="248" ry="96" fill="url(#@inside)"/>
      <g clip-path="url(#@cut)">
        <ellipse cx="300" cy="299" rx="249" ry="100" fill="#a54929"/>
        <ellipse cx="300" cy="302" rx="245" ry="99" fill="url(#@weave)"/>
        <ellipse cx="300" cy="304" rx="242" ry="104" fill="url(#@inset)"/>
      </g>
      <path d="M56 220C81 179 171 148 275 144" stroke="#fffde4" opacity=".7" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  }

  function nearEdge() {
    return `<path d="M52 240a248 96 0 0 0 496 0H575a275 110 0 0 1-550 0Z" fill="url(#@rim)"/>
       <path d="M38 240a262 104 0 0 0 524 0" fill="none" stroke="#ffc868" stroke-width="3"/>
       <path d="M52 240a248 96 0 0 0 496 0" fill="none" stroke="#ffde79" stroke-width="4"/>
       <path d="M29 247C47 320 237 360 373 342" fill="none" stroke="#fffad6" stroke-width="4" opacity=".73" stroke-linecap="round"/>`;
  }

  function handle() {
    return `
      <ellipse cx="316" cy="181" rx="147" ry="41" fill="url(#@shadow)"/>
      <g fill="none">
        <use href="#@arch" stroke="#b35320" stroke-width="43" transform="translate(3 8)" opacity=".94"/>
        <use href="#@arch" stroke="url(#@shade)" stroke-width="42" transform="translate(1 5)"/>
        <use href="#@arch" stroke="url(#@trim)" stroke-width="36"/>
        <use href="#@arch" stroke="#ffc44a" stroke-width="29" transform="translate(-1 2)" opacity=".22"/>
        <use href="#@arch" stroke="#ffffdf" stroke-width="13" transform="translate(-3 -6)" opacity=".28"/>
        <use href="#@arch" stroke="#fff6b4" stroke-width="5" transform="translate(-4 -7)" opacity=".62"/>
        <path d="M204 91Q221 52 248 40" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
      </g>
      <g id="@foot">
        <ellipse cx="193" cy="166" rx="36" ry="16" fill="url(#@shadow)"/>
        <ellipse cx="193" cy="165" rx="25" ry="10" fill="#9d4024"/>
        <path d="M174 144q20 9 39 1v19c0 11-40 11-40 0Z" fill="url(#@shade)"/>
        <path d="M173 148q19 10 40 0v13c0 10-41 10-41 0Z" fill="url(#@trim)"/>
        <path d="M174 149q18 9 38 0" stroke="#ffef9a" stroke-width="4" fill="none"/>
      </g>
      <use href="#@foot" x="214"/>`;
  }

  function top() {
    return band(279,241,10,'#7e301a',.21,275)
      + band(277,242,18,'#cd6320',.12,275)
      + band(280,165,78,'wood')
      + band(280,165,78,'shadeWall')
      + grain(280,174,48)
      + band(280,165,8,'#fffed5',.37)
      + band(280,209,5,'shade',.61) + band(280,214,2,'#fff593',.62)
      + edge(280,221,22)
      + `<path d="M477 245v60" stroke="#b65127" stroke-width="4" opacity=".56"/>
         <path d="M481 246v60" stroke="#ffe887" stroke-width="4" opacity=".55"/>
         <use href="#@pin" x="457" y="284"/>
         <ellipse cx="300" cy="165" rx="280" ry="112" fill="url(#@rim)"/>
         <ellipse cx="300" cy="165" rx="266" ry="106" fill="#ffc965"/>
         <ellipse cx="300" cy="166" rx="260" ry="103" fill="url(#@rim)"/>
         <ellipse cx="300" cy="165" rx="252" ry="100" fill="#bd5f28"/>
         <ellipse cx="300" cy="168" rx="250" ry="99" fill="url(#@weave)"/>
         <ellipse cx="300" cy="168" rx="250" ry="99" fill="url(#@light)"/>
         <ellipse cx="300" cy="168" rx="250" ry="99" fill="url(#@inset)"/>
         <path d="M39 140C72 86 204 56 305 56M47 207C72 230 119 248 164 258" stroke="#fffce5" fill="none" stroke-width="5" stroke-linecap="round" opacity=".76"/>`
      + handle();
  }

  function layer(id,defs,content) {
    return (`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 510" aria-hidden="true" focusable="false">
      <defs>${surface}${defs}</defs>${content}</svg>`).replaceAll('@',id+'-');
  }

  return {
    base(id) {
      const inside = gradient('inside', [[0,'8a3320'],[.35,'c5662a'],[1,'ffb045']], down);
      return layer(id+'-base', weave()+blossom+inside+
        '<clipPath id="@cut"><ellipse cx="300" cy="240" rx="248" ry="96"/></clipPath>',
        bottom()+wall()+nearEdge());
    },
    front(id) {
      return layer(id+'-front', blossom, wall()+nearEdge());
    },
    lid(id) {
      return layer(id+'-lid', weave()+`
        <path id="@arch" d="M193 154C197 80 235 28 300 28S403 80 407 154"/>`, top());
    }
  };
})();
