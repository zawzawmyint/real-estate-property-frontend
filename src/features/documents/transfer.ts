import { base, type Scope } from "./model";
import { changeDocument } from "./actions";

export type Operation = {
  input: object;
  upload?: { path: string; files: File[] };
};
export async function execute(
  scope: Scope,
  operation: Operation,
  key: string,
  onProgress: (percent: number) => void,
) {
  if (!operation.upload) return changeDocument(scope, key, operation.input);
  const data = new FormData();
  data.append("metadata", JSON.stringify(operation.input));
  for (const file of operation.upload.files) data.append("files", file);
  const url = "/api/v1/" + base(scope.leadId) + "/" + operation.upload.path;
  return new Promise<number>((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.timeout = 120000;
    xhr.setRequestHeader("Idempotency-Key", key);
    xhr.setRequestHeader("X-Document-Actor", scope.actorId);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable)
        onProgress(Math.floor((100 * e.loaded) / e.total));
    };
    xhr.onloadend = () => resolve(xhr.status);
    xhr.send(data);
  });
}

export function errorKey(status: number) {
  switch (status) {
    case 401:
      return "session";
    case 403:
    case 404:
      return "denied";
    case 409:
      return "conflict";
    case 413:
      return "size";
    case 415:
      return "format";
    case 400:
    case 422:
      return "invalid";
    case 429:
      return "cooldown";
    case 503:
      return "unavailable";
    default:
      return "failed";
  }
}
