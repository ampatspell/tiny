import { getter, options, type OptionsInput } from '#lib/utils/options.svelte.js';
import { defer, type Deferred } from '#lib/utils/promise.js';
import { type Any } from '#lib/utils/utils.js';
import type { FloaterOpenOptions } from '../floaters/model.svelte.ts';

export type FloaterOptions<Req, Res> = FloaterOpenOptions<Req, Res> & {
  onClosed: (floater: Floater<Req, Res>) => void;
};

export class Floater<Req = Any, Res = Any> {
  private readonly _opts: FloaterOptions<Req, Res>;
  private _deferred: Deferred<Res>;

  constructor(opts: OptionsInput<FloaterOptions<Req, Res>>) {
    this._opts = options(opts);
    this._deferred = defer<Res>();
  }

  get position() {
    return this._opts.position;
  }

  get reference() {
    return this._opts.reference;
  }

  get snippet() {
    return this._opts.snippet;
  }

  readonly resolve = (opts: Res) => {
    this._deferred.resolve(opts);
    this._opts.onClosed(this);
  };

  readonly close = () => {
    const close = this._opts.close;
    if (close !== undefined) {
      this.resolve(close);
    }
  };

  readonly opts = options({
    request: getter(() => this._opts.request),
    resolve: this.resolve,
    close: this.close,
  });

  get response() {
    return this._deferred.promise;
  }
}
