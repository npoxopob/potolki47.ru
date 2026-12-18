(() => {
  const counter=115106108;
  const goal = event => { if(counter && window.ym) window.ym(counter,'reachGoal',event); };
  document.addEventListener('click', e=>{
    if(e.target.closest('a[href^="tel:"]')) goal('phone_click');
    if(e.target.closest('[data-open-modal],#calcSubmit')) goal('callback_open');
    if(e.target.closest('#calcSubmit')) goal('calc_request');
  });
  const forms=document.querySelectorAll('.lead');
  for(const form of forms){
    const button=form.querySelector('button'), status=form.querySelector('[role=status]');
    let id;
    form.addEventListener('input',()=>{id=null;status.textContent='';});
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      if(button.disabled)return;
      const name=form.elements.client.value.trim();
      let digits=form.elements.phone.value.replace(/\D/g,'');
      if(digits.length===10)digits='7'+digits;
      if(!/^[78]\d{10}$/.test(digits)||!/^[а-яёa-z -]{2,50}$/iu.test(name)){
        status.textContent='Проверьте имя и номер телефона с кодом города или оператора.';return;
      }
      const service=form.closest('#modal')?.querySelector('#modalService')?.textContent || document.body.dataset.service || 'Замер';
      id ||= crypto.randomUUID();
      button.disabled=true;
      status.textContent='Отправляем…';
      try{
        const r=await fetch('/api/lead',{method:'POST',headers:{'Content-Type':'application/json'},
          signal:AbortSignal.timeout(14000),redirect:'error',
          body:JSON.stringify({name,phone:'+7'+digits.slice(1),page:location.pathname,service,
            consent:form.elements.consent.checked,id})});
        if(!r.ok || (await r.json()).ok!==true)throw Error();
        form.reset(); id=null;
        status.textContent='Заявка отправлена. Мы свяжемся с вами.';
        goal('lead_sent');
      }catch{
        status.textContent='Не удалось подтвердить отправку. Повторите позже или позвоните нам.';
      }finally{button.disabled=false;}
    });
  }
  fetch('/api/config',{cache:'no-store'}).then(r=>r.json()).then(config=>{
    if(config.enabled===true)for(const f of forms)f.hidden=false;
  }).catch(()=>{});
})();
