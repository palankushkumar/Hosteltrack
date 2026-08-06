// Return today's date as YYYY-MM-DD in the server's local timezone
// (do NOT use new Date().toISOString() which is always UTC)
function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

module.exports = { getLocalDateString };
