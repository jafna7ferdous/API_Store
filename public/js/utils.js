// Helper functions shared by all pages (DRY).

// Sends a request to our server and returns the reply, adding the login token.
async function apiRequest(url, method = 'GET', body) {
  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message);
    error.status = response.status;
    throw error;
  }
  return data;
}

// Shows an error or information message on the page.
function showMessage(text) {
  document.getElementById('message').textContent = text;
}

// Gets the value typed into an input box.
function getValue(id) {
  return document.getElementById(id).value.trim();
}
