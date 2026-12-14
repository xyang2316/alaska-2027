// Public browser identifiers only. Never add a client secret.
export const config = { clientId: "", pickerKey: "", projectNumber: "" };
export async function settings() {
  const response = await fetch(new URL("google.json", document.baseURI), {
    cache: "no-store",
  });
  if (!response.ok) throw Error("无法加载登录配置");
  const { clientId, pickerKey, projectNumber } = await response.json();
  if (!clientId || !pickerKey || !projectNumber) return false;
  Object.assign(config, { clientId, pickerKey, projectNumber });
  return true;
}
