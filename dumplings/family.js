// Four independently squishable toys share a room. Expressions and accessories
// are drawn on the same models, so each one keeps its own shape and markings.
window.Family = (() => {
  'use strict';
  const svg = body => '<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="#743749" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
  const pencil = svg('<path d="M7 41 9 30 32 7Q35 3 40 8T41 16L18 39Z" fill="#ffcf58"/><path d="M28 11 37 20M9 30 18 39"/><path d="M33 6Q36 3 41 9T41 16L37 20 28 11Z" fill="#ff99b2"/>');
  const moon = svg('<path d="M36 32A19 19 0 0 1 16 5 20 20 0 1 0 42 31Z" fill="#ffdb62"/><path d="M34 3 37 11 44 14 37 17 34 24 31 17 24 14 31 11Z" fill="#fff9ba"/>');
  const sun = svg('<g stroke-width="4"><circle cx="24" cy="24" r="13" fill="#ffde47"/><path d="M24 2v3m0 38v3M2 24h3m38 0h3M8 8l3 3m26 26 3 3M8 40l3-3m26-26 3-3"/></g>');
  const cookie = svg('<circle cx="24" cy="25" r="21" fill="#de783e"/><circle cx="24" cy="22" r="19" fill="#ffcd72" stroke="none"/><path d="M9 18Q11 8 23 7" stroke="#fff1b4"/><g fill="#874434" stroke="none"><circle cx="17" cy="15" r="3.3"/><circle cx="25" cy="33" r="3.5"/><circle cx="15" cy="27" r="3"/><circle cx="33" cy="23" r="3.5"/><circle cx="28" cy="12" r="2"/><circle cx="23" cy="23" r="2"/></g>');
  const heart = icon('heart');

  // A change of activity cancels every outstanding cue from the last one.
  return function Family({host,toy,burst,pop,names,onRename}) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const room = document.createElement('section');
    room.className = 'family-room';
    room.dataset.mode = 'play';
    room.innerHTML = `
      <h2 aria-live="polite"></h2>
      <div class="family-group"></div>
      <nav aria-label="Family games">
        <button data-family="hug">${heart}Group hug</button>
        <button data-family="snack">${cookie}Share cookies</button>
        <button data-family="sleep">${moon}Nap time</button>
      </nav>
      <dialog class="family-editor" aria-label="Rename your squishy">
        <form>
          <label>Choose a name<input type="text" maxlength="14" required autocomplete="off" autocapitalize="words"></label>
          <button type="button" class="round">Cancel</button>
          <button type="submit" class="action">Save</button>
        </form>
      </dialog>`;
    host.append(room);
    const find = q => room.querySelector(q);
    const heading = find('h2');
    const group = find('.family-group');
    const editor = find('dialog');
    const input = find('input');
    const save = find('[type=submit]');
    const sleep = find('[data-family=sleep]');
    const title = toy.name+'’s family';
    heading.textContent = title;
    const familyNames = names.slice();
    const timers = new Set();
    let editing;
    function later(delay, fn) {
      const timer = setTimeout(() => { timers.delete(timer); fn(); },delay);
      timers.add(timer);
    }
    function cancel() {
      timers.forEach(clearTimeout);
      timers.clear();
    }

    const relatives = [
      {...toy, accessory:'bow', eyes:'happy', mouth:'smile', feel:'soft'},
      {...toy, accessory:'glasses', eyes:'sparkle', mouth:'cat', feel:'doughy'},
      toy,
      {...toy, accessory:'sprout', eyes:'dot', mouth:'o', feel:'jiggly'}
    ];
    const cast = relatives.map((pet,i) => {
      const member = document.createElement('div');
      const relative = [0,1,-1,2][i];
      const editable = relative !== -1;
      member.className = 'family-member';
      member.innerHTML = `
        <div class="family-doll" role="button" tabindex="0"></div>
        <div class="family-quilt" aria-hidden="true">${icon('star')}</div>
        <div class="family-treat" aria-hidden="true">${cookie}</div>
        <div class="family-love" aria-hidden="true">${heart}</div>
        ${editable ? '<button class="family-name"><span></span>'+pencil+'</button>' : '<span class="family-mine"></span>'}`;
      group.append(member);
      const doll = member.querySelector('.family-doll');
      const name = member.querySelector('.family-name');
      function label() {
        const text = editable ? familyNames[relative] : pet.name;
        member.querySelector('span').textContent = text;
        if (editable) name.setAttribute('aria-label','Rename '+text);
        doll.setAttribute('aria-label','Squish '+text);
      }
      label();
      if (editable) name.onclick = () => {
        editing = {relative,label};
        input.value = familyNames[relative];
        save.disabled = false;
        editor.showModal();
        input.select();
      };
      const normal = reduce.matches ? {...pet,alive:false} : pet;
      const model = Toy.mount(doll,normal,play);
      function play() {
        if (room.dataset.mode==='sleep') return change('play');
        pop();
      }
      function squeeze() {
        model.react('squeeze');
        play();
      }
      doll.onkeydown = e => {
        if (!e.repeat && (e.key==='Enter' || e.key===' ')) {
          e.preventDefault();
          squeeze();
        }
      };
      doll.onclick = e => { if (!e.detail && !e.pointerType) squeeze(); };
      return {model,normal,member};
    });

    input.oninput = () => { save.disabled = !input.value.trim(); };
    find('[type=button]').onclick = () => editor.close();
    find('form').onsubmit = e => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      familyNames[editing.relative] = text;
      editing.label();
      onRename(editing.relative,text);
      editor.close();
      pop();
    };

    function change(mode, automatic=false) {
      const old = room.dataset.mode;
      cancel();
      room.dataset.mode = mode;
      const sleeping = mode==='sleep';
      heading.textContent = {play:title, hug:'Big squishy hug!', snack:'One for everyone!', sleep:'Sweet dreams…'}[mode];
      if (sleeping || old==='sleep') sleep.innerHTML = sleeping ? sun+'Wake up' : moon+'Nap time';
      if (!automatic) pop();
      cast.forEach(({model,normal,member},i) => {
        member.classList.remove('has-snack');
        if (sleeping) {
          model.update({...normal,alive:false,eyes:'sleepy',mouth:'tiny'});
        } else if (mode==='hug') {
          model.update({...normal,eyes:'love',mouth:'smile'});
        } else {
          model.update(normal);
          if (old==='sleep' && !reduce.matches) model.react('jump');
        }
      });

      if (mode==='hug') {
        later(reduce.matches ? 0 : 480, () => {
          if (!reduce.matches) cast.forEach(m=>m.model.react('squeeze'));
          burst(group);
        });
        later(2350,()=>change('play',true));
      }
      if (mode==='snack') {
        // A cookie for each mouth, left to right.
        [0,2,3,1].forEach((idx,n) => {
          const {model,normal,member} = cast[idx];
          later(230*n, () => {
            model.update({...normal,mouth:'open'});
            member.classList.add('has-snack');
          });
          later(230*n+720, () => {
            pop();
            if (!reduce.matches) model.react('poke');
            model.update({...normal,eyes:'happy',mouth:'tongue'});
          });
        });
        later(2180,()=>change('play',true));
      }
    }
    for (const b of room.querySelectorAll('[data-family]')) {
      b.onclick = () => change(room.dataset.mode===b.dataset.family ? 'play' : b.dataset.family);
    }
    return () => {
      cancel();
      if (editor.open) editor.close();
      cast.forEach(item=>item.model.destroy());
      room.remove();
    };
  };
})();
