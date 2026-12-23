/** The aspect ratios there are, width by height. */
export const aspectRatios = ['3x2', '4x3', '2x3', '3x4', '1x1'] as const;

/** One of `aspectRatios`. */
export type AspectRatio = (typeof aspectRatios)[number];

/** @internal */
export type AspectRatioMapping<T> = { [key in AspectRatio]: T };

/** @internal */
export const aspectRatioValues: AspectRatioMapping<number> = {
  '3x2': 3 / 2,
  '4x3': 4 / 3,
  '2x3': 2 / 3,
  '3x4': 3 / 4,
  '1x1': 1,
} as const;

/** @internal */
export const aspectRatioLabels: AspectRatioMapping<string> = {
  '2x3': '3x2 (portrait)',
  '3x2': '3x2 (landscape)',
  '3x4': '4x3 (portrait)',
  '4x3': '4x3 (landscape)',
  '1x1': 'Square',
} as const;

/** The aspect ratios as a dropdown's items, each with its label: its `identifier` is `value`. */
export const aspectRatioItems = aspectRatios.map((value) => {
  return { value, label: aspectRatioLabels[value] };
});

/** An aspect ratio as a number, its width divided by its height: the default's if there's none, or no such one. */
export const aspectRatio = (value: AspectRatio | undefined, defaultValue: AspectRatio = '1x1') => {
  return (value && aspectRatioValues[value]) ?? aspectRatioValues[defaultValue];
};

/** @internal */
export const sizeFor = (width: number, ratio: AspectRatio) => {
  return {
    width,
    height: width / aspectRatio(ratio),
  };
};
