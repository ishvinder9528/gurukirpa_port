// Asks the server to send any emails that are due. If this doesn't get through, the hourly job sends them.
export const sendOrderEmails = () => {
  fetch('/api/order-emails', { method: 'POST', keepalive: true }).catch(() => {})
}
