"""Play the full Adventure through its controls with a manual animation clock.

Run python3 tea-dragons/tests/adventure.py, optionally passing standalone HTML.
This tests gameplay and saves in a disposable Chromium profile, separate from
visual checks. The field still uses its real movement and proximity checks.
"""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

entry = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'index.html'
islands = [(0, 1, 16), (3, 6, 7), (14, 11, 9), (13, 15, 18), (8, 10, 19), (2, 5, 17), (4, 12, 20)]

# Substitute rendering only. No encounter, battle result, unlock or save is injected.
harness = r"""() => {
  window.buildQuestLand = () => ({blocked:()=>false, update(){}});
  THREE.WebGLRenderer = class {
    setSize(){} setPixelRatio(){} render(){} dispose(){}
  };
  window.openDuelStage = (canvas,match) => {
    window.matchLog = {match,events:[]};
    return {play(side,effect){matchLog.events.push([side,effect])}, update(){}, dispose(){}};
  };
  let frames=[], time=performance.now();
  window.requestAnimationFrame = fn => frames.push(fn);
  window.tick = (times=1) => {
    while(times--){
      time=Math.max(time,performance.now())+180;
      const next=frames;
      frames=[];
      for(const render of next)render(time);
    }
  };
  window.press = act => {
    const container = !layer.hidden ? panel : Adventure.inBattle ? $('#duel') :
      Adventure.active ? hud : $('#title');
    const el=container.querySelector('[data-act="'+act+'"]');
    if(!el || el.disabled || el.closest('[hidden]')) {
      throw Error('Unavailable: '+act+' in '+container.textContent.trim().slice(0,200));
    }
    el.click();
  };
  window.walk = id => {
    tick();
    for(const axis of ['x','z']){
      const target=city.spot[id][axis];
      const delta=target-city.pos[axis];
      const code=axis==='x'?(delta<0?'ArrowLeft':'ArrowRight'):(delta<0?'ArrowUp':'ArrowDown');
      dispatchEvent(new KeyboardEvent('keydown',{code}));
      let limit=70;
      while(Math.abs(target-city.pos[axis])>.17 && limit-->0) tick();
      dispatchEvent(new KeyboardEvent('keyup',{code}));
      if(limit<=0)throw Error('Could not approach '+id);
    }
    tick();
    if(!city.near(id))throw Error('Encounter was out of reach');
    press('use');
  };
  window.playBattle = (lose=false) => {
    const before=s.quest.friends.length;
    for(let turns=0;Adventure.inBattle;turns++){
      if(turns>=16)throw Error('Battle did not finish');
      if(s.quest.friends.length!==before)throw Error('Friend awarded before victory');
      const ready=id=>$('#duelMoves [data-act="quest:'+id+'"]')?.disabled===false;
      const hp=Number($('#foeCount').textContent.split('/')[0]);
      if(lose || hp<=7)press('quest:move:attack');
      else if($('#duelNote').classList.contains('heavy'))press('quest:move:guard');
      else if(ready('move:ally'))press('quest:move:ally');
      else if(ready('powers')){
        press('quest:powers');
        press('quest:filter:hit');
        press('quest:move:0-1');
      }
      else press('quest:move:attack');
      if(s.quest.friends.length!==before && !matchLog.events.length)throw Error('Skipped battle');
      tick(18); // Player, dragon and optional result animations.
    }
    const last=matchLog.events.at(-1);
    if(last[1] !== (lose?'defeat':'victory')) throw Error('Unexpected outcome '+last);
    return matchLog.events;
  };
}"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1000, 'height': 760}, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    js = page.evaluate

    def press(*actions):
        js('actions=>actions.forEach(press)', list(actions))
        assert not errors, errors

    def roster():
        return js('s.quest.friends')

    def reload():
        page.reload()
        js(harness)
        press('quest:start')
        assert js('Adventure.active && layer.hidden')

    page.goto(entry.resolve().as_uri())
    js(harness)
    assert js('!s.quest && s.home===-1')
    press('sound', 'quest:start', 'quest:choose', 'quest:hero:3')
    assert js('s.quest.hero===3 && s.quest.ally===-1 && s.quest.dragon===-1')
    # No roster entry from a distant tap, a greeting, backing out or retreat.
    js('tick()')
    press('quest:meet:0')
    assert js('!Adventure.inBattle && layer.hidden && city.pos.x===0')
    js('walk(0)')
    press('quest:back', 'use', 'quest:fight')
    assert js("$('#duelMoves .skills').disabled && $('#duelMoves .support').disabled")
    press('quest:move:attack')
    js("tick(12)")
    press('quest:menu', 'quest:retreat')
    assert not roster() and js('!Adventure.inBattle')
    press('home', 'quest:friend:20')
    assert not js("panel.querySelector('[data-act^=\"quest:ally:\"]')!==null")
    press('quest:team', 'close')

    expected, power_count = [], 0
    assists = casts = 0
    for region, residents in enumerate(islands):
        assert js('s.quest.region') == region
        for dragon in residents:
            if region < 6:
                press('task', 'quest:travel:'+str(region+1))
                assert js('s.quest.region') == region
                assert js("!layer.hidden && panel.querySelector('.islands')!==null")
                press('close')

            js('id=>walk(id)', dragon)
            assert not js('Adventure.inBattle') and roster() == expected
            if dragon == 16:
                press('quest:helpers', 'quest:bring:-1')
                assert js('s.quest.ally===-1')
                press('quest:helpers', 'quest:bring:0')
            press('quest:fight')
            assert js('Adventure.inBattle && matchLog.match.foe') == dragon
            if dragon == 6:
                # A real loss, then try again. Check that no loss resets the roster.
                js("playBattle(true)")
                assert roster() == expected and js('!Adventure.inBattle')
                press('quest:rematch', 'quest:fight')
                assert js("$('#heroCount').textContent==='36/36'")

            events = js('playBattle()')
            assists += sum(side == 'ally' for side, effect in events)
            casts += sum(side == 'hero' and effect == 'burst' for side, effect in events)
            expected.append(dragon)
            power_count += js('id=>teas[id].powers.length', dragon)
            assert roster() == expected
            assert js('JSON.parse(localStorage.getItem(saveKey)).quest.friends') == expected
            assert js("panel.querySelector('.badge').textContent").endswith(str(power_count)+' powers')

            if dragon == 0:
                assert js('s.quest.ally===0 && s.home===-1')
                reload()
                assert roster() == expected and js('s.quest.ally===0 && s.home===-1')
                js('walk(0)')
                press('quest:fight')
                js('playBattle()')
                assert roster() == expected
                assert js("$('#heading').textContent==='Rematch won!'")
            if dragon == 1:
                # Lead with a recruited dragon. A hero cannot be its own helper.
                press('quest:team', 'quest:friend:0', 'quest:lead:0')
                assert js("s.quest.dragon===0 && s.quest.ally===-1")
                press('book','quest:friend:1','quest:lead:1','home','quest:friend:0','quest:ally:0')
                assert js("s.quest.dragon===1 && s.quest.ally===0")
            elif len(expected) < 21:
                press('close')
        print('Bell', region+1, 'restored,', len(expected), 'friends and', power_count, 'powers')
        if region < 6:
            press('task', 'quest:travel:'+str(region+1))
            assert js('layer.hidden')

    assert assists and casts and power_count == 53
    press('quest:festival')
    js('tick()')
    assert js('Object.keys(city.spot).length===21 && task.textContent.includes("festival")')
    press('home','quest:library')
    assert js('panel.querySelectorAll(".teaSkill").length') == 53
    press('close','close','menu','quest:title')
    reload()
    assert roster() == expected and js('s.home===-1 && s.quest.dragon===1 && s.quest.ally===0')
    press('task','quest:festival')
    assert js('Object.keys(city.spot).length===21')
    press('menu','quest:shop')
    assert js("!Adventure.active && panel.querySelectorAll('.tile').length===21")
    assert roster() == expected and not errors, errors
    browser.close()
    print('Campaign passed with', assists, 'helper moves and', casts, 'tea powers cast.')
