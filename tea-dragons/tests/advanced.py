"""Run python3 tea-dragons/tests/advanced.py [URL or portable HTML path].

Exercise both campaigns and the tea shop through their controls in a clean
Chromium profile. Use a simulated clock, stand-in scenes and a battle engine
that resolves on Fire. The game owns encounters, rewards, travel and saves.
"""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright


entry = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parents[1] / 'index.html')
if not entry.startswith(('http://', 'https://', 'file:')):
    entry = Path(entry).expanduser().resolve().as_uri()

islands = [(0, 1, 16), (3, 6, 7), (14, 11, 9), (13, 15, 18), (8, 10, 19), (2, 5, 17), (4, 12, 20)]

harness = r"""() => {
  const scene = () => ({
    joy:{x:0,z:0}, keys:new Set(), pos:{x:0,z:0}, near:()=>true,
    dress(){}, resetInput(){}, dispose(){}, actors(){}, burst(){}
  });
  window.openCity = scene;
  window.openTrail = (canvas,q,ids,hooks,festival) => {
    const field=scene();
    field.spot=Object.fromEntries((festival?all:ids).map(i=>[i,{x:i+1,z:0}]));
    field.near=i=>field.spot[i]?.x===field.pos.x;
    field.approach=i=>{Object.assign(field.pos,field.spot[i]);hooks.guide()};
    return field;
  };
  window.openDuelStage = () => ({play(){},update(){},dispose(){}});
  window.openArenaStage = (canvas,b) => {
    window.match=b;
    return {update(){},dispose(){b.disposed=true}};
  };
  // Keep the real starting stats, powers and helper. Resolve one hit deterministically.
  const create = ArenaEngine.create;
  ArenaEngine.create = options => {
    const battle=create(options);
    battle.options=options;
    battle.update=(dt,input)=>{
      battle.time+=dt;
      battle.events.length=0;
      if(input.fire && !battle.result){
        battle.result=battle.lose?'loss':'win';
        (battle.lose?battle.hero:battle.enemy).hp=0;
        battle.events.push(battle.result);
      }
    };
    return battle;
  };
  window.press = act => {
    const container=[panel,$('#arena3d'),$('#duel'),hud,$('#title')].find(el=>!el.closest('[hidden]'));
    const el=container.querySelector('[data-act="'+act+'"]');
    if(!el || el.disabled || el.closest('[hidden]'))
      throw Error('Unavailable: '+act+' in '+container.textContent.trim().slice(0,200));
    el.click();
  };
}"""

with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(viewport={'width': 1024, 'height': 768})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    js = page.evaluate
    advance = page.clock.run_for

    def press(*actions):
        js('actions=>actions.forEach(press)', list(actions))
        assert not errors, errors

    def meet(foe):
        js('i=>city.approach(i)', foe)
        press('use')
        assert js("i=>$('#heading').textContent===teas[i].name && !Adventure.inBattle", foe)

    def check_progress():
        saved = js('JSON.parse(localStorage.getItem(saveKey))')
        assert saved['advanced'] == js('s.advanced')
        assert saved['advanced']['friends'] == friends, saved['advanced']
        assert saved['advanced']['power'] == power, saved['advanced']
        assert saved['quest'] == standard, saved['quest']
        assert not errors, errors

    def start_match(foe):
        press('quest:fight')
        advance(64)
        assert js("Adventure.inBattle && !$('#arena3d').hidden && $('#duel').hidden")
        assert js('match.time>0 && !match.result && !match.disposed && match.hero.hp===match.hero.maxHp')
        options = js('match.options')
        expected = dict(foe=foe, level=1+len(friends), region=region, dragon=lead, ally=helper, power=power)
        assert all(options[k] == v for k, v in expected.items()), (options, expected)
        assert js('match.level') == 1+len(friends)
        assert js("""$('[data-move="magic"]').title.includes(match.magic.name)""")
        assert js("""!!$('[data-move="assist"]')""") == (helper >= 0)
        check_progress()

    def fire(lose=False):
        js('lose=>match.lose=lose', lose)
        page.keyboard.down('j')
        advance(64)
        page.keyboard.up('j')
        assert js('match.result') == ('loss' if lose else 'win')
        foe = js('match.options.foe')
        if not lose and foe not in friends:
            friends.append(foe)
        check_progress()  # A reload during the victory animation must keep the win.
        advance(1500)
        assert js("match.disposed && !Adventure.inBattle && $('#arena3d').hidden && !layer.hidden")
        assert js("$('#switch small').textContent") == f'Arena Lv. {1+len(friends)}'
        check_progress()

    def equip(key):
        press('quest:loadout')
        # Include all magic from the starter, brewed tea and each won battle exactly once.
        known = sorted(set([16, 5] + friends))
        expected = js("ids=>ids.flatMap(i=>teas[i].powers.map((_,p)=>'quest:equip:'+i+'-'+p))", known)
        cards = js("""[...panel.querySelectorAll('[data-act^="quest:equip:"]')].map(b=>b.dataset.act)""")
        assert sorted(cards) == sorted(expected), (cards, expected)
        if len(friends) == 21:
            assert len(cards) == 53
        press('quest:equip:'+key)
        assert js('s.advanced.power') == key

    def reload_both():
        advanced = js('s.advanced')
        page.reload()
        js(harness)
        press('quest:start')
        assert js("layer.hidden && Adventure.active && $('#score').textContent==='1/21'")
        assert js('s.quest') == standard
        press('menu', 'quest:title', 'quest:advanced')
        assert js('layer.hidden && Adventure.active')
        assert js('s.advanced') == advanced
        check_progress()

    page.clock.install(time='2026-01-01T00:00:00Z')
    page.goto(entry)
    page.clock.pause_at('2026-01-01T01:00:00Z')
    js(harness)
    # Win a real turn-based battle. Raspberry must still be unearned in Advanced.
    press('sound', 'quest:start', 'quest:choose', 'quest:hero:3')
    meet(0)
    press('quest:fight')
    for move in ('attack', 'attack', 'guard', 'attack', 'attack'):
        press('quest:move:'+move)
        advance(2500)
    standard = js('s.quest')
    assert standard['hero'] == 3 and standard['friends'] == [0] and not js('s.advanced')
    press('close', 'menu', 'quest:title')

    # Brew Lavender for both modes, without winning the dragon.
    press('play', 'profile:5', 'pick:5', 'keeper:2', 'move:1', 'use', 'accept:5',
          'use', 'use', 'use', 'use', 'pour:0', 'pour:1', 'flavor:0', 'pour:3',
          'carry', 'use', 'nextGuest', 'menu', 'title')
    assert js('s.brewed') == [5]
    assert js("$('#advanced').dataset.act==='quest:advanced'")
    press('quest:advanced')
    assert js("$('#heading').textContent") == 'Advanced Adventure'
    press('quest:choose')
    assert js("""panel.querySelectorAll('[data-act^="quest:starter:"]').length""") == 21
    press('quest:starter:16')
    friends = []
    region, lead, helper, power = 0, 16, -1, '16-0'
    assert js('s.advanced') == dict(hero=0, starter=16, dragon=lead, ally=helper,
                                    region=region, friends=[], power=power)
    press('home', 'quest:friend:0')
    assert js("""!panel.querySelector('[data-act^="quest:lead:"],[data-act^="quest:ally:"]')""")
    press('quest:team', 'close')
    meet(0)
    start_match(0)
    press('quest:menu')
    paused = js('match.time')
    page.keyboard.down('j')
    advance(1200)
    page.keyboard.up('j')
    assert js('match.time') == paused and not js('match.result')
    press('quest:back')
    advance(64)
    assert js('match.time') > paused and not js('match.result')
    page.keyboard.press('Escape')
    assert js('!layer.hidden && Adventure.inBattle')
    page.keyboard.press('Escape')
    assert js('layer.hidden && Adventure.inBattle')
    press('quest:menu', 'quest:retreat')
    assert js('match.disposed && !Adventure.inBattle && layer.hidden')
    check_progress()

    for region, residents in enumerate(islands):
        for dragon in residents:
            # Even with two friends, the next island is still locked.
            if region < 6:
                press('task', f'quest:travel:{region+1}')
                assert js('!layer.hidden') and js('s.advanced.region') == region
                press('close')
            meet(dragon)
            if dragon == 1:
                helper = 0
                press('quest:helpers', 'quest:bring:0')
            if dragon == 16:
                helper, power = 1, '5-2'
                press('quest:helpers')
                assert js("""!panel.querySelector('[data-act="quest:bring:0"]')""")
                press('quest:bring:1')
            equip(power)
            start_match(dragon)
            if dragon == 1:
                fire(lose=True)
                press('quest:rematch')
                start_match(dragon)
            fire()
            if dragon == 0:
                press('close')
                meet(0)
                press('quest:helpers', 'quest:bring:-1')
                power = '0-1'
                equip(power)
                start_match(0)
                fire()
                assert friends == [0] and js("$('#heading').textContent==='Rematch won!'")
            if dragon == 1:
                press('quest:team', 'quest:friend:0', 'quest:lead:0')
                lead = 0
                assert js('s.advanced.dragon===0 && s.advanced.ally===-1')
            elif dragon != 20:
                press('close')
        if region < 6:
            press('task', f'quest:travel:{region+1}')
            assert js('layer.hidden && s.advanced.region') == region+1
        if region == 0:
            # Reset after travelling, with brewed magic equipped and a non-starter lead.
            before = js('s.advanced')
            press('menu', 'quest:shop', 'menu', 'resetShop', 'confirmReset')
            assert js('s.home===-1 && !s.brewed.length && !s.served')
            brewed = ['5-0', '5-1', '5-2']
            standard['teaPowers'] = brewed
            assert js('s.advanced') == dict(before, teaPowers=brewed)
            reload_both()
        print('Bell', region+1, 'restored,', len(friends), 'friends', flush=True)

    press('quest:festival')
    assert js("task.textContent.includes('festival')")
    reload_both()
    meet(20)
    equip(power)
    start_match(20)  # Level 22, all 53 spells available.
    fire()
    assert sorted(friends) == list(range(21))
    browser.close()
    print('Advanced Adventure passed, including retries, rematches, both saves and the tea shop reset.')
