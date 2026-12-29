/* Little enamel tools and candy decorations, drawn in a 100-unit square. */
(() => {
  'use strict';
  const sun = '#ffbe36', pink = '#ff75ac', plum = '#8556c3', mint = '#35d5c3';
  const star = 'M50 7Q55 6 60 17L68 33 87 36Q101 39 91 51L77 65 79 84Q80 97 67 91L50 82 31 91Q18 96 21 82L23 64 9 50Q0 40 14 36L33 33 42 14Q45 7 50 7Z';
  const heart = 'M50 87C34 77 4 56 5 33C6 11 34 2 50 24C66 1 95 11 95 34Q95 58 50 87Z';
  const blink = 'M50 2Q54 42 94 50Q55 55 50 98Q43 56 6 50Q44 44 50 2Z';
  const glint = (x,y,w=9) => '<path d="M'+x+' '+y+'q2 -3 '+w+' -4" fill="none" stroke="white" opacity=".9" stroke-width="5"/>';
  const littleFace = '<g fill="#533555" stroke="none"><ellipse cx="39" cy="68" rx="3.1" ry="4.3"/><ellipse cx="61" cy="68" rx="3.1" ry="4.3"/><path d="M46 70q4 6 8 0" fill="none" stroke="#533555" stroke-width="2.7"/><g fill="#ff8da1"><ellipse cx="32" cy="74" rx="5" ry="2.8"/><ellipse cx="68" cy="74" rx="5" ry="2.8"/></g></g>';
  let id = 0;
  function toy(kind, color=pink, face=true) {
    const n = 't'+(++id);
    const grad = (s,a,b,c) => '<linearGradient id="'+n+s+'" x2=".23" y2="1"><stop stop-color="'+a+'"/><stop offset=".53" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>';
    const url = s => 'url(#'+n+s+')';
    const fill = s => 'fill="'+url(s)+'"';
    const path = (d,s,extra='') => '<path d="'+d+'" '+(s.length===1?fill(s):'fill="'+s+'"')+' '+extra+'/>';
    const rect = (x,y,w,h,r,s) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" '+fill(s)+'/>';
    const defs = grad('a','#fffac3','#ffd15a','#ffa11b')+grad('b','#ffe4ef','#ff81b5','#ee4589')+
      grad('c','#fff4ff','#c8a4ff','#9b6dea')+grad('d','#e1ffff','#6cede8','#2dbace')+
      grad('e','#ffffff','#f6fcff','#a5d8ef')+grad('f','#ffffff',color,color);
    let icon = '';
    switch(kind) {
      case 'bowl':
        icon = path('M56 44L76 8Q82 -1 89 6Q94 10 88 18L66 50Z','a') +
          '<ellipse cx="48" cy="48" rx="43" ry="16" '+fill('e')+'/>'+
          path('M10 48Q11 34 25 36Q31 22 44 31Q56 11 70 34Q84 33 86 50L48 70Z','b')+
          path('M5 48Q47 65 92 47Q90 89 56 91L39 91Q10 87 5 48Z','d')+
          path('M23 53Q23 60 26 66Q32 76 38 65L40 58Q48 60 52 58L53 61Q57 68 62 61L64 56','b')+
          glint(33,37,6)+'<path d="M17 63l5 9" stroke="white" stroke-width="6"/>'+
          path(blink,'a','transform="translate(3 4) scale(.26)" stroke-width="9"');break;
      case 'palette':
        icon = path('M11 40C0 65 17 94 45 93C67 93 65 79 61 70Q58 61 72 61C111 60 90 10 51 12Q23 11 11 40Z M36 71A7 7 0 1 0 50 71A7 7 0 1 0 36 71','a','fill-rule="evenodd"') +
          [[25,53,'d'],[37,34,'b'],[60,30,'c'],[77,43,'d']].map(([x,y,c])=>'<circle cx="'+x+'" cy="'+y+'" r="9" '+fill(c)+' stroke-width="1.8"/>').join('')+
          path('M48 52L86 6Q92 1 96 8L94 14 55 59Z','c')+path('M48 51L57 40 65 48 55 59Z','e')+
          path('M56 58Q55 71 31 70C38 67 32 53 48 50Z','b')+glint(41,60,3);break;
      case 'wax':
        icon = '<g transform="rotate(-20 50 50)">'+path('M70 29C108 22 99 69 68 68L69 58C91 54 88 34 71 40Z','c')+
          path('M10 21Q5 18 11 16H69Q78 16 78 25V66Q78 81 61 81H37Q20 81 20 66V34Z','e')+
          path('M11 22Q13 16 24 18L72 36V65Q71 74 60 74H37Q26 74 26 63V33Q18 23 11 22','a','stroke="#eb8a2f" stroke-width="2"')+
          '<path d="M34 36V57" stroke="#fffdf0" stroke-width="6"/><path d="M65 46h-9m9 9h-6m6 9h-9" stroke="#c67948" stroke-width="3"/>'+
          '<path d="M14 18H68" stroke="white" stroke-width="3"/></g>'+
          path('M7 59Q14 61 18 75C20 88 1 89 1 77Q1 70 7 59Z','a','stroke="#c47642" stroke-width="2.6"')+
          path(blink,'b','transform="translate(53 0) scale(.29)" stroke-width="7"');break;
      case 'gift':
        icon = path('M49 35C-6 28 26 -23 49 28C68 -22 107 22 49 35ZM47 30Q24 8 26 25Q30 30 47 30M55 29Q75 10 74 23Q72 29 55 29','b','fill-rule="evenodd"')+
          rect(14,39,72,52,11,'c')+rect(7,29,86,21,8,'c')+rect(42,30,16,61,3,'b')+
          path(star,'a','transform="translate(32 31) scale(.36)" stroke-width="6"')+
          glint(17,39)+ '<path d="M24 59v11" stroke="white" stroke-width="5"/>';break;
      case 'jar':
        icon = path('M23 21H77V31Q90 37 90 54V74Q89 94 68 94H32Q10 94 10 74V54Q10 38 23 31Z','e')+
          path('M16 49Q28 41 43 48T84 47V71Q84 88 68 88H32Q16 88 16 72Z','f','stroke="none"')+
          rect(15,9,70,21,8,'c')+glint(25,19,11)+
          '<path d="M23 41q-4 4 -4 15" stroke="white" fill="none" stroke-width="6"/>'+(face?littleFace:'');break;
      case 'bottle':
        icon = path('M38 24L43 5Q50 0 57 5L62 24Z','e')+rect(32,17,36,16,6,'a')+
          path('M33 31H67Q85 39 83 57L80 80Q79 94 66 94H34Q20 94 20 80L17 57Q15 41 33 31Z','e')+
          path('M24 49Q39 44 52 49Q65 54 77 49L74 79Q74 89 63 89H37Q25 89 26 79Z','f','stroke="none"')+glint(28,43,6)+littleFace;break;
      case 'spoon':
        icon = '<g transform="rotate(40 50 50)">'+rect(43,3,14,67,7,'a')+'<ellipse cx="50" cy="72" rx="21" ry="25" '+fill('d')+'/>'+glint(40,62)+'</g>';break;
      default:
        icon = path(kind==='star'?star:kind==='spark'?blink:heart,'f','stroke="none"')+(kind==='heart'?glint(18,29,10):'');
    }
    return '<svg aria-hidden="true" viewBox="-3 -3 106 106" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs>'+defs+'</defs><g stroke="#774679" stroke-width="3.9" stroke-linejoin="round" stroke-linecap="round">'+icon+'</g></svg>';
  }

  const paths = {
    games:'<path d="M9 5h6c4 0 5 3 6 10 .6 4-2.3 5-4 3l-2-2H9l-2 2c-2 2-4.5.8-4-3C4 8 5 5 9 5Z"/><path d="M8 9v4M6 11h4m5 1h.1M17 10h.1"/>',
    sound:'<path d="M3 9h4l5-5v16l-5-5H3Zm13-1q4 4 0 8m3-11q6 7 0 14"/>',
    mute:'<path d="M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m-6 0 6-6"/>',
    full:'<path d="M4 9V5q0-1 1-1h4m6 0h4q1 0 1 1v4m0 6v4q0 1-1 1h-4M9 20H5q-1 0-1-1v-4"/>',
    shrink:'<path d="M9 4v5H4m11-5v5h5m-5 11v-5h5M9 20v-5H4"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    back:'<path d="M10 5 3 12l7 7M4 12h17"/>',
    next:'<path d="M14 5l7 7-7 7M20 12H3"/>',
    tick:'<path d="m4 12 5 5L20 6" stroke-width="3.3"/>',
    plus:'<path d="M12 4v16M4 12h16"/>',
    hand:'<path d="M8 13V4a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0v5q0 7-7 7-3.8 0-6-3l-4-6q-1-4 2-3Z"/>',
    help:'<path d="M7 8c0-6 10-6 10 0 0 4-5 3-5 7m0 4v.3" stroke-width="3"/>'
  };
  function icon(key) {
    return '<svg class="line" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+paths[key]+'</svg>';
  }
  window.Art={toy,icon,heart,star,blink};
})();
