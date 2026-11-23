// Show/hide password toggle, and no double submits while signing in.
const password = document.getElementById('password');
const toggle = document.getElementById('toggle');
toggle.addEventListener('click', () => {
  const show = password.type === 'password';
  password.type = show ? 'text' : 'password';
  toggle.setAttribute('aria-pressed', String(show));
  toggle.textContent = show ? 'إخفاء' : 'إظهار';
});

const form = document.querySelector('form');
form.addEventListener('submit', () => {
  // Never submit a visible password field: switch back before the browser saves it.
  password.type = 'password';
  form.querySelector('.primary').disabled = true;
});

// Put the cursor where it is needed: the email, or the password after a failed attempt.
(document.getElementById('email').value ? password : document.getElementById('email')).focus();
