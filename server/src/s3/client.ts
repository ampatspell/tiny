// A small client for S3-compatible services: what backups need of one, without the AWS SDK, which every app would have
// to install. Requests are signed with AWS Signature Version 4, and have the bucket in the path, as every service
// takes it there.
import { parseXml, XmlElement } from '@rgrove/parse-xml';
import { createHash, createHmac } from 'node:crypto';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { createGunzip } from 'node:zlib';
import { run } from '../utils.js';

/**
 * A bucket, and the key that can use it.
 *
 * @internal
 */
export type S3Options = {
  /** The service's URL, such as `https://s3.eu-central-1.amazonaws.com`. */
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
};

/** An object in a bucket. */
export type S3Object = {
  key: string;
  /** In bytes. */
  size: number;
};

export type GetFileOptions = {
  /** Decompresses it, as gzip. @default false */
  gunzip?: boolean;
  /** Stops it once it aborts. */
  signal?: AbortSignal;
};

type S3Request = {
  method: 'GET' | 'PUT' | 'DELETE';
  /** The object's, or none for the bucket itself. */
  key?: string;
  query?: Record<string, string>;
  body?: Blob | Uint8Array<ArrayBuffer>;
  /** The body's SHA-256, in hex. */
  hash?: string;
  signal?: AbortSignal;
};

/** How often a request is made before it fails, if the service or the network is at fault. */
const ATTEMPTS = 4;
/** How long until the second attempt: twice as long until each one after. */
const RETRY_AFTER_MS = 500;

const EMPTY_HASH = createHash('sha256').update('').digest('hex');

const sha256 = (text: string) => {
  return createHash('sha256').update(text).digest('hex');
};

const hmac = (key: string | Buffer, text: string) => {
  return createHmac('sha256', key).update(text).digest();
};

/** The SHA-256 of `file`'s contents, in hex. */
const hashFile = async (file: string, signal: AbortSignal | undefined) => {
  const hash = createHash('sha256');
  await pipeline(fs.createReadStream(file), hash, { signal });
  return hash.digest('hex');
};

/** `text` percent-encoded as signatures have it: all but letters, digits and `-._~`. */
const encode = (text: string) => {
  return encodeURIComponent(text).replace(/[!'()*]/g, (character) => {
    return `%${character.charCodeAt(0).toString(16).toUpperCase()}`;
  });
};

/** The elements in `parent` named `name`. */
const childrenOf = (parent: XmlElement, name: string) => {
  return parent.children.filter((child): child is XmlElement => child instanceof XmlElement && child.name === name);
};

/** The text of the first element in `parent` named `name`; `undefined` if there's none. */
const textOf = (parent: XmlElement, name: string) => {
  return childrenOf(parent, name).at(0)?.text;
};

/**
 * The page of a listing in `xml`: its objects, and the token for the next page, if there is one. Throws unless all of it
 * is there and understood: to pruning, a backup that's only partly listed is one that was cut short, to be deleted.
 */
const parseListing = (xml: string) => {
  const root = parseXml(xml).root;
  if (root?.name !== 'ListBucketResult') {
    throw new Error(`It's a ${root?.name}, not a ListBucketResult`);
  }
  const objects = childrenOf(root, 'Contents').map((contents): S3Object => {
    const key = textOf(contents, 'Key');
    const size = textOf(contents, 'Size')?.trim() ?? '';
    if (!key || !/^\d+$/.test(size)) {
      throw new Error(`An object in it has no key or no size: "${key ?? ''}"`);
    }
    return { key, size: Number(size) };
  });
  const isTruncated = textOf(root, 'IsTruncated')?.trim();
  if (isTruncated === 'false') {
    return { objects, next: undefined };
  }
  const next = textOf(root, 'NextContinuationToken');
  if (isTruncated !== 'true' || !next) {
    throw new Error("It doesn't say whether there's more, or how to get it");
  }
  return { objects, next };
};

/** The service's code and message for an error, in `text`; neither if it isn't S3's XML, such as a proxy's page. */
const parseError = (text: string) => {
  try {
    const root = parseXml(text).root;
    return root ? { code: textOf(root, 'Code'), message: textOf(root, 'Message') } : {};
  } catch {
    return {};
  }
};

/** What the service responded with instead of doing what it was asked. */
export class S3Error extends Error {
  /** The response's status. */
  readonly status: number;
  /** The service's own code for it, such as `NoSuchKey` or `AccessDenied`, if it gave one. */
  readonly code: string | undefined;

  constructor(message: string, status: number, code: string | undefined) {
    super(message);
    this.name = 'S3Error';
    this.status = status;
    this.code = code;
  }
}

/** Whether it's worth making a request that failed with `error` again: not if the service turned it down. */
const isTemporary = (error: unknown) => {
  if (error instanceof S3Error) {
    return error.status >= 500 || error.status === 429 || error.status === 408;
  }
  // `fetch` and streams: no connection, or one that broke off
  return true;
};

/** The headers that sign a request made `at`, its `host` aside, which `fetch` sets: AWS Signature Version 4. */
export const signRequest = (
  options: Pick<S3Options, 'region' | 'accessKeyId' | 'secretAccessKey'>,
  {
    method,
    url,
    headers,
    hash,
    at,
  }: { method: string; url: URL; headers: Record<string, string>; hash: string; at: Date },
) => {
  const timestamp = at.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const date = timestamp.slice(0, 8);
  const sent = { ...headers, 'x-amz-content-sha256': hash, 'x-amz-date': timestamp };
  const signed: Record<string, string> = { ...sent, host: url.host };
  const names = Object.keys(signed).sort();
  const query = [...url.searchParams].map(([name, value]) => `${encode(name)}=${encode(value)}`).sort();
  const canonical = [
    method,
    url.pathname,
    query.join('&'),
    ...names.map((name) => `${name}:${signed[name]}`),
    '',
    names.join(';'),
    hash,
  ].join('\n');
  const scope = `${date}/${options.region}/s3/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', timestamp, scope, sha256(canonical)].join('\n');
  const key = [options.region, 's3', 'aws4_request'].reduce(hmac, hmac(`AWS4${options.secretAccessKey}`, date));
  const signature = hmac(key, toSign).toString('hex');
  const credential = `${options.accessKeyId}/${scope}`;
  return {
    ...sent,
    authorization: `AWS4-HMAC-SHA256 Credential=${credential},SignedHeaders=${names.join(';')},Signature=${signature}`,
  };
};

/**
 * A client for the bucket in `options`. What it does rejects once its `signal` aborts.
 *
 * @internal
 */
export const createS3Client = (options: S3Options) => {
  const root = `${options.endpoint.replace(/\/+$/, '')}/${encode(options.bucket)}`;

  const requestOnce = async ({ method, key, query = {}, body, hash = EMPTY_HASH, signal }: S3Request) => {
    const url = new URL(key === undefined ? root : `${root}/${key.split('/').map(encode).join('/')}`);
    for (const [name, value] of Object.entries(query)) {
      url.searchParams.set(name, value);
    }
    const headers = signRequest(options, { method, url, headers: {}, hash, at: new Date() });
    // Encoded as it was signed: `searchParams` has a space as `+`
    url.search = [...url.searchParams].map(([name, value]) => `${encode(name)}=${encode(value)}`).join('&');
    const failed = `[tiny] S3: ${method} ${key === undefined ? options.bucket : `${options.bucket}/${key}`} failed`;
    // A redirect is to another region's host, which the signature isn't for
    const response = await fetch(url, { method, headers, body, signal, redirect: 'manual' }).catch((error: unknown) => {
      signal?.throwIfAborted();
      // `fetch` only says that it failed: why is in its cause
      const cause = error instanceof Error && error.cause !== undefined ? error.cause : error;
      throw new Error(`${failed}: no response from ${url.origin}`, { cause });
    });
    if (!response.ok) {
      const { code, message } = parseError(await response.text());
      const reason = [response.status, code, message].filter((part) => part !== undefined);
      throw new S3Error(`${failed}: ${reason.join(' ')}`, response.status, code);
    }
    return response;
  };

  /** Runs `fn`, again if what it failed with may pass by itself. */
  const retry = async <T>(fn: () => Promise<T>, signal: AbortSignal | undefined) => {
    for (let attempt = 1; ; attempt++) {
      signal?.throwIfAborted();
      try {
        return await fn();
      } catch (error) {
        if (signal?.aborted || attempt === ATTEMPTS || !isTemporary(error)) {
          throw error;
        }
      }
      await sleep(RETRY_AFTER_MS * 2 ** (attempt - 1), undefined, { signal });
    }
  };

  /** Makes a request whose response has nothing to read, or a little text: resolves to that. */
  const request = async (request: S3Request) => {
    return await retry(async () => {
      const response = await requestOnce(request);
      return await response.text();
    }, request.signal);
  };

  const putFile = async (key: string, file: string, signal?: AbortSignal) => {
    const hash = await hashFile(file, signal);
    // Not a stream, which `fetch` would send without its length, and S3 wants that
    const body = await fs.openAsBlob(file);
    await request({ method: 'PUT', key, body, hash, signal });
    return body.size;
  };

  const putText = async (key: string, text: string, signal?: AbortSignal) => {
    // Not as text, which `fetch` would give a `content-type` that isn't signed
    await request({ method: 'PUT', key, body: new TextEncoder().encode(text), hash: sha256(text), signal });
  };

  const getText = async (key: string, signal?: AbortSignal) => {
    return await request({ method: 'GET', key, signal });
  };

  const getFile = async (key: string, file: string, options: GetFileOptions = {}) => {
    const { gunzip = false, signal } = options;
    await retry(async () => {
      const { body } = await requestOnce({ method: 'GET', key, signal });
      const contents = Readable.from(body ?? []);
      const target = fs.createWriteStream(file);
      if (gunzip) {
        await pipeline(contents, createGunzip(), target, { signal });
      } else {
        await pipeline(contents, target, { signal });
      }
    }, signal);
  };

  const list = async (prefix: string, signal?: AbortSignal) => {
    const objects: S3Object[] = [];
    let token: string | undefined;
    do {
      const query = run((): Record<string, string> => {
        const first = { 'list-type': '2', prefix };
        return token === undefined ? first : { ...first, 'continuation-token': token };
      });
      const xml = await request({ method: 'GET', query, signal });
      try {
        const page = parseListing(xml);
        objects.push(...page.objects);
        token = page.next;
      } catch (error) {
        const message = `[tiny] S3: what ${options.endpoint} listed of ${options.bucket} can't be read`;
        throw new Error(message, { cause: error });
      }
    } while (token !== undefined);
    return objects;
  };

  const checkList = async (prefix: string, signal?: AbortSignal) => {
    await request({ method: 'GET', query: { 'list-type': '2', prefix, 'max-keys': '1' }, signal });
  };

  const remove = async (key: string, signal?: AbortSignal) => {
    await request({ method: 'DELETE', key, signal });
  };

  return {
    /** Uploads `file` as `key`, replacing what's there. Resolves to its size, in bytes. */
    putFile,

    /** Uploads `text` as `key`, replacing what's there. */
    putText,

    /** The text at `key`. Rejects with an `S3Error` if there's none. */
    getText,

    /** Downloads `key` to `file`. */
    getFile,

    /** The objects whose key starts with `prefix`, in order: all of them, or it rejects. */
    list,

    /** Rejects if the objects whose key starts with `prefix`, or all with an empty one, can't be listed. */
    checkList,

    /** Deletes `key`, if it's there. */
    remove,
  };
};

/**
 * A client for a bucket.
 *
 * @internal
 */
export type S3Client = ReturnType<typeof createS3Client>;
