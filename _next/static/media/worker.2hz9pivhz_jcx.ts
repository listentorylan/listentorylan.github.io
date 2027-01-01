import { type Job, begin } from "./load";

type Desk = { onmessage: ((event: MessageEvent<{ id: number; job: Job }>) => void) | null; postMessage: (message: unknown, give?: Transferable[]) => void };
const desk = self as unknown as Desk;

let last: Promise<void> = Promise.resolve();
desk.onmessage = ({ data: { id, job } }) => {
  // one after the other: never two big pictures in memory at once
  last = last.then(async () => {
    try {
      const work = await begin(job);
      let step = work.next();
      while (!step.done) step = work.next();
      desk.postMessage({ id, made: step.value }, [step.value.place.buffer, step.value.colour.buffer]);
    } catch (error) {
      desk.postMessage({ id, error: String(error) });
    }
  });
};
