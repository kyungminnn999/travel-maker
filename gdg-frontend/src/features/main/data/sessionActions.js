export async function logoutWithLocalState({ remember, onLogout }) {
  let warning = null;
  try {
    remember();
  } catch (error) {
    warning = error.message;
  }
  await onLogout();
  return warning;
}
