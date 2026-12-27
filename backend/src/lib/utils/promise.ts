export type Deferred<T> = ReturnType<typeof defer<T>>;

export const defer = <T>() => {
  let resolve: (value: T | Promise<T>) => void;
  let reject: (error: unknown) => void;
  const promise = new Promise<T>((_resolve, _reject) => {
    resolve = _resolve;
    reject = _reject;
  });
  return {
    promise,
    resolve: resolve!,
    reject: reject!,
  };
};

export const delay = (millis: number = 5000) => {
  return new Promise<void>((resolve) => {
    setTimeout(() => resolve(), millis);
  });
};
