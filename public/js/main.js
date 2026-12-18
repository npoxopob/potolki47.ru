// ============ Мобильное меню ============
const burger = document.getElementById("burger");
const nav = document.getElementById("nav");

burger.addEventListener("click", () => nav.classList.toggle("nav--open"));
nav.querySelectorAll("a").forEach((link) =>
  link.addEventListener("click", () => nav.classList.remove("nav--open"))
);

// ============ Модальное окно ============
const modal = document.getElementById("modal");
const modalService = document.getElementById("modalService");

function openModal(service) {
  modalService.textContent = service || "Консультация";
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}
function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = "";
}

document.querySelectorAll("[data-open-modal]").forEach((btn) =>
  btn.addEventListener("click", () => openModal(btn.dataset.service))
);
modal.querySelectorAll("[data-close-modal]").forEach((el) =>
  el.addEventListener("click", closeModal)
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modal.hidden) closeModal();
});

// ============ Калькулятор стоимости ============
const MIN_ORDER = 4500;

const calcTypes = document.querySelectorAll("#calcTypes .calc__type");
const calcArea = document.getElementById("calcArea");
const calcAreaValue = document.getElementById("calcAreaValue");
const calcTotal = document.getElementById("calcTotal");
const calcBreakdown = document.getElementById("calcBreakdown");
const calcLights = document.getElementById("calcLights");
const calcLightsCount = document.getElementById("calcLightsCount");

const fmt = (n) => Math.round(n).toLocaleString("ru-RU") + " ₽";

function calcUpdate() {
  const activeType = document.querySelector("#calcTypes .calc__type.is-active");
  const typeName = activeType.dataset.name;
  const pricePerM2 = Number(activeType.dataset.price);
  const area = Number(calcArea.value);

  calcAreaValue.textContent = area + " м²";

  const lines = [];
  let total = pricePerM2 * area;
  lines.push([`${typeName}, ${area} м²`, total]);

  document.querySelectorAll(".calc__extras input[data-extra]:checked").forEach((cb) => {
    if (cb.id === "calcLights") {
      const count = Number(calcLightsCount.value);
      const sum = count * 900;
      lines.push([`Точечные светильники, ${count} шт.`, sum]);
      total += sum;
    } else if (cb.dataset.perM2) {
      const sum = Number(cb.dataset.perM2) * area;
      lines.push([cb.dataset.extra, sum]);
      total += sum;
    } else if (cb.dataset.fixed) {
      const sum = Number(cb.dataset.fixed);
      lines.push([cb.dataset.extra, sum]);
      total += sum;
    }
  });

  let minApplied = false;
  if (total < MIN_ORDER) { total = MIN_ORDER; minApplied = true; }

  calcTotal.textContent = fmt(total);
  calcBreakdown.innerHTML =
    lines.map(([label, sum]) => `<li><span>${label}</span><b>${fmt(sum)}</b></li>`).join("") +
    (minApplied ? `<li class="calc__min"><span>Минимальный заказ</span><b>${fmt(MIN_ORDER)}</b></li>` : "");

  return { typeName, area, total, minApplied };
}

calcTypes.forEach((btn) =>
  btn.addEventListener("click", () => {
    calcTypes.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    calcUpdate();
  })
);
calcArea.addEventListener("input", calcUpdate);
document.querySelectorAll(".calc__extras input[data-extra]").forEach((cb) =>
  cb.addEventListener("change", calcUpdate)
);
calcLights.addEventListener("change", () => {
  calcLightsCount.disabled = !calcLights.checked;
  calcUpdate();
});
calcLightsCount.addEventListener("change", calcUpdate);

const calcSubmit = document.getElementById("calcSubmit");
if (calcSubmit) {
  calcSubmit.addEventListener("click", () => {
    const r = calcUpdate();
    const summary = `${r.typeName}, ${r.area} м² — ≈ ${fmt(r.total)}`;
    openModal(summary);
  });
}

calcUpdate();


document.querySelectorAll("[data-calc]").forEach(link => {
  link.addEventListener("click", () => {
    const type = Array.from(calcTypes).find(btn => btn.dataset.name === link.dataset.calc);
    if (type) type.click();
  });
});
