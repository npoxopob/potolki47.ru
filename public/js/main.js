// ============ Мобильное меню ============
const burger = document.getElementById("burger");
const nav = document.getElementById("nav");

function setMenu(open) {
  nav.classList.toggle('nav--open', open);
  burger.setAttribute('aria-expanded', String(open));
}
burger.addEventListener('click', () => setMenu(!nav.classList.contains('nav--open')));
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));

const modal = document.getElementById('modal');
const modalService = document.getElementById('modalService');
const closeButton = modal.querySelector('button[data-close-modal]');
let opener;
const background = [...document.body.children].filter(el =>
  el !== modal && !el.matches('script, noscript, style') && !el.inert);

function openModal(service) {
  opener = document.activeElement;
  setMenu(false);
  modalService.textContent = service || 'Консультация';
  modal.dispatchEvent(new Event('lead-open'));
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  background.forEach(el => { el.inert = true; });
  modal.querySelector('.modal__window').scrollTop = 0;
  closeButton.focus({preventScroll:true});
}
function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = '';
  background.forEach(el => { el.inert = false; });
  opener?.focus({preventScroll:true});
}

document.querySelectorAll('[data-open-modal]').forEach(btn =>
  btn.addEventListener('click', () => openModal(btn.dataset.service))
);
modal.querySelectorAll('[data-close-modal]').forEach(el => el.addEventListener('click', closeModal));
document.addEventListener('keydown', e => {
  if (modal.hidden) {
    if (e.key === 'Escape' && nav.classList.contains('nav--open')) {
      setMenu(false);
      burger.focus();
    }
    return;
  }
  if (e.key === 'Escape') return closeModal();
  if (e.key !== 'Tab') return;
  const items = [...modal.querySelectorAll('a[href],button:enabled,input:enabled')]
    .filter(el => el.getClientRects().length);
  const first = items[0], last = items[items.length - 1];
  if (!modal.contains(document.activeElement) ||
      document.activeElement === (e.shiftKey ? first : last)) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  }
});

// Калькулятор по тарифам potolkipiter.ru
const calculator = document.querySelector('[data-calculator]');
  if (calculator) {
    const area = calculator.querySelector('[data-calc-area]');
    const areaNumberInput = calculator.querySelector('[data-calc-area-number]');
    const corners = calculator.querySelector('[data-calc-corners]');
    const lights = calculator.querySelector('[data-calc-lights]');
    const areaValue = calculator.querySelector('[data-calc-area-value]');
    const lightsValue = calculator.querySelector('[data-calc-lights-value]');
    const result = calculator.querySelector('[data-calc-result]');
    const resultNote = calculator.querySelector('[data-calc-note]');
    const submit = calculator.querySelector('[data-calc-submit]');
    const rates = {ceiling: {price: 850}, corner: {price: 150}, light: {price: 800}};
    const money = (amount) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2 }).format(amount);

    const updateCalculator = () => {
      const valid = [areaNumberInput, corners, lights].every((control) => control.value !== '' && control.checkValidity());
      calculator.querySelector('[data-calc-error]').hidden = valid;
      submit.disabled = !valid;
      if (!valid) {
        result.textContent = 'Проверьте параметры';
        resultNote.textContent = 'Исправьте значения, чтобы продолжить расчёт.';
        calculator.querySelectorAll('[data-calc-ceiling-cost], [data-calc-corner-cost], [data-calc-light-cost]').forEach((item) => { item.textContent = '—'; });
        submit.dataset.calcSummary = '';
        return;
      }
      const areaNumber = Number(areaNumberInput.value);
      const lightNumber = Number(lights.value);
      const cornerNumber = Number(corners.value);
      if (areaValue) areaValue.textContent = `${areaNumber} м² × ${rates.ceiling ? money(Number(rates.ceiling.price)) : 'по запросу'}`;
      if (lightsValue) lightsValue.textContent = `${lightNumber} шт. × ${rates.light ? money(Number(rates.light.price)) : 'по запросу'}`;
      calculator.querySelector('[data-calc-corners-value]').textContent = `${cornerNumber} шт. × ${rates.corner ? money(Number(rates.corner.price)) : 'по запросу'}`;
      let complete = true;
      let total = 0;
      let from = false;
      [['ceiling', areaNumber, 'ceiling'], ['corner', cornerNumber, 'corner'], ['light', lightNumber, 'light']].forEach(([key, quantity, target]) => {
        const rate = rates[key];
        const price = rate ? Number(rate.price) : NaN;
        const available = quantity === 0 || (Number.isFinite(price) && price >= 0);
        const amount = quantity === 0 ? 0 : Math.round(quantity * price * 100) / 100;
        const prefix = quantity && rate?.prefix ? 'от ' : '';
        calculator.querySelector(`[data-calc-${target}-cost]`).textContent = available ? `${prefix}${money(amount)}` : 'по запросу';
        if (available) total += amount; else complete = false;
        if (prefix) from = true;
      });
      result.textContent = complete ? `${from ? 'от ' : '≈ '}${money(Math.max(12500, total))}` : 'Расчёт по запросу';
      resultNote.textContent = complete ? 'Ориентир по опубликованным тарифам. Окончательная стоимость зависит от замера и комплектации.' : 'Для выбранной комплектации стоимость уточняется. Отправьте параметры — подготовим индивидуальную смету.';
      if (complete && total < 12500) resultNote.textContent = `По параметрам: ${money(total)}. Применена минимальная стоимость заказа — ${money(12500)}.`;
      submit.dataset.calcSummary = `Параметры из калькулятора (предварительно):\nПлощадь: ${areaNumber} м²\nУглы: ${cornerNumber} шт.\nСветовые точки: ${lightNumber} шт.\nОценка: ${result.textContent}\nМинимальная стоимость заказа: 12500 рублей.`;
    };
    const syncArea = () => {
      updateCalculator();
    };
    area.addEventListener('input', () => { areaNumberInput.value = area.value; syncArea(); });
    areaNumberInput.addEventListener('input', () => { if (areaNumberInput.checkValidity()) area.value = areaNumberInput.value; syncArea(); });
    [lights, corners].forEach((control) => control.addEventListener('input', updateCalculator));
    calculator.querySelector('[data-calc-reset]').addEventListener('click', () => {
      area.value = areaNumberInput.value = '25'; corners.value = '4'; lights.value = '4'; updateCalculator();
    });
    submit.addEventListener('click', () => {
      updateCalculator();
      if (submit.disabled) return;
      const summary = submit.dataset.calcSummary.replaceAll('\n', ' ');
      openModal(summary);
    });
    updateCalculator();
  }
