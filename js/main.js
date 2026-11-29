(function () {
  'use strict';

  /* ---------- Поточний рік у футері ---------- */
  var year = document.getElementById('year');
  if (year) { year.textContent = new Date().getFullYear(); }

  /* ---------- Адаптивне меню (бургер) ----------
     Без JS меню просто видиме (клас .js додається інлайн-скриптом у <head>). */
  var header = document.querySelector('header');
  var toggle = document.querySelector('.nav-toggle');
  if (header && toggle) {
    var setOpen = function (open) {
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
    // при переході на широкий екран закриваємо мобільну панель
    var wide = window.matchMedia('(min-width: 769px)');
    var onWide = function (e) { if (e.matches) { setOpen(false); } };
    if (wide.addEventListener) { wide.addEventListener('change', onWide); }
    else if (wide.addListener) { wide.addListener(onWide); }   // старі Safari
  }

  /* ---------- Клієнтська валідація форм ----------
     Основа — HTML5-атрибути (required, type, minlength, pattern).
     JS лише показує зрозумілі повідомлення українською та стани полів
     (aria-invalid + клас .touched). Без JS працює стандартна валідація браузера. */
  var SKIP_TYPES = ['submit', 'button', 'reset', 'hidden', 'radio'];

  function errorText(f) {
    var v = f.validity;
    if (v.valueMissing) {
      if (f.type === 'checkbox') { return 'Підтвердіть згоду, щоб продовжити.'; }
      if (f.tagName === 'SELECT') { return 'Оберіть варіант зі списку.'; }
      return 'Це поле обов’язкове.';
    }
    if (v.typeMismatch && f.type === 'email') {
      return 'Вкажіть коректну адресу e-mail, наприклад name@example.com.';
    }
    if (v.tooShort) {
      return 'Введіть щонайменше ' + f.minLength + ' симв. (зараз ' + f.value.length + ').';
    }
    if (v.patternMismatch) { return f.title || 'Невірний формат.'; }
    return f.validationMessage || 'Перевірте значення.';
  }

  function fieldsOf(form) {
    return Array.prototype.filter.call(form.elements, function (el) {
      return el.name && SKIP_TYPES.indexOf(el.type) === -1;
    });
  }

  function statusOf(form) {
    var s = form.querySelector('.status');
    if (!s && form.nextElementSibling && form.nextElementSibling.classList.contains('status')) {
      s = form.nextElementSibling;
    }
    return s;
  }

  function setStatus(el, text, type) {
    if (!el) { return; }
    el.className = 'status' + (type ? ' ' + type : '');
    el.textContent = text;
  }

  // елемент з текстом помилки під полем (створюємо при потребі)
  function errorEl(f) {
    if (!f.id) { return null; }
    var id = f.id + '-error';
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement('p');
      el.className = 'field-error';
      el.id = id;
      el.hidden = true;
      var anchor = f.type === 'checkbox' ? (f.closest('label') || f) : f;
      anchor.insertAdjacentElement('afterend', el);
    }
    return el;
  }

  function validate(f, form) {
    var ok = f.checkValidity();
    var compact = form.classList.contains('subscribe') || form.classList.contains('filters');
    var err = compact ? null : errorEl(f);
    if (ok) {
      f.removeAttribute('aria-invalid');
      if (err) { err.hidden = true; err.textContent = ''; f.removeAttribute('aria-describedby'); }
    } else {
      f.setAttribute('aria-invalid', 'true');
      if (err) { err.textContent = errorText(f); err.hidden = false; f.setAttribute('aria-describedby', err.id); }
      else { setStatus(statusOf(form), errorText(f), 'error'); }
    }
    return ok;
  }

  document.querySelectorAll('form[data-demo]').forEach(function (form) {
    form.noValidate = true;   // показуємо власні повідомлення замість спливаючих підказок браузера

    // після першої взаємодії поле вважається «touched» і перевіряється
    form.addEventListener('focusout', function (e) {
      var f = e.target;
      if (fieldsOf(form).indexOf(f) === -1) { return; }
      if (e.relatedTarget && e.relatedTarget.type === 'reset') { return; }  // не лякаємо помилками при «Очистити»
      f.classList.add('touched');
      validate(f, form);
    });
    ['input', 'change'].forEach(function (evt) {
      form.addEventListener(evt, function (e) {
        var f = e.target;
        if (f.classList && f.classList.contains('touched')) {
          validate(f, form);
          if (form.classList.contains('subscribe') && f.checkValidity()) { setStatus(statusOf(form), '', ''); }
        }
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();  // тут має бути надсилання на сервер (fetch/POST)
      var status = statusOf(form);
      var firstBad = null;
      fieldsOf(form).forEach(function (f) {
        f.classList.add('touched');
        if (!validate(f, form) && !firstBad) { firstBad = f; }
      });
      if (firstBad) {
        if (!form.classList.contains('subscribe')) {
          setStatus(status, 'Перевірте поля, виділені червоним.', 'error');
        }
        firstBad.focus();
        return;
      }
      setStatus(status, form.dataset.message || 'Дякуємо! Дані прийнято (демонстраційна форма).', 'success');
      if (!form.hasAttribute('data-no-reset')) {
        var msg = status ? status.textContent : '';
        form.reset();
        setStatus(status, msg, 'success');  // reset очищає статус — повертаємо повідомлення
      }
    });

    form.addEventListener('reset', function () {
      fieldsOf(form).forEach(function (f) {
        f.classList.remove('touched');
        f.removeAttribute('aria-invalid');
        f.removeAttribute('aria-describedby');
        var err = f.id && document.getElementById(f.id + '-error');
        if (err) { err.hidden = true; err.textContent = ''; }
      });
      setStatus(statusOf(form), '', '');
    });
  });

  var addBtn = document.querySelector('[data-add-to-cart]');
  var cartStatus = document.getElementById('cart-status');
  if (addBtn && cartStatus) {
    addBtn.addEventListener('click', function () {
      cartStatus.textContent = addBtn.dataset.message || 'Товар додано в кошик (демо).';
    });
  }

  var pageStatus = document.getElementById('page-status');
  document.querySelectorAll('[data-toast]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (pageStatus) { pageStatus.textContent = btn.dataset.toast; }
    });
  });

    document.querySelectorAll('.tile').forEach(function (tile) {
        tile.style.backgroundColor = 'var(--pink-l)';
        tile.style.borderRadius = '8px';
        tile.style.overflow = 'hidden';
    });

    var mainEl = document.querySelector('main');
    if (mainEl) {
        var note = document.createElement('p');
        note.textContent = 'Цей рядок додано за допомогою JavaScript.';
        mainEl.append(note);
    }

       var copyEl = document.querySelector('.copy');
    if (copyEl) {
        var dateEl = document.createElement('span');
        dateEl.textContent = ' Сьогодні: ' +
            new Date().toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });
        copyEl.append(dateEl);
    }
    /* Кнопка «Показати більше» */
    var moreBtn = document.getElementById('more-btn');
    var moreText = document.getElementById('more-text');
    if (moreBtn && moreText) {
        moreBtn.addEventListener('click', function () {
            var willOpen = moreText.hidden;          // якщо зараз прихований — розкриваємо
            moreText.hidden = !willOpen;
            moreBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            moreBtn.textContent = willOpen ? 'Сховати' : 'Показати більше';
        });
    }
    var themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'theme-toggle';
    themeBtn.textContent = 'Змінити тему';
    document.body.append(themeBtn);

    // LocalStorage: при завантаженні сторінки відновлюємо збережену тему
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-theme');
    }

    themeBtn.addEventListener('click', function () {
        document.body.classList.toggle('dark-theme');
        // LocalStorage: запам'ятовуємо вибір
        var isDark = document.body.classList.contains('dark-theme');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
    });
    /*  Підсвітка меню при наведенні (JS-класи)  */
    document.querySelectorAll('.topbar a, .catnav a').forEach(function (link) {
        link.addEventListener('mouseenter', function () { link.classList.add('nav-hover'); });
        link.addEventListener('mouseleave', function () { link.classList.remove('nav-hover'); });
    });

    /*  Розмір шрифту стрілками ↑ ↓ */
    var fontSize = 16;
    document.addEventListener('keydown', function (e) {
        // у полях форми стрілки працюють як зазвичай
        if (e.target.matches('input, textarea, select')) { return; }
        if (e.key === 'ArrowUp') {
            fontSize = Math.min(fontSize + 1, 24);
        } else if (e.key === 'ArrowDown') {
            fontSize = Math.max(fontSize - 1, 12);
        } else {
            return;
        }
        e.preventDefault();
        document.documentElement.style.fontSize = fontSize + 'px';
    });
    /* ---------- ЛР4: п. 4 Форма «Контакти»: власна валідація ---------- */
    var contactForm = document.getElementById('contact-form');
    if (contactForm) {
        var formStatus = contactForm.querySelector('.status');
        // LocalStorage: підставляємо збережене ім'я у поле
        var savedName = localStorage.getItem('userName');
        if (savedName) { contactForm.elements.name.value = savedName; }
        // правила: для кожного поля функція повертає текст помилки або '' (якщо все добре)
        var rules = {
            name: function (v) {
                return v.trim().length >= 3 ? '' : 'Ім’я має містити щонайменше 3 символи.';
            },
            email: function (v) {
                var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
                return ok ? '' : 'Вкажіть коректний e-mail, наприклад name@example.com.';
            },
            message: function (v) {
                return v.trim().length >= 10 ? '' : 'Повідомлення має містити щонайменше 10 символів.';
            }
        };

        // перевірка одного поля: показує або ховає помилку, повертає true/false
        var checkField = function (field) {
            var errorEl = document.getElementById(field.id + '-error');
            var text = rules[field.name](field.value);
            field.setAttribute('aria-invalid', text ? 'true' : 'false');
            errorEl.textContent = text;
            errorEl.hidden = !text;
            return !text;
        };

        Object.keys(rules).forEach(function (name) {
            var field = contactForm.elements[name];
            // перевіряємо, коли користувач залишив поле
            field.addEventListener('blur', function () { checkField(field); });
            // якщо помилка вже показана — прибираємо її одразу, як тільки текст виправлено
            field.addEventListener('input', function () {
                if (field.getAttribute('aria-invalid') === 'true') { checkField(field); }
            });
        });

        contactForm.addEventListener('submit', function (e) {
            e.preventDefault();                       // забороняємо стандартну відправку

            var allOk = true;
            Object.keys(rules).forEach(function (name) {
                if (!checkField(contactForm.elements[name])) { allOk = false; }
            });

            if (!allOk) {
                formStatus.className = 'status error';
                formStatus.textContent = 'Перевірте поля, виділені червоним.';
                return;
            }

            // п. 4.1: зчитуємо дані з усіх полів і виводимо в консоль
            var data = Object.fromEntries(new FormData(contactForm));
            console.log('Дані форми:', data);
            localStorage.setItem('userName', data.name);   // LocalStorage: зберігаємо ім'я

            contactForm.reset();                      // очищаємо форму
            formStatus.className = 'status success';
            formStatus.textContent = 'Форма успішно надіслана!';
        });
    }
})();
