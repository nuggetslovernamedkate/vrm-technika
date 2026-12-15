document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('feedbackForm');
  if (!form) return;

  const usernameInput = document.getElementById('username');
  const emailInput = document.getElementById('email');
  const phoneInput = document.getElementById('phone');
  const messageInput = document.getElementById('message');
  const agreementInput = document.getElementById('agreement');
  const formatPhoneHint = document.getElementById('formatPhoneHint');

  const successModal = document.getElementById('successModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  let lastFocusedElement = null;

  // Регулярні вирази
  const REGEX_EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const REGEX_PHONE = /^\+380\d{9}$/;
  const REGEX_LOCAL_UA_PHONE = /^0\d{9}$/;

  const touchedFields = new Set();

  // Функції керування UI-станами
  function showError(input, errorId, message) {
    const errorEl = document.getElementById(errorId);
    input.classList.remove('border-[#3D3D3D]', 'border-green-500');
    input.classList.add('border-red-500');
    input.setAttribute('aria-invalid', 'true');
    if (errorEl) {
      if (message) errorEl.textContent = message;
      errorEl.classList.remove('hidden');
    }
  }

  function showSuccess(input, errorId) {
    const errorEl = document.getElementById(errorId);
    input.classList.remove('border-[#3D3D3D]', 'border-red-500');
    input.classList.add('border-green-500');
    input.setAttribute('aria-invalid', 'false');
    if (errorEl) errorEl.classList.add('hidden');
  }

  function clearError(input, errorId) {
    const errorEl = document.getElementById(errorId);
    input.classList.remove('border-red-500', 'border-green-500');
    input.classList.add('border-[#3D3D3D]');
    input.setAttribute('aria-invalid', 'false');
    if (errorEl) errorEl.classList.add('hidden');
  }

  // Атомарні функції валідації
  function validateName() {
    const value = usernameInput.value.trim();
    if (value.length < 2) {
      showError(usernameInput, 'usernameError', "Введіть ім'я (мінімум 2 символи).");
      return false;
    }
    showSuccess(usernameInput, 'usernameError');
    return true;
  }

  function validateEmail() {
    const value = emailInput.value.trim();
    if (!REGEX_EMAIL.test(value)) {
      showError(emailInput, 'emailError', 'Введіть коректну електронну адресу (наприклад, user@gmail.com).');
      return false;
    }
    showSuccess(emailInput, 'emailError');
    return true;
  }

  function validatePhone() {
    const value = phoneInput.value.trim();
    updatePhoneHint(value);
    if (!REGEX_PHONE.test(value)) {
      showError(phoneInput, 'phoneError', 'Введіть номер строго у форматі +380XXXXXXXXX (без пробілів, дужок та дефісів).');
      return false;
    }
    showSuccess(phoneInput, 'phoneError');
    return true;
  }

  function validateMessage() {
    const value = messageInput.value.trim();
    if (value.length < 10) {
      showError(messageInput, 'messageError', `Повідомлення повинно містити щонайменше 10 символів (зараз: ${value.length}).`);
      return false;
    }
    showSuccess(messageInput, 'messageError');
    return true;
  }

  function validateAgreement() {
    if (!agreementInput.checked) {
      showError(agreementInput, 'agreementError', 'Необхідно підтвердити згоду з політикою конфіденційності.');
      return false;
    }
    showSuccess(agreementInput, 'agreementError');
    return true;
  }

  // UX-підказка для Edge Case локального номера 0XXXXXXXXX
  function updatePhoneHint(rawValue) {
    const compactValue = rawValue.replace(/[\s()-]/g, '');
    if (REGEX_LOCAL_UA_PHONE.test(compactValue)) {
      formatPhoneHint.textContent = `Замінити на +38${compactValue}?`;
      formatPhoneHint.classList.remove('hidden');
      formatPhoneHint.dataset.suggested = `+38${compactValue}`;
    } else {
      formatPhoneHint.classList.add('hidden');
      delete formatPhoneHint.dataset.suggested;
    }
  }

  formatPhoneHint.addEventListener('click', () => {
    if (formatPhoneHint.dataset.suggested) {
      phoneInput.value = formatPhoneHint.dataset.suggested;
      formatPhoneHint.classList.add('hidden');
      touchedFields.add('phone');
      validatePhone();
      phoneInput.focus();
    }
  });

  // Динамічна валідація на події blur та input
  [
    { element: usernameInput, key: 'username', validator: validateName },
    { element: emailInput, key: 'email', validator: validateEmail },
    { element: phoneInput, key: 'phone', validator: validatePhone },
    { element: messageInput, key: 'message', validator: validateMessage }
  ].forEach(({ element, key, validator }) => {
    element.addEventListener('blur', () => {
      touchedFields.add(key);
      validator();
    });
    element.addEventListener('input', () => {
      if (key === 'phone') updatePhoneHint(element.value.trim());
      if (touchedFields.has(key)) validator();
    });
  });

  agreementInput.addEventListener('change', () => {
    touchedFields.add('agreement');
    validateAgreement();
  });

  // Модальне вікно
  function openModal() {
    lastFocusedElement = document.activeElement;
    successModal.classList.remove('hidden');
    closeModalBtn.focus();
  }

  function closeModal() {
    successModal.classList.add('hidden');
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
  }

  closeModalBtn.addEventListener('click', closeModal);
  successModal.addEventListener('click', (e) => {
    if (e.target === successModal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !successModal.classList.contains('hidden')) closeModal();
  });

  // Подія submit
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    ['username', 'email', 'phone', 'message', 'agreement'].forEach((k) => touchedFields.add(k));

    const isValid = validateName() & validateEmail() & validatePhone() & validateMessage() & validateAgreement();
    if (!isValid) {
      const firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    openModal();
    form.reset();
    touchedFields.clear();
    formatPhoneHint.classList.add('hidden');
    clearError(usernameInput, 'usernameError');
    clearError(emailInput, 'emailError');
    clearError(phoneInput, 'phoneError');
    clearError(messageInput, 'messageError');
    clearError(agreementInput, 'agreementError');
  });
});