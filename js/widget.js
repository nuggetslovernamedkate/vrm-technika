/**
 * Інтерактивний калькулятор доставки та підготовки спецтехніки «VRM-Техніка»
 * Реалізовано з дотриманням принципів Defensive Programming та ізоляції коду.
 */
(function () {
  'use strict';

  const CONFIG = Object.freeze({
    BASE_DELIVERY_PRICE: 1500,
    PRICE_PER_KM: 45,
    MIN_DISTANCE: 1,
    MAX_DISTANCE: 1500,
    DEFAULT_DISTANCE: 50,
    EQUIPMENT_PRICES: Object.freeze({
      'mini-tractor': 0,
      'heavy-tractor': 2500,
      'mini-excavator': 3500,
    }),
    OPTIONS_PRICES: Object.freeze({
      to0: 4200,
      cutter: 14500,
      warranty: 3000,
    }),
  });

  function formatCurrency(amount) {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
      return '— грн';
    }
    return `${Math.round(amount).toLocaleString('uk-UA')} грн`;
  }

  class VrmDeliveryCalculator {
    constructor(rootElement) {
      if (!rootElement) return;
      this.root = rootElement;

      this.distanceInput = this.root.querySelector('#distance-km');
      this.equipmentSelect = this.root.querySelector('#equipment-type');
      this.to0Checkbox = this.root.querySelector('#service-to0');
      this.cutterCheckbox = this.root.querySelector('#cutter-opt');
      this.warrantyCheckbox = this.root.querySelector('#warranty-opt');

      this.errorDistanceEl = this.root.querySelector('#error-distance');
      this.infoDistanceEl = this.root.querySelector('#info-distance');
      this.errorEquipmentEl = this.root.querySelector('#error-equipment');

      this.summaryBaseEl = this.root.querySelector('#summary-base');
      this.summaryKmEl = this.root.querySelector('#summary-km');
      this.summaryDistanceEl = this.root.querySelector('#summary-distance');
      this.summaryEquipmentEl = this.root.querySelector('#summary-equipment');
      this.summaryOptionsEl = this.root.querySelector('#summary-options');
      this.totalPriceEl = this.root.querySelector('#total-price');

      this.orderBtn = this.root.querySelector('#calc-order-btn');
      this.resetBtn = this.root.querySelector('#calc-reset-btn');

      // Fail-Fast перевірка наявності обов'язкових елементів DOM
      if (!this.distanceInput || !this.equipmentSelect || !this.totalPriceEl) {
        return;
      }

      this.bindEvents();
      this.recalculate();
    }

    bindEvents() {
      this.distanceInput.addEventListener('input', () => this.recalculate());
      this.distanceInput.addEventListener('blur', () => this.normalizeInputOnBlur());
      this.equipmentSelect.addEventListener('change', () => this.recalculate());

      [this.to0Checkbox, this.cutterCheckbox, this.warrantyCheckbox].forEach((cb) => {
        if (cb) cb.addEventListener('change', () => this.recalculate());
      });

      if (this.resetBtn) {
        this.resetBtn.addEventListener('click', () => this.resetForm());
      }
    }

    validateDistance() {
      const rawValue = String(this.distanceInput.value ?? '').trim();

      if (rawValue === '') {
        this.setFieldError(this.distanceInput, this.errorDistanceEl, 'Введіть відстань доставки від 1 до 1500 км.');
        this.setFieldInfo(this.infoDistanceEl, '');
        return { valid: false, value: 0 };
      }

      const parsed = Number(rawValue);

      if (Number.isNaN(parsed) || !Number.isFinite(parsed)) {
        this.setFieldError(this.distanceInput, this.errorDistanceEl, 'Дозволено вводити лише числові значення.');
        this.setFieldInfo(this.infoDistanceEl, '');
        return { valid: false, value: 0 };
      }

      if (parsed < CONFIG.MIN_DISTANCE) {
        this.setFieldError(
          this.distanceInput,
          this.errorDistanceEl,
          `Мінімальна відстань доставки становить ${CONFIG.MIN_DISTANCE} км.`
        );
        this.setFieldInfo(this.infoDistanceEl, '');
        return { valid: false, value: 0 };
      }

      if (parsed > CONFIG.MAX_DISTANCE || !Number.isSafeInteger(Math.round(parsed))) {
        this.setFieldError(
          this.distanceInput,
          this.errorDistanceEl,
          `Максимальна відстань доставки по Україні — ${CONFIG.MAX_DISTANCE} км.`
        );
        this.setFieldInfo(this.infoDistanceEl, '');
        return { valid: false, value: 0 };
      }

      let normalizedKm = parsed;
      if (!Number.isInteger(parsed)) {
        normalizedKm = Math.ceil(parsed);
        this.setFieldInfo(
          this.infoDistanceEl,
          `Дробове значення автоматично округлено в більшу сторону до ${normalizedKm} км.`
        );
      } else {
        this.setFieldInfo(this.infoDistanceEl, '');
      }

      this.clearFieldError(this.distanceInput, this.errorDistanceEl);
      return { valid: true, value: normalizedKm };
    }

    validateEquipment() {
      const selectedKey = String(this.equipmentSelect.value ?? '');
      const hasValidKey = Object.prototype.hasOwnProperty.call(CONFIG.EQUIPMENT_PRICES, selectedKey);

      if (!hasValidKey) {
        this.setFieldError(this.equipmentSelect, this.errorEquipmentEl, 'Обрано некоректний тип техніки.');
        return { valid: false, price: 0 };
      }

      this.clearFieldError(this.equipmentSelect, this.errorEquipmentEl);
      return { valid: true, price: CONFIG.EQUIPMENT_PRICES[selectedKey] };
    }

    normalizeInputOnBlur() {
      const result = this.validateDistance();
      if (result.valid && String(this.distanceInput.value) !== String(result.value)) {
        this.distanceInput.value = String(result.value);
        this.setFieldInfo(this.infoDistanceEl, '');
      }
    }

    recalculate() {
      const distanceCheck = this.validateDistance();
      const equipmentCheck = this.validateEquipment();

      if (!distanceCheck.valid || !equipmentCheck.valid) {
        this.renderInvalidState();
        return;
      }

      const km = distanceCheck.value;
      const distanceCost = km * CONFIG.PRICE_PER_KM;
      const equipmentCost = equipmentCheck.price;

      let optionsCost = 0;
      if (this.to0Checkbox && this.to0Checkbox.checked) optionsCost += CONFIG.OPTIONS_PRICES.to0;
      if (this.cutterCheckbox && this.cutterCheckbox.checked) optionsCost += CONFIG.OPTIONS_PRICES.cutter;
      if (this.warrantyCheckbox && this.warrantyCheckbox.checked) optionsCost += CONFIG.OPTIONS_PRICES.warranty;

      const total = CONFIG.BASE_DELIVERY_PRICE + distanceCost + equipmentCost + optionsCost;

      if (this.summaryBaseEl) this.summaryBaseEl.textContent = formatCurrency(CONFIG.BASE_DELIVERY_PRICE);
      if (this.summaryKmEl) this.summaryKmEl.textContent = String(km);
      if (this.summaryDistanceEl) this.summaryDistanceEl.textContent = formatCurrency(distanceCost);
      if (this.summaryEquipmentEl) this.summaryEquipmentEl.textContent = formatCurrency(equipmentCost);
      if (this.summaryOptionsEl) this.summaryOptionsEl.textContent = formatCurrency(optionsCost);
      if (this.totalPriceEl) this.totalPriceEl.textContent = formatCurrency(total);

      this.toggleOrderButton(true);
    }

    renderInvalidState() {
      if (this.summaryKmEl) this.summaryKmEl.textContent = '0';
      if (this.summaryDistanceEl) this.summaryDistanceEl.textContent = '— грн';
      if (this.totalPriceEl) this.totalPriceEl.textContent = 'Уточніть дані';
      this.toggleOrderButton(false);
    }

    toggleOrderButton(isEnabled) {
      if (!this.orderBtn) return;
      if (isEnabled) {
        this.orderBtn.classList.remove('opacity-50', 'pointer-events-none');
        this.orderBtn.removeAttribute('aria-disabled');
      } else {
        this.orderBtn.classList.add('opacity-50', 'pointer-events-none');
        this.orderBtn.setAttribute('aria-disabled', 'true');
      }
    }

    setFieldError(inputEl, errorEl, message) {
      inputEl.classList.remove('border-[#3D3D3D]', 'focus:border-[#F07F00]', 'focus:ring-[#F07F00]');
      inputEl.classList.add('border-red-500', 'focus:border-red-500', 'focus:ring-red-500');
      inputEl.setAttribute('aria-invalid', 'true');

      if (errorEl) {
        const textNode = errorEl.querySelector('span') || errorEl;
        textNode.textContent = message;
        errorEl.classList.remove('hidden');
      }
    }

    clearFieldError(inputEl, errorEl) {
      inputEl.classList.remove('border-red-500', 'focus:border-red-500', 'focus:ring-red-500');
      inputEl.classList.add('border-[#3D3D3D]', 'focus:border-[#F07F00]', 'focus:ring-[#F07F00]');
      inputEl.setAttribute('aria-invalid', 'false');

      if (errorEl) {
        errorEl.classList.add('hidden');
      }
    }

    setFieldInfo(infoEl, message) {
      if (!infoEl) return;
      if (!message) {
        infoEl.classList.add('hidden');
        infoEl.textContent = '';
      } else {
        infoEl.textContent = message;
        infoEl.classList.remove('hidden');
      }
    }

    resetForm() {
      this.distanceInput.value = String(CONFIG.DEFAULT_DISTANCE);
      this.equipmentSelect.value = 'mini-tractor';
      if (this.to0Checkbox) this.to0Checkbox.checked = false;
      if (this.cutterCheckbox) this.cutterCheckbox.checked = false;
      if (this.warrantyCheckbox) this.warrantyCheckbox.checked = false;
      this.recalculate();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-vrm-calculator]').forEach((el) => new VrmDeliveryCalculator(el));
  });
})();