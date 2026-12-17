(() => {
  const $ = s => document.querySelector(s);
  const en = document.documentElement.lang === 'en';
  const t = (de, english) => en ? english : de;
  const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  const menu = $('#menu'), toggle = $('#toggle');
  function openMenu(on) {
    menu.classList.toggle('open', on);
    toggle.setAttribute('aria-expanded', String(on));
  }
  toggle.onclick = () => { openMenu(!menu.classList.contains("open")); if (menu.classList.contains("open")) menu.firstElementChild.focus(); };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open') && !$('dialog').open) {
      openMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('header')) openMenu(false);
  });
  let timer;
  document.querySelectorAll('.missing').forEach(button => button.onclick = () => {
    clearTimeout(timer);
    $('#note').textContent = button.dataset.note;
    timer = setTimeout(() => $('#note').textContent = '', 3200);
  });

  document.querySelectorAll('.carousel').forEach(carousel => {
    const track = carousel.querySelector('.track');
    const prev = carousel.querySelector('.prev'), next = carousel.querySelector('.next');
    const step = () => track.children[1].offsetLeft - track.children[0].offsetLeft;
    const update = () => {
      const first = track.scrollLeft < 2;
      const last = track.scrollWidth - track.scrollLeft - track.clientWidth < 2;
      if (first && prev === document.activeElement) next.focus({preventScroll:true});
      if (last && next === document.activeElement) prev.focus({preventScroll:true});
      prev.hidden = first;
      next.hidden = last;
    };
    prev.onclick = () => track.scrollBy({left:-step(),behavior:motion()});
    next.onclick = () => track.scrollBy({left:step(),behavior:motion()});
    track.onscroll = update;
    new ResizeObserver(update).observe(track);
    track.onkeydown = e => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const item = e.key === 'Home' ? track.firstElementChild : e.key === 'End' ? track.lastElementChild :
        e.key === 'ArrowRight' ? e.target.nextElementSibling : e.target.previousElementSibling;
      if (item) {
        item.focus({preventScroll:true});
        track.scrollTo({left:item.offsetLeft,behavior:motion()});
      }
    };
    update();
  });

  const dialog = $('dialog'), full = $('#full'), count = $('#count');
  let group, index, origin, start;
  function show(n) {
    index = (n + group.length) % group.length;
    const button = group[index];
    const image = button.parentElement.classList.contains('cover') ? button.parentElement.querySelector('img') : button.querySelector('img');
    full.src = image.src;
    full.alt = image.alt;
    count.textContent = group.length > 1 ? (index+1)+' / '+group.length+' · '+image.alt : '';
    dialog.querySelectorAll('.prev,.next').forEach(b => b.hidden = group.length === 1);
    if (motion() === 'smooth') full.animate([{opacity:.55,transform:'scale(.995)'},{opacity:1,transform:'scale(1)'}],{duration:260});
  }
  document.querySelectorAll('.zoom').forEach(button => button.onclick = () => {
    origin = button;
    group = [...(button.closest('.track') || $('main')).querySelectorAll('.zoom')];
    show(group.indexOf(button));
    dialog.showModal();
    $('#close').focus();
  });
  $('#close').onclick = () => dialog.close();
  dialog.onclose = () => origin.focus({preventScroll:true});
  dialog.querySelector('.next').onclick = () => show(index+1);
  dialog.querySelector('.prev').onclick = () => show(index-1);
  dialog.onkeydown = e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      show(index + (e.key === 'ArrowRight' ? 1 : -1));
    }
  };
  full.ontouchstart = e => start = e.touches.length === 1 ? e.touches[0] : null;
  full.ontouchend = e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - start.clientY)) show(index + (dx < 0 ? 1 : -1));
    start = null;
  };

  const form = $('#contact-form');
  if (!form) return;
  const submit = form.querySelector('button'), status = $('#status');
  submit.disabled = false;
  form.onsubmit = async e => {
    e.preventDefault();
    if (submit.disabled) return;
    const data = Object.fromEntries(new FormData(form));
    if (!data.name.trim() || !data.message.trim()) {
      status.textContent = t('Bitte alle Felder ausfüllen.','Please fill in all fields.');
      form.elements[!data.name.trim() ? 'name' : 'message'].focus();
      return;
    }
    if (!['https://studiojanz.com','https://www.studiojanz.com'].includes(location.origin)) {
      status.textContent = t('Vorschau – es wurde keine Nachricht gesendet.','Preview – no message was sent.');
      return;
    }
    submit.disabled = true;
    status.textContent = t('Wird gesendet …','Sending …');
    try {
      const res = await fetch('https://studiojanz-kontaktformular.katharinajanz.workers.dev',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
      });
      if (!res.ok) throw Error();
      status.textContent = t('Vielen Dank! Deine Nachricht wurde gesendet.','Thank you! Your message has been sent.');
      form.reset();
    } catch {
      status.textContent = t('Versand fehlgeschlagen. Bitte versuche es später erneut oder schreibe an hello@studiojanz.com.','Delivery failed. Please try again later or email hello@studiojanz.com.');
    } finally { submit.disabled = false; }
  };
})();
