import { outro } from '@clack/prompts';
import { createS3Client } from '@ampatspell/tiny-server';
import { appSettings, requireS3 } from '../app.js';
import type { Args } from '../args.js';
import { interactive, notInstalled } from '../interactive.js';

/**
 * Opens the app's folder in the bucket, where its backups are, in rclone's browser (`rclone ncdu`), with the bucket and
 * key the app's `S3_…` variables set; or with `--all` the whole bucket. If rclone isn't installed, says how to get it.
 */
export const s3 = async ({ all = false }: Args) => {
  const settings = requireS3(appSettings(process.cwd()));
  if (!process.stdin.isTTY) {
    throw new Error('rclone needs a terminal to run in');
  }
  const { endpoint, region, bucket, prefix, accessKeyId, secretAccessKey } = settings;
  // Throws if it can't be listed, such as with a wrong key, or one for only the app's folder: rclone would show an empty
  // folder, and no error
  await createS3Client(settings).checkList(all ? '' : `${prefix}/`);

  // Without a config file: the user's own isn't needed, and may ask for its password
  const code = await interactive('rclone', ['--config', '', 'ncdu', `:s3:${all ? bucket : `${bucket}/${prefix}`}`], {
    ...process.env,
    // Any S3-compatible service, AWS too, asked as the app asks it: with the bucket in the path
    RCLONE_S3_PROVIDER: 'Other',
    RCLONE_S3_FORCE_PATH_STYLE: 'true',
    RCLONE_S3_ENDPOINT: endpoint,
    RCLONE_S3_REGION: region,
    // In the environment, not among the arguments, which other users of the machine can list
    RCLONE_S3_ACCESS_KEY_ID: accessKeyId,
    RCLONE_S3_SECRET_ACCESS_KEY: secretAccessKey,
    // One of another account would go with the key
    RCLONE_S3_SESSION_TOKEN: undefined,
  });
  if (code === undefined) {
    throw new Error(notInstalled('rclone', 'https://rclone.org/install/'));
  }
  if (code !== 0) {
    throw new Error(`rclone exited with ${code}`);
  }
  outro('Closed');
};
