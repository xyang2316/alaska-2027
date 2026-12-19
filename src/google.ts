import { config } from "./config";
import { request, Missing } from "./private";
const fileScope = "https://www.googleapis.com/auth/drive.file";
const digest =
  "ea47f3dab1674f4a788a8890b3e6e82555e758a49e2f33ab8b3640035cd99275";
async function matches(id: string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(id),
  );
  return (
    Array.from(new Uint8Array(hash), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("") === digest
  );
}
function script(src: string) {
  return new Promise<void>((resolve, reject) => {
    const node = document.createElement("script");
    node.onload = () => resolve();
    node.onerror = () => reject(Error("Google 服务加载失败，请检查网络后重试"));
    node.src = src;
    document.head.append(node);
  });
}
// Google loads these SDKs at runtime.
declare const google: any, gapi: any;
export async function prepare() {
  if (typeof google !== "undefined" && google.accounts?.oauth2 && google.picker)
    return;
  await Promise.all([
    script("https://accounts.google.com/gsi/client"),
    script("https://apis.google.com/js/api.js"),
  ]);
  await new Promise<void>((resolve, reject) =>
    gapi.load("picker", {
      callback: resolve,
      onerror: () => reject(Error("无法加载文件选择器")),
      timeout: 15000,
      ontimeout: () => reject(Error("Google 服务超时")),
    }),
  );
}
export function authorize() {
  return new Promise<{ access_token: string; expires_in: number }>(
    (resolve, reject) => {
      const fail = () => reject(Error("授权未完成，请允许弹窗并重试"));
      google.accounts.oauth2
        .initTokenClient({
          client_id: config.clientId,
          scope: fileScope,
          include_granted_scopes: false,
          callback: (r: {
            access_token: string;
            expires_in: number;
            scope?: string;
          }) => {
            if (!r.access_token) return fail();
            if (!r.scope?.split(/\s+/).includes(fileScope))
              return reject(
                Error("请允许访问通过本应用选择的文件，才能读取旅行表格"),
              );
            resolve(r);
          },
          error_callback: fail,
        })
        .requestAccessToken({ prompt: "select_account" });
    },
  );
}
export async function locate(token: string) {
  // Only request IDs from the app-authorized subset. Never store the selected ID.
  const params = new URLSearchParams({
    q: "trashed=false and mimeType='application/vnd.google-apps.spreadsheet'",
    fields: "nextPageToken,files(id,resourceKey)",
    pageSize: "100",
  });
  try {
    do {
      const list = await request(
        "https://www.googleapis.com/drive/v3/files?" + params,
        token,
      );
      for (const file of list.files ?? [])
        if (await matches(file.id))
          return {
            id: file.id as string,
            key: file.resourceKey as string | undefined,
          };
      if (!list.nextPageToken) break;
      params.set("pageToken", list.nextPageToken);
    } while (true);
  } catch (e) {
    if (!(e instanceof Missing)) throw e;
  }
  return pick(token);
}
export function pick(token: string) {
  return new Promise<{ id: string; key?: string }>((resolve, reject) => {
    const p = google.picker;
    const view = new p.DocsView(p.ViewId.SPREADSHEETS).setOwnedByMe(false);
    const picker = new p.PickerBuilder()
      .setDeveloperKey(config.pickerKey)
      .setAppId(config.projectNumber)
      .setOAuthToken(token)
      .setLocale("zh-CN")
      .setOrigin(window.location.origin)
      .setTitle("仅选择 Alaska 2027 原始表格")
      .addView(p.ViewId.SPREADSHEETS)
      .addView(view)
      .setCallback(
        async (r: {
          action: string;
          docs: { id: string; resourceKey?: string }[];
        }) => {
          if (r.action === p.Action.CANCEL) return reject(Error("未选择表格"));
          if (r.action === "error")
            return reject(
              Error("文件选择器加载失败，请检查 Picker 设置和浏览器权限"),
            );
          if (r.action === p.Action.PICKED) {
            const id = r.docs?.[0]?.id;
            if (!id) return reject(Error("未取得表格标识，请重新选择"));
            if (await matches(id)) resolve({ id, key: r.docs[0].resourceKey });
            else reject(Error("不是指定的旅行表格，未读取内容"));
          }
        },
      )
      .build();
    picker.setVisible(true);
  });
}
