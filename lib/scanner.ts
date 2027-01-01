import type { CancelRequest, InspectOutcome, ScanOutcome, WorkerRequest, WorkerResponse } from "./scan-types";

type Pending = { resolve: (response: WorkerResponse) => void; reject: (error: Error) => void };
type Job = WorkerRequest extends infer T ? (T extends unknown ? Omit<T, "id"> : never) : never;

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, Pending>();

function failAll(message: string): void {
  for (const { reject } of pending.values()) reject(new Error(message));
  pending.clear();
  worker?.terminate();
  worker = null;
}

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL("./scan.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
    const job = pending.get(data.id);
    pending.delete(data.id);
    if (data.type === "error") job?.reject(new Error(data.message));
    else job?.resolve(data);
  };
  worker.onerror = (event) => failAll(event.message || "The scan worker failed to start");
  return worker;
}

function send(job: Job): Promise<WorkerResponse> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ ...job, id }, [job.image]);
  });
}

/** Stops scans that are already running or waiting; their promises reject. */
export function cancelScans(): void {
  const request: CancelRequest = { type: "cancel", before: nextId };
  worker?.postMessage(request);
}

export async function scanImage(
  source: HTMLCanvasElement,
  payload: string,
  codePixels: number,
): Promise<ScanOutcome> {
  const image = await createImageBitmap(source);
  const response = await send({ type: "scan", image, payload, codePixels });
  if (response.type !== "scan") throw new Error("Unexpected worker response");
  return response.outcome;
}

export async function inspectImage(file: Blob): Promise<InspectOutcome> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const response = await send({ type: "inspect", image });
  if (response.type !== "inspect") throw new Error("Unexpected worker response");
  return response.outcome;
}
