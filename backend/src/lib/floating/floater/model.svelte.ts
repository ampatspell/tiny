import { OptionsModel } from '#lib/utils/models.js';
import { getter, options, type OptionsInput } from '#lib/utils/options.js';
import { defer } from '#lib/utils/promise.js';
import { type Any } from '#lib/utils/utils.js';
import type { FloaterOpenOptions } from '../floaters/model.svelte.ts';

type FloaterOptions<Req, Res> = FloaterOpenOptions<Req, Res> & {
  onClosed: (floater: Floater<Req, Res>) => void;
};

export class Floater<Req = Any, Res = Any> extends OptionsModel<FloaterOptions<Req, Res>> {
  private readonly _deferred = defer<Res>();

  get position() {
    return this.opts.position;
  }

  get reference() {
    return this.opts.reference;
  }

  get snippet() {
    return this.opts.snippet;
  }

  readonly resolve = (opts: Res) => {
    this._deferred.resolve(opts);
    this.opts.onClosed(this);
  };

  readonly close = () => {
    const close = this.opts.close;
    if (close !== undefined) {
      this.resolve(close);
    }
  };

  /** What its snippet is given. */
  readonly args = options({
    request: getter(() => this.opts.request),
    resolve: this.resolve,
    close: this.close,
  });

  get response() {
    return this._deferred.promise;
  }
}

export const createFloater = <Req, Res>(opts: OptionsInput<FloaterOptions<Req, Res>>) => {
  return new Floater(opts);
};
