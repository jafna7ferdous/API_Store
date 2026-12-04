// Creates a new account, then sends the user to the login page.
async function handleRegister(event) {
  event.preventDefault();
  try {
    await apiRequest('/api/register', 'POST', {
      username: getValue('username'),
      email: getValue('email'),
      password: getValue('password'),
    });
    window.location.href = 'login.html';
  } catch (error) {
    showMessage(error.message);
  }
}

document.getElementById('register-form').addEventListener('submit', handleRegister);
