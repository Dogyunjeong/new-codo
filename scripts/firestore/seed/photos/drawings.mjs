import { encodePng } from './pngEncoder.mjs';

const PHOTO_WIDTH = 800;
const PHOTO_HEIGHT = 600;
const SUN_RADIUS = 62;
const AVATAR_SIZE = 400;

const parseHexColor = (hexColor) =>
  [1, 3, 5].map((start) => parseInt(hexColor.slice(start, start + 2), 16));

const mixColors = (from, to, amount) =>
  from.map((channel, index) => Math.round(channel + (to[index] - channel) * amount));

/** 1 inside a shape and 0 outside, with one soft pixel at the edge. */
const getCoverage = (distanceInside) => Math.min(Math.max(distanceInside + 0.5, 0), 1);

const paintOver = (background, color, coverage) => {
  if (coverage === 0) {
    return background;
  }

  return mixColors(background, color, coverage);
};

const getHillTop = (x, hillIndex, phase) => {
  const position = (x / PHOTO_WIDTH) * Math.PI * 2;
  const wave = Math.sin(position * (0.8 + hillIndex * 0.35) + phase + hillIndex * 2.1);
  const ripple = Math.sin(position * (1.9 + hillIndex * 0.4) + phase * 1.7) * 0.35;
  return PHOTO_HEIGHT * (0.6 + hillIndex * 0.13) + (wave + ripple) * (46 - hillIndex * 8);
};

/** A quiet landscape: a sky, a sun and three hills, drawn from colours alone. */
export const drawLandscapePhoto = ({ sky, sun, hills }) => {
  const [skyTop, skyBottom] = sky.map(parseHexColor);
  const sunColor = parseHexColor(sun.color);
  const hillColors = hills.map(parseHexColor);
  // Two scenes with the sun in different places also get differently shaped hills.
  const phase = (sun.x + sun.y * 3) * Math.PI * 2;
  const hillTops = hills.map((_, hillIndex) =>
    Array.from({ length: PHOTO_WIDTH }, (_unused, x) => getHillTop(x, hillIndex, phase)),
  );

  const getPixelColor = (x, y) => {
    const skyColor = mixColors(skyTop, skyBottom, y / PHOTO_HEIGHT);
    const distanceToSun = Math.hypot(x - sun.x * PHOTO_WIDTH, y - sun.y * PHOTO_HEIGHT);
    const skyWithSun = paintOver(skyColor, sunColor, getCoverage(SUN_RADIUS - distanceToSun));

    return hillColors.reduce(
      (color, hillColor, hillIndex) =>
        paintOver(color, hillColor, getCoverage(y - hillTops[hillIndex][x])),
      skyWithSun,
    );
  };

  return encodePng({ width: PHOTO_WIDTH, height: PHOTO_HEIGHT, getPixelColor });
};

/** Head and shoulders on a soft background. */
export const drawAvatar = ({ background, figure }) => {
  const [backgroundTop, backgroundBottom] = background.map(parseHexColor);
  const figureColor = parseHexColor(figure);
  const center = AVATAR_SIZE / 2;

  const getPixelColor = (x, y) => {
    const backgroundColor = mixColors(backgroundTop, backgroundBottom, y / AVATAR_SIZE);
    const headCoverage = getCoverage(68 - Math.hypot(x - center, y - 158));
    const shouldersCoverage = getCoverage(132 - Math.hypot(x - center, y - 384));
    return paintOver(backgroundColor, figureColor, Math.max(headCoverage, shouldersCoverage));
  };

  return encodePng({ width: AVATAR_SIZE, height: AVATAR_SIZE, getPixelColor });
};
