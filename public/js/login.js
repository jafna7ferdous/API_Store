// Logs the user in and remembers the token for the other pages.
async function handleLogin(event) {
  event.preventDefault();
  try {
    const user = await apiRequest('/api/login', 'POST', {
      username: getValue('username'),
      password: getValue('password'),
    });
    localStorage.setItem('token', user.token);
    localStorage.setItem('username', user.username);
    window.location.href = 'index.html';
  } catch (error) {
    showMessage(error.message);
  }
}

document.getElementById('login-form').addEventListener('submit', handleLogin);
