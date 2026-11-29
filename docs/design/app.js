function refreshIcons(){
  if(window.lucide && typeof window.lucide.createIcons === 'function'){
    window.lucide.createIcons();
  }
}
document.addEventListener('DOMContentLoaded', refreshIcons);
window.addEventListener('load', refreshIcons);

function getState(def){
  return new URLSearchParams(location.search).get('state') || def;
}
function setFieldError(input, message){
  if(!input) return;
  const f = input.closest('.field'); if(!f) return;
  if(message){ f.classList.add('has-error'); const e=f.querySelector('.field__error'); if(e) e.textContent=message; }
  else f.classList.remove('has-error');
}
function setVal(sel, val){ const el = document.querySelector(sel); if(el) el.value = val; }
function show(sel, on){ document.querySelectorAll(sel).forEach(el => el.classList.toggle('hidden', !on)); }
function activeChip(sel){ document.querySelectorAll(sel).forEach(el => el.classList.remove('is-active')); document.querySelectorAll(sel).forEach(el => el.classList.add('is-active')); }
function markActive(sel, text){
  document.querySelectorAll(sel).forEach(el => {
    el.classList.toggle('is-active', el.textContent.trim() === text);
  });
}

/* ---------- Логин ---------- */
function initLogin(){
  if(!document.body.dataset.page || document.body.dataset.page !== 'login') return;
  const s = getState('empty');
  if(s === 'filled'){ setVal('[name=email]', 'marina@example.com'); }
  if(s === 'invalid-email'){ setVal('[name=email]', 'marina.example.com'); setFieldError(document.querySelector('[name=email]'), 'Некорректный адрес'); }
  if(s === 'unknown'){ setVal('[name=email]', 'unknown@example.com'); setFieldError(document.querySelector('[name=email]'), 'Пользователь с таким e-mail не найден'); }
  if(s === 'wrong-pass'){ setVal('[name=email]', 'marina@example.com'); setVal('[name=password]', 'wrongpass'); setFieldError(document.querySelector('[name=password]'), 'Неверный пароль'); }
  if(s === 'pending'){ setVal('[name=email]', 'pending@example.com'); setFieldError(document.querySelector('[name=email]'), 'Пользователь с таким e-mail не найден'); }
}

/* ---------- Регистрация ---------- */
function initRegister(){
  if(document.body.dataset.page !== 'register') return;
  const s = getState('form');
  const step1 = document.querySelector('[data-step="form"]');
  const step2 = document.querySelector('[data-step="code"]');
  if(s === 'form') return;
  if(['taken','weak-pass'].includes(s)){
    if(s==='taken'){ setVal('[name=email]','taken@example.com'); setFieldError(document.querySelector('[name=email]'),'Этот e-mail уже зарегистрирован'); }
    if(s==='weak-pass'){ setVal('[name=email]','new@example.com'); setVal('[name=password]','secret'); setFieldError(document.querySelector('[name=password]'),'8–32 символа, хотя бы одна цифра и заглавная буква'); }
    return;
  }
  step1.classList.add('hidden'); step2.classList.remove('hidden');
  if(s === 'code'){ document.querySelectorAll('.code-input input').forEach((i,idx)=>{ if(idx<3) i.value = String(idx+1); }); }
  if(s === 'code-invalid'){
    document.querySelector('.code-input').classList.add('has-error');
    document.querySelector('[data-code-error]').classList.remove('hidden');
  }
  if(s === 'code-limit'){
    document.querySelector('[data-code-limit]').classList.remove('hidden');
    const btn = document.querySelector('[data-code-submit]'); if(btn) btn.disabled = true;
  }
  if(s === 'code-lock'){ document.querySelector('[data-code-lock]').classList.remove('hidden'); }
}

/* ---------- Восстановление ---------- */
function initRecovery(){
  if(document.body.dataset.page !== 'recovery') return;
  const s = getState('email');
  document.querySelectorAll('[data-step]').forEach(el => {
    const step = el.getAttribute('data-step');
    el.classList.toggle('is-active', step === s);
    el.classList.remove('is-done');
  });
  document.querySelectorAll('[data-panel]').forEach(el => {
    el.classList.toggle('hidden', el.getAttribute('data-panel') !== s);
  });
  if(s === 'code-invalid'){
    document.querySelector('.code-input').classList.add('has-error');
    document.querySelector('[data-code-error]').classList.remove('hidden');
  }
  // steps
  const stepMap = { email:1, code:2, 'code-invalid':2, password:3 };
  const cur = stepMap[s] || 1;
  document.querySelectorAll('.recovery-step').forEach(el => {
    const n = parseInt(el.textContent.trim());
    el.classList.toggle('is-active', n === cur);
    el.classList.toggle('is-done', n < cur);
  });
}

/* ---------- Профиль ---------- */
function initProfile(){
  if(document.body.dataset.page !== 'profile') return;
  const s = getState('view');
  document.querySelectorAll('[data-panel]').forEach(el => {
    el.classList.toggle('hidden', el.getAttribute('data-panel') !== s);
  });
}

/* ---------- Мои цели ---------- */
function initMyGoals(){
  if(document.body.dataset.page !== 'my-goals') return;
  const s = getState('all');
  if(s === 'empty'){
    document.querySelector('[data-list]').classList.add('hidden');
    document.querySelector('[data-empty]').classList.remove('hidden');
    return;
  }
  document.querySelectorAll('[data-goal]').forEach(el => {
    el.classList.toggle('hidden', s !== 'all' && el.getAttribute('data-goal') !== s);
  });
  markActive('.chip', ({all:'Все',draft:'Черновик',active:'Активен',done:'Завершён'})[s] || 'Все');
}

/* ---------- Редактор цели ---------- */
function initGoalEditor(){
  if(document.body.dataset.page !== 'goal-editor') return;
  const s = getState('draft');
  if(s === 'draft' || s === 'autosave') return;
  if(s === 'active'){
    document.querySelector('[data-mode="draft"]').classList.remove('is-active');
    document.querySelector('[data-mode="active"]').classList.add('is-active');
    const g = document.querySelector('[data-goal-plan]');
    if(g) g.readOnly = true;
    document.querySelector('[data-active-info]').classList.remove('hidden');
  }
  if(s === 'errors'){
    document.querySelectorAll('[data-required]').forEach(f => {
      if(!f.value.trim()) setFieldError(f, f.getAttribute('data-error') || 'Обязательное поле');
    });
    setFieldError(document.querySelector('[data-title]'), 'От 3 до 100 символов');
  }
}

/* ---------- Карточка цели ---------- */
function initGoalDetail(){
  if(document.body.dataset.page !== 'goal-detail') return;
  const s = getState('done');
  document.querySelectorAll('[data-panel]').forEach(el => {
    el.classList.toggle('hidden', el.getAttribute('data-panel') !== s);
  });
  if(s.startsWith('reflect-')){
    const cls = s.replace('reflect-', '');
    const map = { success:'Сбылось', partial:'Частично сбылось', fail:'Не сбылось' };
    markActive('.chip', map[cls] || 'Сбылось');
    if(cls === 'partial'){
      const t = document.querySelector('[data-reflect-text]');
      if(t){ t.value=''; t.closest('.field').classList.add('has-error'); }
    }
  }
}

/* ---------- Лента ---------- */
function initFeed(){
  if(document.body.dataset.page !== 'feed') return;
  const s = getState('popular');
  const sortMap = { popular:'Самые популярные цели', new:'От новых к старым', old:'От старых к новым' };
  const sel = document.querySelector('[data-sort]');
  if(sel && sortMap[s]) sel.value = sortMap[s];

  const filterMap = { 'filter-success':'Сбылось', 'filter-partial':'Частично сбылось', 'filter-fail':'Не сбылось' };
  if(filterMap[s]) markActive('.chip', filterMap[s]);
  else markActive('.chip', 'Все');

  if(s === 'own') document.querySelector('[data-own-note]')?.classList.remove('hidden');
  if(s === 'blocked') document.querySelector('[data-blocked]')?.classList.remove('hidden');
  if(s === 'hidden') document.querySelector('[data-hide-info]')?.classList.remove('hidden');
}

/* ---------- Напоминания ---------- */
function initReminders(){
  if(document.body.dataset.page !== 'reminders') return;
  const s = getState('list');
  if(s === 'email-off' || s === 'email-on' || s === 'email-error'){
    document.querySelector('[data-panel="list"]')?.classList.add('hidden');
    document.querySelector('[data-panel="email"]')?.classList.remove('hidden');
    const cb = document.querySelector('[data-email-dup]');
    if(cb) cb.checked = (s === 'email-on' || s === 'email-error');
    if(s === 'email-error') document.querySelector('[data-email-error]')?.classList.remove('hidden');
  }
  if(s === 'config'){
    document.querySelector('[data-panel="list"]')?.classList.add('hidden');
    document.querySelector('[data-panel="config"]')?.classList.remove('hidden');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initLogin(); initRegister(); initRecovery();
  initProfile(); initMyGoals(); initGoalEditor();
  initGoalDetail(); initFeed(); initReminders();
  refreshIcons();
});

/* Иконы для чипов */
document.addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if(!chip) return;
  chip.parentElement.querySelectorAll('.chip').forEach(c => c.classList.remove('is-active'));
  chip.classList.add('is-active');
});
document.querySelectorAll('.code-input input').forEach((inp, i, all) => {
  inp.addEventListener('input', () => {
    inp.value = inp.value.replace(/\D/g,'').slice(0,1);
    if(inp.value && i < all.length - 1) all[i+1].focus();
  });
});